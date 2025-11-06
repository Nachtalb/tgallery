from fastapi import FastAPI, HTTPException, Query
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import List, Optional
from pathlib import Path
import os

from .database import MediaDB, CategoryDB

app = FastAPI(title="Media Gallery API")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount uploads directory
UPLOAD_DIR = Path(__file__).parent.parent / "uploads"
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")


# Pydantic models
class Category(BaseModel):
    name: str
    color: Optional[str] = None


class CategorizeRequest(BaseModel):
    media_ids: List[int]
    category_ids: List[int]


class MediaCategoryRequest(BaseModel):
    category_id: int


# API Routes

@app.get("/api/media")
async def get_media(
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    uncategorized_only: bool = Query(False)
):
    """Get all media items or only uncategorized ones."""
    if uncategorized_only:
        media = await MediaDB.get_uncategorized_media(limit=limit)
    else:
        media = await MediaDB.get_all_media(limit=limit, offset=offset)

    # Convert file paths to URLs
    for item in media:
        item["url"] = f"/uploads/{Path(item['file_path']).name}"
        if item.get("thumbnail_path"):
            item["thumbnail_url"] = f"/uploads/{Path(item['thumbnail_path']).name}"

    return {"media": media, "count": len(media)}


@app.get("/api/media/{media_id}")
async def get_media_item(media_id: int):
    """Get a specific media item."""
    media = await MediaDB.get_media_by_id(media_id)
    if not media:
        raise HTTPException(status_code=404, detail="Media not found")

    media["url"] = f"/uploads/{Path(media['file_path']).name}"
    if media.get("thumbnail_path"):
        media["thumbnail_url"] = f"/uploads/{Path(media['thumbnail_path']).name}"

    return media


@app.delete("/api/media/{media_id}")
async def delete_media(media_id: int):
    """Delete a media item and its files."""
    media = await MediaDB.get_media_by_id(media_id)
    if not media:
        raise HTTPException(status_code=404, detail="Media not found")

    # Delete files
    try:
        file_path = Path(media["file_path"])
        if file_path.exists():
            file_path.unlink()

        if media.get("thumbnail_path"):
            thumb_path = Path(media["thumbnail_path"])
            if thumb_path.exists():
                thumb_path.unlink()
    except Exception as e:
        print(f"Error deleting files: {e}")

    # Delete from database
    await MediaDB.delete_media(media_id)

    return {"message": "Media deleted successfully"}


@app.get("/api/categories")
async def get_categories():
    """Get all categories."""
    categories = await CategoryDB.get_all_categories()
    return {"categories": categories}


@app.post("/api/categories")
async def create_category(category: Category):
    """Create a new category."""
    try:
        category_id = await CategoryDB.create_category(
            name=category.name,
            color=category.color
        )
        return {"id": category_id, "name": category.name, "color": category.color}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.delete("/api/categories/{category_id}")
async def delete_category(category_id: int):
    """Delete a category."""
    # Don't allow deleting the "Delete" category (id=1)
    if category_id == 1:
        raise HTTPException(status_code=400, detail="Cannot delete the default 'Delete' category")

    await CategoryDB.delete_category(category_id)
    return {"message": "Category deleted successfully"}


@app.post("/api/media/{media_id}/categories")
async def add_category_to_media(media_id: int, request: MediaCategoryRequest):
    """Add a category to a media item."""
    media = await MediaDB.get_media_by_id(media_id)
    if not media:
        raise HTTPException(status_code=404, detail="Media not found")

    await CategoryDB.add_category_to_media(media_id, request.category_id)
    return {"message": "Category added successfully"}


@app.delete("/api/media/{media_id}/categories/{category_id}")
async def remove_category_from_media(media_id: int, category_id: int):
    """Remove a category from a media item."""
    await CategoryDB.remove_category_from_media(media_id, category_id)
    return {"message": "Category removed successfully"}


@app.post("/api/media/categorize")
async def categorize_media(request: CategorizeRequest):
    """Categorize multiple media items at once."""
    for media_id in request.media_ids:
        await CategoryDB.categorize_media(media_id, request.category_ids)

    return {"message": f"Categorized {len(request.media_ids)} items"}


@app.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "ok"}
