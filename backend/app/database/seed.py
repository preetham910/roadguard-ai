from datetime import datetime, timedelta, timezone
import json
from pathlib import Path

import cv2
import numpy as np
from sqlalchemy.orm import Session

from app.ai.yolo_service import CLASS_COLORS_BGR
from app.core.config import settings
from app.core.security import get_password_hash
from app.models.models import DetectionResult, HazardReport, Location, MaintenanceUpdate, User
from app.services.storage_service import storage_service


def _generate_synthetic_road_sample(
    filename: str, hazard_type: str, severity: str, confidence: float
) -> tuple[str, str, str, list[dict], float]:
    """
    Generate realistic visual asphalt sample images on disk for initial seeded VVCE Mysuru
    demonstration records so the map, gallery, and report modal display crisp local assets.
    """
    w, h = 800, 520
    rng = np.random.default_rng(abs(hash(filename)) % (2**32))

    # Asphalt base texture
    base = np.full((h, w, 3), (48, 52, 58), dtype=np.uint8)
    noise = rng.integers(-14, 15, size=(h, w, 3), dtype=np.int16)
    road = np.clip(base.astype(np.int16) + noise, 0, 255).astype(np.uint8)

    # Perspective road lane markings
    cv2.line(road, (130, h), (310, 120), (205, 212, 220), 6)
    cv2.line(road, (670, h), (490, 120), (205, 212, 220), 6)
    for y_start in range(150, h, 70):
        cv2.line(road, (400, y_start), (400, min(h, y_start + 35)), (230, 195, 60), 5)

    # Subtle horizon / campus kerb
    cv2.rectangle(road, (0, 0), (w, 120), (26, 36, 54), -1)
    cv2.line(road, (0, 120), (w, 120), (70, 85, 105), 4)

    # Draw realistic hazard visual
    if hazard_type == "Pothole":
        cx, cy = 370, 325
        rx = 110 if severity in ("Critical", "High") else 68
        ry = 68 if severity in ("Critical", "High") else 42
        cv2.ellipse(road, (cx, cy), (rx + 12, ry + 8), 8, 0, 360, (70, 68, 65), -1)
        cv2.ellipse(road, (cx, cy), (rx, ry), 8, 0, 360, (24, 24, 28), -1)
        cv2.ellipse(road, (cx + 10, cy + 8), (int(rx * 0.7), int(ry * 0.6)), 8, 0, 360, (18, 20, 24), -1)
        bbox = [cx - rx - 14, cy - ry - 12, cx + rx + 14, cy + ry + 12]
        poly = [[cx - rx, cy], [cx, cy - ry], [cx + rx, cy], [cx, cy + ry]]
        area_pct = 9.8 if severity == "Critical" else (6.5 if severity == "High" else 3.2)
    elif hazard_type == "Waterlogging":
        pts = np.array([[180, 355], [320, 275], [560, 295], [635, 390], [450, 445], [220, 425]], dtype=np.int32)
        cv2.fillPoly(road, [pts], (98, 76, 48))
        cv2.polylines(road, [pts], True, (145, 125, 95), 3)
        cv2.ellipse(road, (400, 350), (140, 28), 0, 0, 360, (128, 108, 76), 2)
        bbox = [180, 275, 635, 445]
        poly = pts.tolist()
        area_pct = 13.4 if severity == "Critical" else 8.1
    else:  # Road Crack
        crack_pts = np.array([[260, 220], [320, 275], [305, 330], [390, 385], [470, 455]], dtype=np.int32)
        cv2.polylines(road, [crack_pts], False, (16, 16, 18), 5)
        branch = np.array([[320, 275], [410, 305], [485, 295]], dtype=np.int32)
        cv2.polylines(road, [branch], False, (20, 20, 22), 4)
        bbox = [250, 215, 495, 460]
        poly = [[255, 220], [490, 290], [475, 460], [300, 340]]
        area_pct = 4.6 if severity in ("High", "Medium") else 1.8

    orig_rel = f"originals/{filename}.jpg"
    ann_rel = f"annotated/{filename}_annotated.jpg"
    seg_rel = f"segmented/{filename}_segmented.jpg"

    cv2.imwrite(str(settings.upload_root / orig_rel), road)

    # Annotated image
    annotated = road.copy()
    color = CLASS_COLORS_BGR.get(hazard_type, (238, 211, 34))
    x1, y1, x2, y2 = [int(v) for v in bbox]
    cv2.rectangle(annotated, (x1, y1), (x2, y2), color, 3)
    label = f"{hazard_type} {confidence:.1f}%"
    (tw, th), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.6, 2)
    cv2.rectangle(annotated, (x1, y1 - th - 12), (x1 + tw + 12, y1), color, -1)
    cv2.putText(annotated, label, (x1 + 6, y1 - 6), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)
    cv2.rectangle(annotated, (12, 12), (320, 42), (15, 23, 42), -1)
    cv2.putText(annotated, "DEMO MODE (Seeded Sample)", (20, 33), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (56, 189, 248), 2)
    cv2.imwrite(str(settings.upload_root / ann_rel), annotated)

    # Segmented image
    segmented = road.copy()
    overlay = road.copy()
    poly_np = np.array(poly, dtype=np.int32)
    cv2.fillPoly(overlay, [poly_np], color)
    cv2.polylines(segmented, [poly_np], True, color, 2)
    segmented = cv2.addWeighted(overlay, 0.42, segmented, 0.58, 0)
    cv2.imwrite(str(settings.upload_root / seg_rel), segmented)

    orig_stored = storage_service.persist_image(
        settings.upload_root / orig_rel, orig_rel, folder="roadguard-ai/originals"
    )
    ann_stored = storage_service.persist_image(
        settings.upload_root / ann_rel, ann_rel, folder="roadguard-ai/annotated"
    )
    seg_stored = storage_service.persist_image(
        settings.upload_root / seg_rel, seg_rel, folder="roadguard-ai/segmented"
    )

    detections = [
        {
            "class_name": hazard_type,
            "confidence": confidence,
            "bbox": [float(v) for v in bbox],
            "area_percentage": area_pct,
            "polygon": [[float(px), float(py)] for px, py in poly],
        }
    ]
    return orig_stored, ann_stored, seg_stored, detections, area_pct


def seed_initial_data(db: Session) -> None:
    """Seed demo users and realistic VVCE Mysuru road hazard reports on first startup."""
    if db.query(User).count() > 0:
        return

    admin = User(
        full_name="Dr. Rajeshwari K (Mysuru Smart City Admin)",
        email="admin@roadguard.ai",
        password_hash=get_password_hash("Admin@123"),
        role="admin",
        phone="+91-821-2548200",
    )
    citizen = User(
        full_name="Aarav Gowda (VVCE Student)",
        email="citizen@vvce.ac.in",
        password_hash=get_password_hash("User@123"),
        role="user",
        phone="+91-98450-11223",
    )
    db.add_all([admin, citizen])
    db.flush()

    now = datetime.now(timezone.utc)

    # Realistic coordinates around VVCE Mysuru (12.3352 N, 76.6175 E) & nearby Mysuru roads
    seed_incidents = [
        {
            "file": "vvce_main_gate_pothole",
            "hazard_type": "Pothole",
            "severity": "Critical",
            "confidence": 93.4,
            "lat": 12.3354,
            "lng": 76.6176,
            "road_name": "VVCE Main Gate Approach Road",
            "area": "Gokulam III Stage",
            "landmark": "Near VVCE Main Entrance Arch",
            "desc": "Deep crater-like pothole near speed breaker causing two-wheeler swerving.",
            "status": "In Progress",
            "remarks": "Cold-mix patching crew scheduled for evening off-peak hours.",
            "days_ago": 2,
        },
        {
            "file": "gokulam_3rd_stage_waterlog",
            "hazard_type": "Waterlogging",
            "severity": "High",
            "confidence": 89.2,
            "lat": 12.3368,
            "lng": 76.6204,
            "road_name": "Gokulam 3rd Stage Main Road",
            "area": "Gokulam III Stage",
            "landmark": "Opposite VVCE Hostel Block",
            "desc": "Blocked storm drain causing standing rainwater across left lane.",
            "status": "Pending",
            "remarks": None,
            "days_ago": 5,
        },
        {
            "file": "krs_road_junction_crack",
            "hazard_type": "Road Crack",
            "severity": "Medium",
            "confidence": 84.7,
            "lat": 12.3391,
            "lng": 76.6238,
            "road_name": "KRS Road (Princess Road) Junction",
            "area": "Metagalli / Gokulam",
            "landmark": "KRS Road Signal Circle",
            "desc": "Longitudinal alligator cracking along heavy-bus deceleration lane.",
            "status": "Pending",
            "remarks": None,
            "days_ago": 12,
        },
        {
            "file": "kalidasa_road_pothole",
            "hazard_type": "Pothole",
            "severity": "High",
            "confidence": 91.1,
            "lat": 12.3289,
            "lng": 76.6245,
            "road_name": "Kalidasa Road",
            "area": "Vontikoppal",
            "landmark": "Near Chandrakala Hospital",
            "desc": "Cluster of two sharp-edged potholes near bus bay.",
            "status": "Resolved",
            "remarks": "Resurfaced with hot-mix bitumen and compacted.",
            "days_ago": 35,
        },
        {
            "file": "hunsur_road_waterlog",
            "hazard_type": "Waterlogging",
            "severity": "Critical",
            "confidence": 90.8,
            "lat": 12.3236,
            "lng": 76.6139,
            "road_name": "Hunsur Road (NH-275)",
            "area": "Hinkal / Paduvarahalli",
            "landmark": "Near Hinkal Flyover Ramp",
            "desc": "Severe surface runoff accumulation submerging edge markings.",
            "status": "In Progress",
            "remarks": "Drainage desilting machine deployed by MCC Ward 18.",
            "days_ago": 42,
        },
        {
            "file": "contour_road_crack",
            "hazard_type": "Road Crack",
            "severity": "Low",
            "confidence": 79.5,
            "lat": 12.3324,
            "lng": 76.6268,
            "road_name": "Contour Road",
            "area": "Gokulam II Stage",
            "landmark": "Near Gokulam Park",
            "desc": "Early-stage transverse surface crack; preventive sealing recommended.",
            "status": "Resolved",
            "remarks": "Bitumen crack-sealant applied.",
            "days_ago": 68,
        },
        {
            "file": "bogadi_ring_road_pothole",
            "hazard_type": "Pothole",
            "severity": "Medium",
            "confidence": 86.3,
            "lat": 12.3212,
            "lng": 76.6054,
            "road_name": "Outer Ring Road - Bogadi Stretch",
            "area": "Bogadi",
            "landmark": "Near Bogadi Signal",
            "desc": "Surface depression around utility manhole cover.",
            "status": "Pending",
            "remarks": None,
            "days_ago": 95,
        },
    ]

    for idx, item in enumerate(seed_incidents):
        ts = now - timedelta(days=item["days_ago"])
        orig_rel, ann_rel, seg_rel, detections, area_pct = _generate_synthetic_road_sample(
            item["file"], item["hazard_type"], item["severity"], item["confidence"]
        )

        det = DetectionResult(
            user_id=citizen.id,
            original_image_path=orig_rel,
            annotated_image_path=ann_rel,
            segmented_image_path=seg_rel,
            media_type="image",
            primary_hazard_type=item["hazard_type"],
            confidence_score=item["confidence"],
            severity=item["severity"],
            damaged_area_ratio=area_pct,
            segmentation_available=True,
            inference_mode="demo",
            model_name="demo-simulator (seeded sample)",
            detections_json=json.dumps(detections),
            preprocessing_info_json=json.dumps(
                {
                    "original_dimensions": "800x520",
                    "processed_dimensions": "800x520",
                    "clahe_applied": True,
                    "seeded_sample": True,
                }
            ),
            detected_at=ts,
        )
        db.add(det)
        db.flush()

        loc = Location(
            latitude=item["lat"],
            longitude=item["lng"],
            road_name=item["road_name"],
            area=item["area"],
            city="Mysuru",
            state="Karnataka",
            landmark=item["landmark"],
            created_at=ts,
        )
        db.add(loc)
        db.flush()

        report = HazardReport(
            user_id=citizen.id,
            detection_result_id=det.id,
            location_id=loc.id,
            hazard_type=item["hazard_type"],
            confidence_score=item["confidence"],
            severity=item["severity"],
            image_path=orig_rel,
            annotated_image_path=ann_rel,
            latitude=item["lat"],
            longitude=item["lng"],
            description=item["desc"],
            status=item["status"],
            maintenance_remarks=item["remarks"],
            reported_at=ts,
            updated_at=ts,
        )
        db.add(report)
        db.flush()

        if item["status"] != "Pending" and item["remarks"]:
            db.add(
                MaintenanceUpdate(
                    report_id=report.id,
                    updated_by_user_id=admin.id,
                    previous_status="Pending",
                    new_status=item["status"],
                    remarks=item["remarks"],
                    created_at=ts + timedelta(hours=6),
                )
            )

    db.commit()
