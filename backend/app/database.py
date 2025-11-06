import aiosqlite
import os
from pathlib import Path
from typing import Optional, List, Dict, Any

DB_PATH = Path(__file__).parent.parent / "gallery.db"


async def init_db():
    """Initialize the database with required tables."""
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute("""
            CREATE TABLE IF NOT EXISTS media (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                file_id TEXT NOT NULL,
                file_unique_id TEXT UNIQUE NOT NULL,
                file_type TEXT NOT NULL,
                file_path TEXT NOT NULL,
                thumbnail_path TEXT,
                uploaded_by INTEGER NOT NULL,
                uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                width INTEGER,
                height INTEGER,
                duration INTEGER,
                file_size INTEGER
            )
        """)

        await db.execute("""
            CREATE TABLE IF NOT EXISTS categories (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT UNIQUE NOT NULL,
                color TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        await db.execute("""
            CREATE TABLE IF NOT EXISTS media_categories (
                media_id INTEGER NOT NULL,
                category_id INTEGER NOT NULL,
                categorized_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (media_id, category_id),
                FOREIGN KEY (media_id) REFERENCES media (id) ON DELETE CASCADE,
                FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE CASCADE
            )
        """)

        # Insert default "Delete" category
        await db.execute("""
            INSERT OR IGNORE INTO categories (name, color)
            VALUES ('Delete', '#FF0000')
        """)

        await db.commit()


class MediaDB:
    @staticmethod
    async def add_media(file_id: str, file_unique_id: str, file_type: str,
                       file_path: str, uploaded_by: int, thumbnail_path: Optional[str] = None,
                       width: Optional[int] = None, height: Optional[int] = None,
                       duration: Optional[int] = None, file_size: Optional[int] = None) -> int:
        """Add a new media item to the database."""
        async with aiosqlite.connect(DB_PATH) as db:
            cursor = await db.execute("""
                INSERT INTO media (file_id, file_unique_id, file_type, file_path, thumbnail_path,
                                 uploaded_by, width, height, duration, file_size)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (file_id, file_unique_id, file_type, file_path, thumbnail_path,
                  uploaded_by, width, height, duration, file_size))
            await db.commit()
            return cursor.lastrowid

    @staticmethod
    async def get_all_media(limit: int = 100, offset: int = 0) -> List[Dict[str, Any]]:
        """Get all media items with their categories."""
        async with aiosqlite.connect(DB_PATH) as db:
            db.row_factory = aiosqlite.Row
            cursor = await db.execute("""
                SELECT m.*, GROUP_CONCAT(c.name) as categories
                FROM media m
                LEFT JOIN media_categories mc ON m.id = mc.media_id
                LEFT JOIN categories c ON mc.category_id = c.id
                GROUP BY m.id
                ORDER BY m.uploaded_at DESC
                LIMIT ? OFFSET ?
            """, (limit, offset))
            rows = await cursor.fetchall()
            return [dict(row) for row in rows]

    @staticmethod
    async def get_uncategorized_media(limit: int = 100) -> List[Dict[str, Any]]:
        """Get media items that haven't been categorized yet."""
        async with aiosqlite.connect(DB_PATH) as db:
            db.row_factory = aiosqlite.Row
            cursor = await db.execute("""
                SELECT m.*
                FROM media m
                LEFT JOIN media_categories mc ON m.id = mc.media_id
                WHERE mc.media_id IS NULL
                ORDER BY m.uploaded_at ASC
                LIMIT ?
            """, (limit,))
            rows = await cursor.fetchall()
            return [dict(row) for row in rows]

    @staticmethod
    async def get_media_by_id(media_id: int) -> Optional[Dict[str, Any]]:
        """Get a specific media item by ID."""
        async with aiosqlite.connect(DB_PATH) as db:
            db.row_factory = aiosqlite.Row
            cursor = await db.execute("""
                SELECT m.*, GROUP_CONCAT(c.name) as categories
                FROM media m
                LEFT JOIN media_categories mc ON m.id = mc.media_id
                LEFT JOIN categories c ON mc.category_id = c.id
                WHERE m.id = ?
                GROUP BY m.id
            """, (media_id,))
            row = await cursor.fetchone()
            return dict(row) if row else None

    @staticmethod
    async def delete_media(media_id: int) -> bool:
        """Delete a media item."""
        async with aiosqlite.connect(DB_PATH) as db:
            await db.execute("DELETE FROM media WHERE id = ?", (media_id,))
            await db.commit()
            return True


class CategoryDB:
    @staticmethod
    async def create_category(name: str, color: Optional[str] = None) -> int:
        """Create a new category."""
        async with aiosqlite.connect(DB_PATH) as db:
            cursor = await db.execute("""
                INSERT INTO categories (name, color) VALUES (?, ?)
            """, (name, color))
            await db.commit()
            return cursor.lastrowid

    @staticmethod
    async def get_all_categories() -> List[Dict[str, Any]]:
        """Get all categories."""
        async with aiosqlite.connect(DB_PATH) as db:
            db.row_factory = aiosqlite.Row
            cursor = await db.execute("""
                SELECT * FROM categories ORDER BY name
            """)
            rows = await cursor.fetchall()
            return [dict(row) for row in rows]

    @staticmethod
    async def delete_category(category_id: int) -> bool:
        """Delete a category."""
        async with aiosqlite.connect(DB_PATH) as db:
            await db.execute("DELETE FROM categories WHERE id = ?", (category_id,))
            await db.commit()
            return True

    @staticmethod
    async def categorize_media(media_id: int, category_ids: List[int]) -> bool:
        """Assign categories to a media item. Replaces existing categories."""
        async with aiosqlite.connect(DB_PATH) as db:
            # Remove existing categories
            await db.execute("DELETE FROM media_categories WHERE media_id = ?", (media_id,))

            # Add new categories
            for category_id in category_ids:
                await db.execute("""
                    INSERT INTO media_categories (media_id, category_id) VALUES (?, ?)
                """, (media_id, category_id))

            await db.commit()
            return True

    @staticmethod
    async def add_category_to_media(media_id: int, category_id: int) -> bool:
        """Add a single category to a media item without removing existing ones."""
        async with aiosqlite.connect(DB_PATH) as db:
            await db.execute("""
                INSERT OR IGNORE INTO media_categories (media_id, category_id) VALUES (?, ?)
            """, (media_id, category_id))
            await db.commit()
            return True

    @staticmethod
    async def remove_category_from_media(media_id: int, category_id: int) -> bool:
        """Remove a category from a media item."""
        async with aiosqlite.connect(DB_PATH) as db:
            await db.execute("""
                DELETE FROM media_categories
                WHERE media_id = ? AND category_id = ?
            """, (media_id, category_id))
            await db.commit()
            return True
