import hashlib
import logging
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import cv2
import numpy as np

from app.ai.preprocessor import preprocess_road_image
from app.ai.severity import estimate_severity
from app.core.config import settings

logger = logging.getLogger(__name__)

# BGR colors matching UI theme: Pothole (Red-Orange), Road Crack (Amber), Waterlogging (Electric Cyan)
CLASS_COLORS_BGR = {
    "Pothole": (68, 68, 239),       # #EF4444
    "Road Crack": (11, 158, 245),   # #F59E0B
    "Waterlogging": (238, 211, 34), # #22D3EE
}

CANONICAL_CLASS_MAP = {
    "pothole": "Pothole",
    "potholes": "Pothole",
    "crack": "Road Crack",
    "cracks": "Road Crack",
    "road_crack": "Road Crack",
    "road crack": "Road Crack",
    "alligator_crack": "Road Crack",
    "longitudinal_crack": "Road Crack",
    "transverse_crack": "Road Crack",
    "waterlogging": "Waterlogging",
    "water_logging": "Waterlogging",
    "puddle": "Waterlogging",
    "flooding": "Waterlogging",
}

DEMO_NOTICE_TEXT = (
    "DEMO MODE: Trained YOLO model weights (best.pt) are not loaded on the server. "
    "These detections and segmentation masks are simulated for workflow preview and must not be "
    "treated as real AI predictions."
)


def _normalize_class_name(raw_name: str) -> str:
    key = str(raw_name).strip().lower()
    if key in CANONICAL_CLASS_MAP:
        return CANONICAL_CLASS_MAP[key]
    if "pothole" in key:
        return "Pothole"
    if "crack" in key:
        return "Road Crack"
    if "water" in key or "flood" in key or "puddle" in key:
        return "Waterlogging"
    return raw_name.title()


class RoadHazardAIService:
    """
    Isolated AI inference service supporting Ultralytics YOLO detection & segmentation.
    Falls back cleanly to a clearly labelled Demo Mode when trained weights are absent.
    """

    def __init__(self) -> None:
        self._det_model = None
        self._seg_model = None
        self._det_model_error: Optional[str] = None
        self._load_attempted = False

    def _ensure_models_loaded(self) -> None:
        if self._load_attempted:
            return
        self._load_attempted = True

        det_path = settings.model_path_resolved
        seg_path = settings.seg_model_path_resolved

        if det_path.exists():
            try:
                from ultralytics import YOLO

                self._det_model = YOLO(str(det_path))
                logger.info("Loaded trained YOLO detection model from %s", det_path)
            except Exception as exc:
                self._det_model_error = str(exc)
                logger.warning("Failed loading YOLO weights at %s: %s", det_path, exc)

        if seg_path.exists():
            try:
                from ultralytics import YOLO

                self._seg_model = YOLO(str(seg_path))
                logger.info("Loaded trained YOLO segmentation model from %s", seg_path)
            except Exception as exc:
                logger.warning("Failed loading YOLO seg weights at %s: %s", seg_path, exc)

    @property
    def is_real_model_loaded(self) -> bool:
        self._ensure_models_loaded()
        return self._det_model is not None

    def get_model_status(self) -> Dict[str, Any]:
        self._ensure_models_loaded()
        return {
            "yolo_model_loaded": self._det_model is not None,
            "segmentation_model_loaded": self._seg_model is not None,
            "inference_mode": "yolo" if self._det_model is not None else "demo",
            "model_path": str(settings.YOLO_MODEL_PATH),
            "error": self._det_model_error,
        }

    def analyze_image(
        self,
        original_path: Path,
        annotated_path: Path,
        segmented_path: Path,
        filename_hint: str = "",
    ) -> Dict[str, Any]:
        """Run OpenCV preprocessing + YOLO (or clearly labelled demo) detection & render outputs."""
        self._ensure_models_loaded()
        resized, enhanced, prep_meta = preprocess_road_image(original_path)
        h, w = resized.shape[:2]

        if self._det_model is not None:
            detections, seg_available, total_area_pct = self._run_real_yolo(enhanced, w, h)
            inference_mode = "yolo"
            model_name = settings.model_path_resolved.name
            demo_notice = None
        else:
            detections, seg_available, total_area_pct = self._run_demo_simulation(
                resized, original_path.name, filename_hint
            )
            inference_mode = "demo"
            model_name = "demo-simulator (no best.pt)"
            demo_notice = DEMO_NOTICE_TEXT

        annotated_img, segmented_img = self._render_visualizations(
            resized, detections, inference_mode, seg_available
        )

        annotated_path.parent.mkdir(parents=True, exist_ok=True)
        segmented_path.parent.mkdir(parents=True, exist_ok=True)
        cv2.imwrite(str(annotated_path), annotated_img)
        cv2.imwrite(str(segmented_path), segmented_img)

        if detections:
            primary = max(detections, key=lambda d: (d["area_percentage"], d["confidence"]))
            primary_hazard_type = primary["class_name"]
            confidence_score = round(
                sum(d["confidence"] for d in detections) / len(detections), 2
            )
        else:
            primary_hazard_type = "None Detected"
            confidence_score = 0.0

        severity = estimate_severity(detections, total_area_pct)

        return {
            "primary_hazard_type": primary_hazard_type,
            "confidence_score": confidence_score,
            "severity": severity,
            "damaged_area_ratio": round(total_area_pct, 2),
            "segmentation_available": seg_available,
            "inference_mode": inference_mode,
            "demo_notice": demo_notice,
            "model_name": model_name,
            "detections": detections,
            "preprocessing_info": prep_meta,
        }

    def _run_real_yolo(
        self, image_bgr: np.ndarray, width: int, height: int
    ) -> Tuple[List[Dict[str, Any]], bool, float]:
        results = self._det_model.predict(
            source=image_bgr, conf=settings.YOLO_CONF_THRESHOLD, verbose=False
        )
        detections: List[Dict[str, Any]] = []
        img_area = float(max(1, width * height))
        seg_available = False
        total_area_pct = 0.0

        if results:
            res = results[0]
            names = res.names or {}
            boxes = res.boxes
            masks = getattr(res, "masks", None)

            # Optionally run dedicated segmentation model if separate weights exist
            if masks is None and self._seg_model is not None:
                seg_results = self._seg_model.predict(
                    source=image_bgr, conf=settings.YOLO_CONF_THRESHOLD, verbose=False
                )
                if seg_results and getattr(seg_results[0], "masks", None) is not None:
                    masks = seg_results[0].masks

            if boxes is not None:
                for idx, box in enumerate(boxes):
                    x1, y1, x2, y2 = [round(float(v), 1) for v in box.xyxy[0].tolist()]
                    conf_pct = round(float(box.conf[0].item()) * 100.0, 2)
                    cls_id = int(box.cls[0].item())
                    raw_name = names.get(cls_id, str(cls_id))
                    class_name = _normalize_class_name(raw_name)
                    box_area_pct = round(((max(0.0, x2 - x1) * max(0.0, y2 - y1)) / img_area) * 100.0, 2)

                    polygon = None
                    if masks is not None and idx < len(masks.xy):
                        seg_available = True
                        pts = masks.xy[idx]
                        if len(pts) >= 3:
                            polygon = [[round(float(px), 1), round(float(py), 1)] for px, py in pts]
                            poly_area = cv2.contourArea(pts.astype(np.float32))
                            box_area_pct = round((poly_area / img_area) * 100.0, 2)

                    total_area_pct += box_area_pct
                    detections.append(
                        {
                            "class_name": class_name,
                            "confidence": conf_pct,
                            "bbox": [x1, y1, x2, y2],
                            "area_percentage": box_area_pct,
                            "polygon": polygon,
                        }
                    )

        return detections, seg_available, min(100.0, round(total_area_pct, 2))

    def _run_demo_simulation(
        self, image_bgr: np.ndarray, filename: str, filename_hint: str
    ) -> Tuple[List[Dict[str, Any]], bool, float]:
        """
        Deterministic OpenCV-assisted demonstration analyzer used ONLY when no trained
        YOLO weights (`best.pt`) are present. Always tagged `inference_mode="demo"`.
        """
        h, w = image_bgr.shape[:2]
        img_area = float(max(1, h * w))
        hint = f"{filename} {filename_hint}".lower()

        # Use simple OpenCV road-region edge/darkness cues + deterministic seed
        gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)
        lower_road = gray[int(h * 0.35) :, :]
        edges = cv2.Canny(lower_road, 60, 160)
        edge_density = float(np.mean(edges > 0))

        # Check blue dominance for waterlogging cue
        b_ch, g_ch, r_ch = cv2.split(image_bgr[int(h * 0.35) :, :])
        cool_ratio = float(np.mean((b_ch.astype(np.int16) - r_ch.astype(np.int16)) > 14))

        digest = int(hashlib.md5(f"{filename}:{w}x{h}".encode()).hexdigest()[:8], 16)

        if "water" in hint or "flood" in hint or "puddle" in hint or cool_ratio > 0.22:
            primary_cls = "Waterlogging"
        elif "crack" in hint or (edge_density > 0.14 and (digest % 2 == 0)):
            primary_cls = "Road Crack"
        elif "pothole" in hint:
            primary_cls = "Pothole"
        else:
            classes = ["Pothole", "Road Crack", "Waterlogging"]
            primary_cls = classes[digest % 3]

        # Generate 1 or 2 plausible regions in the lower road half
        cx = int(w * (0.34 + ((digest % 33) / 100.0)))
        cy = int(h * (0.58 + (((digest >> 4) % 20) / 100.0)))
        bw = int(w * (0.24 + (((digest >> 8) % 14) / 100.0)))
        bh = int(h * (0.18 + (((digest >> 12) % 12) / 100.0)))

        x1 = max(12.0, float(cx - bw // 2))
        y1 = max(12.0, float(cy - bh // 2))
        x2 = min(float(w - 12), float(cx + bw // 2))
        y2 = min(float(h - 12), float(cy + bh // 2))

        polygon = self._build_demo_polygon(x1, y1, x2, y2, digest)
        poly_area = cv2.contourArea(np.array(polygon, dtype=np.float32))
        area_pct = round((poly_area / img_area) * 100.0, 2)
        conf = round(76.5 + ((digest % 180) / 10.0), 1)

        detections: List[Dict[str, Any]] = [
            {
                "class_name": primary_cls,
                "confidence": conf,
                "bbox": [round(x1, 1), round(y1, 1), round(x2, 1), round(y2, 1)],
                "area_percentage": area_pct,
                "polygon": polygon,
            }
        ]

        if (digest % 3) != 0 and w >= 320:
            sec_cls = "Road Crack" if primary_cls != "Road Crack" else "Pothole"
            sx1 = max(12.0, min(float(w - 140), float(w) * 0.14))
            sy1 = max(12.0, float(h) * 0.66)
            sx2 = min(float(w - 12), sx1 + float(w) * 0.18)
            sy2 = min(float(h - 12), sy1 + float(h) * 0.12)
            sec_poly = self._build_demo_polygon(sx1, sy1, sx2, sy2, digest >> 3)
            sec_area = round((cv2.contourArea(np.array(sec_poly, dtype=np.float32)) / img_area) * 100.0, 2)
            detections.append(
                {
                    "class_name": sec_cls,
                    "confidence": round(68.0 + ((digest % 140) / 10.0), 1),
                    "bbox": [round(sx1, 1), round(sy1, 1), round(sx2, 1), round(sy2, 1)],
                    "area_percentage": sec_area,
                    "polygon": sec_poly,
                }
            )

        total_area = round(sum(d["area_percentage"] for d in detections), 2)
        # Note: Demo mode also generates an illustrative polygon overlay so segmentation UI can be previewed
        return detections, True, total_area

    @staticmethod
    def _build_demo_polygon(
        x1: float, y1: float, x2: float, y2: float, seed: int
    ) -> List[List[float]]:
        cx = (x1 + x2) / 2.0
        cy = (y1 + y2) / 2.0
        rx = (x2 - x1) / 2.0
        ry = (y2 - y1) / 2.0
        pts: List[List[float]] = []
        num_pts = 10
        for i in range(num_pts):
            angle = (2.0 * np.pi * i) / num_pts
            jitter = 0.78 + (((seed >> (i % 12)) & 0x7) / 22.0)
            px = round(float(cx + rx * jitter * np.cos(angle)), 1)
            py = round(float(cy + ry * jitter * np.sin(angle)), 1)
            pts.append([px, py])
        return pts

    @staticmethod
    def _render_visualizations(
        image_bgr: np.ndarray,
        detections: List[Dict[str, Any]],
        inference_mode: str,
        seg_available: bool,
    ) -> Tuple[np.ndarray, np.ndarray]:
        annotated = image_bgr.copy()
        segmented = image_bgr.copy()
        overlay = image_bgr.copy()

        for det in detections:
            cls_name = det["class_name"]
            conf = det["confidence"]
            x1, y1, x2, y2 = [int(v) for v in det["bbox"]]
            color = CLASS_COLORS_BGR.get(cls_name, (238, 211, 34))

            # Bounding box on annotated image
            cv2.rectangle(annotated, (x1, y1), (x2, y2), color, 3)
            label = f"{cls_name} {conf:.1f}%"
            (tw, th), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.58, 2)
            label_y1 = max(0, y1 - th - 10)
            cv2.rectangle(annotated, (x1, label_y1), (x1 + tw + 12, label_y1 + th + 10), color, -1)
            cv2.putText(
                annotated,
                label,
                (x1 + 6, label_y1 + th + 4),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.58,
                (255, 255, 255),
                2,
                cv2.LINE_AA,
            )

            # Segmentation mask overlay
            polygon = det.get("polygon")
            if seg_available and polygon:
                pts = np.array(polygon, dtype=np.int32)
                cv2.fillPoly(overlay, [pts], color)
                cv2.polylines(segmented, [pts], True, color, 2, cv2.LINE_AA)
                cv2.putText(
                    segmented,
                    f"{cls_name} ({det['area_percentage']:.1f}% area)",
                    (x1, max(22, y1 - 8)),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.55,
                    color,
                    2,
                    cv2.LINE_AA,
                )

        if seg_available:
            segmented = cv2.addWeighted(overlay, 0.42, segmented, 0.58, 0)

        if inference_mode == "demo":
            for canvas in (annotated, segmented):
                cv2.rectangle(canvas, (10, 10), (315, 40), (15, 23, 42), -1)
                cv2.rectangle(canvas, (10, 10), (315, 40), (11, 158, 245), 1)
                cv2.putText(
                    canvas,
                    "DEMO MODE (Simulated Preview)",
                    (18, 30),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.55,
                    (56, 189, 248),
                    2,
                    cv2.LINE_AA,
                )

        return annotated, segmented


ai_service = RoadHazardAIService()
