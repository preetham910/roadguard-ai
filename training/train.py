"""
RoadGuard AI - Custom YOLO Transfer Learning Script
===================================================
Trains a lightweight Ultralytics YOLO model (default: yolo11n.pt) on the
custom road hazard dataset (pothole, road_crack, waterlogging) and exports
the resulting best.pt into ../backend/weights/best.pt.

Supports Google Colab (GPU) and automatic local CPU fallback.
Does NOT run if the dataset folders are empty or missing labels.
"""

import argparse
import os
import shutil
import sys
from pathlib import Path

import torch
import yaml
from ultralytics import YOLO

TRAINING_DIR = Path(__file__).resolve().parent
DATA_YAML = TRAINING_DIR / "data.yaml"
DATASET_DIR = TRAINING_DIR / "dataset"
BACKEND_WEIGHTS_PATH = TRAINING_DIR.parent / "backend" / "weights" / "best.pt"

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def _count_split_files(split_name: str) -> tuple[int, int, list[str]]:
    img_dir = DATASET_DIR / split_name / "images"
    lbl_dir = DATASET_DIR / split_name / "labels"

    images = (
        [p for p in img_dir.iterdir() if p.is_file() and p.suffix.lower() in IMAGE_EXTENSIONS]
        if img_dir.exists()
        else []
    )
    labels = (
        [p for p in lbl_dir.iterdir() if p.is_file() and p.suffix.lower() == ".txt"]
        if lbl_dir.exists()
        else []
    )

    invalid_classes: list[str] = []
    for lbl_path in labels[:50]:  # quick sanity check on sample of label files
        for line in lbl_path.read_text(encoding="utf-8", errors="ignore").splitlines():
            parts = line.strip().split()
            if not parts:
                continue
            try:
                cls_id = int(parts[0])
                if cls_id not in (0, 1, 2):
                    invalid_classes.append(f"{lbl_path.name}: class {cls_id}")
            except ValueError:
                invalid_classes.append(f"{lbl_path.name}: malformed line '{line[:30]}'")

    return len(images), len(labels), invalid_classes


def verify_dataset() -> None:
    if not DATA_YAML.exists():
        print(f"[ERROR] Missing dataset config: {DATA_YAML}")
        sys.exit(1)

    with DATA_YAML.open("r", encoding="utf-8") as f:
        cfg = yaml.safe_load(f)

    train_imgs, train_lbls, train_bad = _count_split_files("train")
    val_imgs, val_lbls, val_bad = _count_split_files("val")
    test_imgs, test_lbls, _ = _count_split_files("test")

    print("=== RoadGuard AI Dataset Check ===")
    print(f"Classes ({cfg.get('nc')}): {cfg.get('names')}")
    print(f"Train : {train_imgs} images, {train_lbls} labels")
    print(f"Val   : {val_imgs} images, {val_lbls} labels")
    print(f"Test  : {test_imgs} images, {test_lbls} labels")

    if train_imgs == 0 or train_lbls == 0 or val_imgs == 0 or val_lbls == 0:
        print(
            "\n[ABORTED] Dataset is not ready for training.\n"
            "Please add real labelled road hazard images and YOLO .txt labels into:\n"
            f"  - {DATASET_DIR / 'train' / 'images'} & labels/\n"
            f"  - {DATASET_DIR / 'val' / 'images'} & labels/\n"
            "See training/README.md for collection & annotation instructions."
        )
        sys.exit(1)

    if train_bad or val_bad:
        print("\n[ERROR] Invalid label entries detected (expected class IDs 0, 1, 2):")
        for issue in (train_bad + val_bad)[:10]:
            print(f"  - {issue}")
        sys.exit(1)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Train custom RoadGuard AI YOLO model.")
    parser.add_argument(
        "--model",
        type=str,
        default="yolo11n.pt",
        help="Lightweight pretrained YOLO checkpoint for transfer learning (e.g. yolo11n.pt, yolov8n.pt).",
    )
    parser.add_argument("--epochs", type=int, default=50, help="Number of training epochs.")
    parser.add_argument("--imgsz", type=int, default=640, help="Training image resolution.")
    parser.add_argument(
        "--batch",
        type=int,
        default=None,
        help="Batch size (defaults to 16 on GPU, 8 on CPU).",
    )
    parser.add_argument(
        "--device",
        type=str,
        default=None,
        help="Training device ('0' for GPU, 'cpu' for CPU). Auto-detected if omitted.",
    )
    parser.add_argument(
        "--patience",
        type=int,
        default=15,
        help="Early stopping patience (epochs without mAP improvement).",
    )
    parser.add_argument("--name", type=str, default="roadguard_yolo", help="Run output folder name.")
    parser.add_argument(
        "--no-export",
        action="store_true",
        help="Skip copying best.pt to backend/weights/best.pt after training.",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    verify_dataset()

    has_cuda = torch.cuda.is_available()
    device = args.device if args.device is not None else ("0" if has_cuda else "cpu")
    is_cpu = device.lower() == "cpu"
    batch_size = args.batch if args.batch is not None else (8 if is_cpu else 16)
    workers = 0 if is_cpu else 2

    print("\n=== Training Configuration ===")
    print(f"Base Checkpoint : {args.model}")
    print(f"Device          : {device} ({'CPU fallback' if is_cpu else 'CUDA GPU'})")
    print(f"Epochs / Batch  : {args.epochs} epochs / batch={batch_size} / imgsz={args.imgsz}")

    if is_cpu:
        print(
            "[NOTE] Running on CPU. For large datasets (500+ images), Google Colab T4 GPU "
            "is strongly recommended."
        )

    # Ensure relative `path: ./dataset` in data.yaml resolves from training/
    os.chdir(TRAINING_DIR)

    model = YOLO(args.model)
    results = model.train(
        data=str(DATA_YAML),
        epochs=args.epochs,
        imgsz=args.imgsz,
        batch=batch_size,
        device=device,
        workers=workers,
        patience=args.patience,
        amp=not is_cpu,
        project=str(TRAINING_DIR / "runs"),
        name=args.name,
        exist_ok=True,
        # Augmentations helpful for roadside imagery (lighting, scale, horizontal flip)
        hsv_h=0.015,
        hsv_s=0.5,
        hsv_v=0.4,
        fliplr=0.5,
        mosaic=1.0,
    )

    best_trained = Path(results.save_dir) / "weights" / "best.pt"
    if not best_trained.exists():
        print(f"[WARNING] Expected trained weights not found at {best_trained}")
        sys.exit(1)

    print(f"\n[SUCCESS] Training complete! Best weights saved at: {best_trained}")

    if not args.no_export:
        BACKEND_WEIGHTS_PATH.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(best_trained, BACKEND_WEIGHTS_PATH)
        print(f"[EXPORTED] Copied best.pt to backend: {BACKEND_WEIGHTS_PATH}")
        print("Restart your FastAPI backend to switch RoadGuard AI from DEMO MODE to live YOLO inference.")


if __name__ == "__main__":
    main()
