from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database.session import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(160), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), default="user", nullable=False)  # 'user' | 'admin'
    phone = Column(String(30), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    detection_results = relationship("DetectionResult", back_populates="user")
    hazard_reports = relationship("HazardReport", back_populates="user")
    maintenance_updates = relationship("MaintenanceUpdate", back_populates="updated_by")


class Location(Base):
    __tablename__ = "locations"

    id = Column(Integer, primary_key=True, index=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    road_name = Column(String(180), nullable=False)
    area = Column(String(120), default="Gokulam III Stage", nullable=False)
    city = Column(String(80), default="Mysuru", nullable=False)
    state = Column(String(80), default="Karnataka", nullable=False)
    landmark = Column(String(180), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    hazard_reports = relationship("HazardReport", back_populates="location")


class DetectionResult(Base):
    __tablename__ = "detection_results"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    original_image_path = Column(String(500), nullable=False)
    annotated_image_path = Column(String(500), nullable=True)
    segmented_image_path = Column(String(500), nullable=True)
    media_type = Column(String(20), default="image", nullable=False)  # 'image' | 'video'
    primary_hazard_type = Column(String(60), nullable=False)  # Pothole | Road Crack | Waterlogging | None Detected
    confidence_score = Column(Float, nullable=False)  # 0-100 percentage
    severity = Column(String(20), nullable=False)  # Low | Medium | High | Critical
    damaged_area_ratio = Column(Float, default=0.0, nullable=False)  # percentage of frame area
    segmentation_available = Column(Boolean, default=False, nullable=False)
    inference_mode = Column(String(20), default="demo", nullable=False)  # 'yolo' | 'demo'
    model_name = Column(String(120), default="demo-simulator", nullable=False)
    detections_json = Column(Text, default="[]", nullable=False)
    preprocessing_info_json = Column(Text, default="{}", nullable=False)
    detected_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="detection_results")
    hazard_report = relationship("HazardReport", back_populates="detection_result", uselist=False)


class HazardReport(Base):
    __tablename__ = "hazard_reports"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    detection_result_id = Column(Integer, ForeignKey("detection_results.id"), nullable=True, index=True)
    location_id = Column(Integer, ForeignKey("locations.id"), nullable=True, index=True)

    hazard_type = Column(String(60), nullable=False, index=True)
    confidence_score = Column(Float, nullable=False)
    severity = Column(String(20), nullable=False, index=True)
    image_path = Column(String(500), nullable=False)
    annotated_image_path = Column(String(500), nullable=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    description = Column(Text, nullable=True)
    status = Column(String(30), default="Pending", nullable=False, index=True)  # Pending | In Progress | Resolved
    maintenance_remarks = Column(Text, nullable=True)
    reported_at = Column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="hazard_reports")
    detection_result = relationship("DetectionResult", back_populates="hazard_report")
    location = relationship("Location", back_populates="hazard_reports")
    maintenance_updates = relationship(
        "MaintenanceUpdate",
        back_populates="report",
        order_by="MaintenanceUpdate.created_at.desc()",
    )


class MaintenanceUpdate(Base):
    __tablename__ = "maintenance_updates"

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("hazard_reports.id"), nullable=False, index=True)
    updated_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    previous_status = Column(String(30), nullable=True)
    new_status = Column(String(30), nullable=False)
    remarks = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    report = relationship("HazardReport", back_populates="maintenance_updates")
    updated_by = relationship("User", back_populates="maintenance_updates")
