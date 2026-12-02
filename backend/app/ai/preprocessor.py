from pathlib import Path
from typing import Any, Dict, Optional, Tuple

import cv2
import numpy as np


def extract_best_video_frame(
    video_path: Path, output_image_path: Path, max_samples: int = 8
) -> Tuple[Optional[np.ndarray], Dict[str, Any]]:
    """Sample frames from an MP4 video and save the sharpest representative frame."""
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise ValueError("Unable to open uploaded video file.")

    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    fps = float(cap.get(cv2.CAP_PROP_FPS) or 0.0)
    sample_indices = (
        np.linspace(0, max(total_frames - 1, 0), num=min(max_samples, max(total_frames, 1)), dtype=int)
        if total_frames > 0
        else np.arange(0, max_samples)
    )

    best_frame = None
    best_score = -1.0
    sampled = 0

    for idx in sample_indices:
        if total_frames > 0:
            cap.set(cv2.CAP_PROP_POS_FRAMES, int(idx))
        ret, frame = cap.read()
        if not ret or frame is None:
            continue
        sampled += 1
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        sharpness = float(cv2.Laplacian(gray, cv2.CV_64F).var())
        if sharpness > best_score:
            best_score = sharpness
            best_frame = frame

    cap.release()

    if best_frame is None:
        raise ValueError("No readable video frames found in the uploaded MP4.")

    output_image_path.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(output_image_path), best_frame)

    return best_frame, {
        "video_total_frames": total_frames,
        "video_fps": round(fps, 2),
        "frames_sampled": sampled,
        "selected_frame_sharpness": round(best_score, 2),
    }


def preprocess_road_image(image_path: Path, max_dim: int = 1280) -> Tuple[np.ndarray, np.ndarray, Dict[str, Any]]:
    """
    Load an image with OpenCV, resize if oversized, and apply CLAHE contrast
    enhancement on the luminance channel for road surface feature clarity.

    Returns:
        (resized_bgr, enhanced_bgr, metadata_dict)
    """
    img = cv2.imread(str(image_path))
    if img is None:
        raise ValueError(f"Could not decode image at {image_path.name}.")

    orig_h, orig_w = img.shape[:2]
    scale = 1.0
    if max(orig_h, orig_w) > max_dim:
        scale = max_dim / float(max(orig_h, orig_w))
        new_w = max(1, int(orig_w * scale))
        new_h = max(1, int(orig_h * scale))
        resized = cv2.resize(img, (new_w, new_h), interpolation=cv2.INTER_AREA)
    else:
        resized = img.copy()

    # Convert BGR -> LAB and apply CLAHE to L-channel for asphalt contrast normalization
    lab = cv2.cvtColor(resized, cv2.COLOR_BGR2LAB)
    l_channel, a_channel, b_channel = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=2.2, tileGridSize=(8, 8))
    cl = clahe.apply(l_channel)
    enhanced_lab = cv2.merge((cl, a_channel, b_channel))
    enhanced = cv2.cvtColor(enhanced_lab, cv2.COLOR_LAB2BGR)

    gray = cv2.cvtColor(resized, cv2.COLOR_BGR2GRAY)
    brightness = float(np.mean(gray))
    sharpness = float(cv2.Laplacian(gray, cv2.CV_64F).var())

    h, w = resized.shape[:2]
    metadata = {
        "original_dimensions": f"{orig_w}x{orig_h}",
        "processed_dimensions": f"{w}x{h}",
        "resize_scale": round(scale, 3),
        "clahe_applied": True,
        "mean_brightness": round(brightness, 2),
        "laplacian_sharpness": round(sharpness, 2),
    }
    return resized, enhanced, metadata
