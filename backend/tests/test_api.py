from io import BytesIO
from pathlib import Path
import sys

import cv2
import numpy as np
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from main import app  # noqa: E402


def _make_test_road_jpg() -> bytes:
    img = np.full((360, 480, 3), (55, 58, 62), dtype=np.uint8)
    cv2.ellipse(img, (240, 230), (65, 40), 0, 0, 360, (20, 20, 22), -1)
    ok, buf = cv2.imencode(".jpg", img)
    assert ok
    return buf.tobytes()


def test_full_api_workflow():
    with TestClient(app) as client:
        # 1. Health check
        health = client.get("/api/health")
        assert health.status_code == 200
        assert health.json()["status"] == "ok"

        # 2. Register a new user
        reg = client.post(
            "/api/auth/register",
            json={
                "full_name": "Test Student VVCE",
                "email": "student.test@vvce.ac.in",
                "password": "Password123!",
                "phone": "+91-9900011223",
            },
        )
        assert reg.status_code in (201, 400)
        if reg.status_code == 201:
            user_token = reg.json()["access_token"]
        else:
            login_res = client.post(
                "/api/auth/login",
                json={"email": "student.test@vvce.ac.in", "password": "Password123!"},
            )
            assert login_res.status_code == 200
            user_token = login_res.json()["access_token"]

        user_headers = {"Authorization": f"Bearer {user_token}"}

        # 3. Standard user cannot access admin dashboard stats
        forbidden = client.get("/api/dashboard/stats", headers=user_headers)
        assert forbidden.status_code == 403

        # 4. Upload image and analyze
        img_bytes = _make_test_road_jpg()
        upload_res = client.post(
            "/api/detection/upload",
            files={"file": ("vvce_pothole_sample.jpg", BytesIO(img_bytes), "image/jpeg")},
            headers=user_headers,
        )
        assert upload_res.status_code == 200
        upload_data = upload_res.json()
        assert upload_data["media_type"] == "image"

        analyze_res = client.post(
            "/api/detection/analyze",
            json={
                "upload_id": upload_data["upload_id"],
                "original_image_path": upload_data["original_image_path"],
                "media_type": "image",
                "latitude": 12.3355,
                "longitude": 76.6179,
                "road_name": "VVCE Academic Block Road",
                "area": "Gokulam III Stage",
                "description": "Automated pytest verification sample",
            },
            headers=user_headers,
        )
        assert analyze_res.status_code == 200
        det = analyze_res.json()
        assert det["inference_mode"] in ("yolo", "demo")
        assert det["annotated_image_url"]
        report_id = det["report_id"]
        assert report_id is not None

        # 5. Fetch detection results & reports
        results_res = client.get("/api/detection/results", headers=user_headers)
        assert results_res.status_code == 200
        assert len(results_res.json()) >= 1

        reports_res = client.get("/api/reports")
        assert reports_res.status_code == 200
        assert any(r["id"] == report_id for r in reports_res.json())

        # 6. Admin login, dashboard stats, and status update
        admin_login = client.post(
            "/api/auth/login",
            json={"email": "admin@roadguard.ai", "password": "Admin@123"},
        )
        assert admin_login.status_code == 200
        admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

        stats_res = client.get("/api/dashboard/stats", headers=admin_headers)
        assert stats_res.status_code == 200
        stats = stats_res.json()
        assert stats["total_hazards"] >= 7

        status_upd = client.put(
            f"/api/reports/{report_id}/status",
            json={
                "status": "In Progress",
                "maintenance_remarks": "Verified by pytest admin dispatch.",
            },
            headers=admin_headers,
        )
        assert status_upd.status_code == 200
        assert status_upd.json()["status"] == "In Progress"


def test_video_upload_and_validation(tmp_path):
    # Create a tiny valid MP4 using OpenCV
    video_path = tmp_path / "sample_road.mp4"
    writer = cv2.VideoWriter(
        str(video_path),
        cv2.VideoWriter_fourcc(*"mp4v"),
        10.0,
        (320, 240),
    )
    for idx in range(6):
        frame = np.full((240, 320, 3), (50 + idx * 3, 52, 58), dtype=np.uint8)
        cv2.circle(frame, (160, 140), 30, (18, 18, 22), -1)
        writer.write(frame)
    writer.release()

    with TestClient(app) as client:
        login_res = client.post(
            "/api/auth/login",
            json={"email": "citizen@vvce.ac.in", "password": "User@123"},
        )
        assert login_res.status_code == 200
        headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

        # Reject unsupported extension
        bad_upload = client.post(
            "/api/detection/upload",
            files={"file": ("notes.txt", BytesIO(b"hello"), "text/plain")},
            headers=headers,
        )
        assert bad_upload.status_code == 400

        # Accept MP4 video and analyze extracted keyframe
        with video_path.open("rb") as f:
            vid_upload = client.post(
                "/api/detection/upload",
                files={"file": ("vvce_dashcam.mp4", f, "video/mp4")},
                headers=headers,
            )
        assert vid_upload.status_code == 200
        vid_data = vid_upload.json()
        assert vid_data["media_type"] == "video"
        assert vid_data["frames_sampled"] >= 1

        analyze_res = client.post(
            "/api/detection/analyze",
            json={
                "upload_id": vid_data["upload_id"],
                "original_image_path": vid_data["original_image_path"],
                "media_type": "video",
                "latitude": 12.3361,
                "longitude": 76.6188,
                "road_name": "VVCE Gokulam Road",
                "area": "Gokulam III Stage",
            },
            headers=headers,
        )
        assert analyze_res.status_code == 200
        assert analyze_res.json()["media_type"] == "video"

