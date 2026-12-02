"""
RoadGuard AI - Standalone YOLO Inference Script
================================================
Runs inference using trained weights (default: ../backend/weights/best.pt)
on a single road image, a folder of images, or an MP4 dashcam video.
"""

import argparse
import sys
from pathlib import Path

import torch
from ultralytics import YOLO

TRAINING_DIR = Path(__file__).resolve().parent
DEFAULT_WEIGHTS = TRAINING_DIR.parent / "backend" / "weights" / "best.pt"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Run standalone RoadGuard AI YOLO inference.")
    parser.add_argument(
        "--source",
        type=str,
        required=True,
        help="Path to image (JPG/PNG), directory of images, or MP4 video.",
    )
    parser.add_argument(
        "--weights",
        type=Path,
        default=DEFAULT_WEIGHTS,
        help="Path to trained best.pt weights.",
    )
    parser.add_argument("--conf", type=float, default=0.25, help="Confidence threshold (0-1).")
    parser.add_argument("--imgsz", type=int, default=640, help="Inference image size.")
    parser.add_argument(
        "--device",
        type=str,
        default=None,
        help="Device ('0' for GPU, 'cpu' for CPU). Auto-detected if omitted.",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    weights_path = args.weights.resolve()
    source_path = Path(args.source)

    if not weights_path.exists():
        print(f"[ERROR] Trained weights not found at: {weights_path}")
        print("Place your trained best.pt in backend/weights/ or pass --weights.")
        sys.exit(1)

    if not source_path.exists():
        print(f"[ERROR] Input source not found: {source_path}")
        sys.exit(1)

    device = args.device if args.device is not None else ("0" if torch.cuda.is_available() else "cpu")
    model = YOLO(str(weights_path))

    results = model.predict(
        source=str(source_path),
        conf=args.conf,
        imgsz=args.imgsz,
        device=device,
        save=True,
        project=str(TRAINING_DIR / "runs"),
        name="predict",
        exist_ok=True,
    )

    print("\n=== Inference Detections ===")
    for idx, res in enumerate(results, start=1):
        names = res.names or {}
        boxes = res.boxes
        print(f"Item {idx}: {Path(res.path).name} -> {len(boxes) if boxes is not None else 0} detection(s)")
        if boxes is not None:
            for box in boxes:
                cls_id = int(box.cls[0].item())
                cls_name = names.get(cls_id, str(cls_id))
                conf_pct = float(box.conf[0].item()) * 100.0
                xyxy = [round(float(v), 1) for v in box.xyxy[0].tolist()]
                print(f"  - {cls_name}: {conf_pct:.1f}% | bbox={xyxy}")

    print(f"\nAnnotated output saved under: {TRAINING_DIR / 'runs' / 'predict'}")


if __name__ == "__main__":
    main()
