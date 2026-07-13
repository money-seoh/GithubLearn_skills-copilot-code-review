"""
Announcement endpoints for the High School Management System API
"""

from datetime import datetime
from uuid import uuid4
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException, Query
from bson import ObjectId
from pydantic import BaseModel, Field, field_validator, model_validator

from ..database import announcements_collection, teachers_collection

router = APIRouter(
    prefix="/announcements",
    tags=["announcements"]
)


class AnnouncementInput(BaseModel):
    """Request model for creating and updating announcements."""

    message: str = Field(min_length=1, max_length=500)
    expires_at: datetime
    starts_at: Optional[datetime] = None

    @field_validator("message")
    @classmethod
    def validate_message(cls, value: str) -> str:
        trimmed_value = value.strip()
        if not trimmed_value:
            raise ValueError("Message is required")
        return trimmed_value

    @model_validator(mode="after")
    def validate_dates(self) -> "AnnouncementInput":
        if self.starts_at and self.starts_at > self.expires_at:
            raise ValueError("Start date must be before expiration date")
        return self


def _serialize_announcement(announcement: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": str(announcement["_id"]),
        "message": announcement["message"],
        "starts_at": announcement.get("starts_at").isoformat() if announcement.get("starts_at") else None,
        "expires_at": announcement["expires_at"].isoformat()
    }


def _require_signed_in_user(teacher_username: Optional[str]) -> None:
    if not teacher_username:
        raise HTTPException(status_code=401, detail="Authentication required for this action")

    teacher = teachers_collection.find_one({"_id": teacher_username})
    if not teacher:
        raise HTTPException(status_code=401, detail="Invalid teacher credentials")


def _id_query(announcement_id: str) -> Dict[str, Any]:
    query_options: List[Dict[str, Any]] = [{"_id": announcement_id}]
    if ObjectId.is_valid(announcement_id):
        query_options.append({"_id": ObjectId(announcement_id)})
    return {"$or": query_options}


@router.get("", response_model=List[Dict[str, Any]])
@router.get("/", response_model=List[Dict[str, Any]])
def get_active_announcements() -> List[Dict[str, Any]]:
    """Get currently active announcements for all users."""
    now = datetime.utcnow()
    query = {
        "expires_at": {"$gte": now},
        "$or": [
            {"starts_at": {"$exists": False}},
            {"starts_at": None},
            {"starts_at": {"$lte": now}}
        ]
    }

    announcements = announcements_collection.find(query).sort("expires_at", 1)
    return [_serialize_announcement(announcement) for announcement in announcements]


@router.get("/all", response_model=List[Dict[str, Any]])
def get_all_announcements(teacher_username: Optional[str] = Query(None)) -> List[Dict[str, Any]]:
    """Get all announcements for management UI. Requires a signed-in user."""
    _require_signed_in_user(teacher_username)

    announcements = announcements_collection.find({}).sort("expires_at", 1)
    return [_serialize_announcement(announcement) for announcement in announcements]


@router.post("", response_model=Dict[str, Any])
@router.post("/", response_model=Dict[str, Any])
def create_announcement(payload: AnnouncementInput, teacher_username: Optional[str] = Query(None)) -> Dict[str, Any]:
    """Create a new announcement. Requires a signed-in user."""
    _require_signed_in_user(teacher_username)

    document = {
        "_id": f"announcement-{uuid4().hex}",
        "message": payload.message,
        "expires_at": payload.expires_at,
    }
    if payload.starts_at:
        document["starts_at"] = payload.starts_at

    result = announcements_collection.insert_one(document)
    created = announcements_collection.find_one({"_id": result.inserted_id})

    if not created:
        raise HTTPException(status_code=500, detail="Failed to create announcement")

    return _serialize_announcement(created)


@router.put("/{announcement_id}", response_model=Dict[str, Any])
def update_announcement(
    announcement_id: str,
    payload: AnnouncementInput,
    teacher_username: Optional[str] = Query(None)
) -> Dict[str, Any]:
    """Update an existing announcement. Requires a signed-in user."""
    _require_signed_in_user(teacher_username)

    existing = announcements_collection.find_one(_id_query(announcement_id))
    if not existing:
        raise HTTPException(status_code=404, detail="Announcement not found")

    update_doc = {
        "message": payload.message,
        "expires_at": payload.expires_at,
        "starts_at": payload.starts_at,
    }

    announcements_collection.update_one(
        _id_query(announcement_id),
        {"$set": update_doc}
    )

    updated = announcements_collection.find_one(_id_query(announcement_id))
    if not updated:
        raise HTTPException(status_code=500, detail="Failed to update announcement")

    return _serialize_announcement(updated)


@router.delete("/{announcement_id}", response_model=Dict[str, str])
def delete_announcement(announcement_id: str, teacher_username: Optional[str] = Query(None)) -> Dict[str, str]:
    """Delete an announcement. Requires a signed-in user."""
    _require_signed_in_user(teacher_username)

    result = announcements_collection.delete_one(_id_query(announcement_id))
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Announcement not found")

    return {"message": "Announcement deleted"}
