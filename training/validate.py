"""
RoadGuard AI - YOLO Model Validation Script
============================================
Evaluates trained weights (default: ../backend/weights/best.pt) on the
validation or test split defined in data.yaml.
"""

import argparse
import os
import sys
from pathlib import Path

import torch
from ultralytics import YOLO

TRAINING_DIR = Path(__file__).resolve().parent
DATA_YAML = TRAINING_DIR / "data.yaml"
DATASET_DIR = TRAINING_DIR / "dataset"
DEFAULT_WEIGHTS = TRAINING_DIR.parent / "backend" / "weights" / "best.pt"

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Validate trained RoadGuard AI YOLO weights.")
    parser.add_argument(
        "--weights",
        type=Path,
        default=DEFAULT_WEIGHTS,
        help="Path to trained best.pt weights.",
    )
    parser.add_argument(
        "--split",
        type=str,
        default="val",
        choices=["val", "test"],
        help="Dataset split to evaluate.",
    )
    parser.add_argument("--imgsz", type=int, default=640, help="Evaluation image size.")
    parser.add_argument("--conf", type=float, default=0.25, help="Confidence threshold.")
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

    if not weights_path.exists():
        print(f"[ERROR] Trained weights not found at: {weights_path}")
        print("Train a model first with `python train.py` or pass `--weights path/to/best.pt`.")
        sys.exit(1)

    split_images_dir = DATASET_DIR / args.split / "images"
    split_images = (
        [p for p in split_images_dir.iterdir() if p.is_file() and p.suffix.lower() in IMAGE_EXTENSIONS]
        if split_images_dir.exists()
        else []
    )
    if not split_images:
        print(f"[ERROR] No images found in {split_images_dir} for split '{args.split}'.")
        sys.exit(1)

    device = args.device if args.device is not None else ("0" if torch.cuda.is_available() else "cpu")
    os.chdir(TRAINING_DIR)

    model = YOLO(str(weights_path))
    metrics = model.val(
        data=str(DATA_YAML),
        split=args.split,
        imgsz=args.imgsz,
        conf=args.conf,
        device=device,
        project=str(TRAINING_DIR / "runs"),
        name=f"val_{args.split}",
        exist_ok=True,
    )

    print("\n=== Validation Metrics Summary ===")
    print(f"Split      : {args.split} ({len(split_images)} images)")
    print(f"mAP@50     : {metrics.box.map50:.4f}")
    print(f"mAP@50-95  : {metrics.box.map:.4f}")
    print(f"Precision  : {metrics.box.mp:.4f}")
    print(f"Recall     : {metrics.box.mr:.4f}")


if __name__ == "__main__":
    main()
