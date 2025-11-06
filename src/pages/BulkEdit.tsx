import { useState, useEffect, useRef } from 'react';
import { mediaApi, categoryApi } from '../api';
import { MediaItem, Category } from '../types';
import './BulkEdit.css';

const BulkEdit = () => {
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [isSelecting, setIsSelecting] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const autoScrollRef = useRef<number | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [mediaResponse, categoriesResponse] = await Promise.all([
        mediaApi.getMedia(false, 100, 0),
        categoryApi.getCategories()
      ]);
      setMedia(mediaResponse.media);
      setCategories(categoriesResponse.categories);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLongPressStart = (id: number) => {
    longPressTimerRef.current = window.setTimeout(() => {
      setIsSelecting(true);
      setSelectedIds(new Set([id]));
    }, 500);
  };

  const handleLongPressEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isSelecting) return;

    const touch = e.touches[0];
    const element = document.elementFromPoint(touch.clientX, touch.clientY);
    const itemElement = element?.closest('.bulk-item');

    if (itemElement) {
      const id = parseInt(itemElement.getAttribute('data-id') || '0');
      if (id && !selectedIds.has(id)) {
        setSelectedIds(new Set([...selectedIds, id]));
      }
    }

    // Auto-scroll
    const container = containerRef.current;
    if (container) {
      const rect = container.getBoundingClientRect();
      const scrollThreshold = 100;

      if (touch.clientY < rect.top + scrollThreshold) {
        startAutoScroll(-5);
      } else if (touch.clientY > rect.bottom - scrollThreshold) {
        startAutoScroll(5);
      } else {
        stopAutoScroll();
      }
    }
  };

  const startAutoScroll = (speed: number) => {
    if (autoScrollRef.current) return;

    autoScrollRef.current = window.setInterval(() => {
      if (containerRef.current) {
        containerRef.current.scrollTop += speed;
      }
    }, 16);
  };

  const stopAutoScroll = () => {
    if (autoScrollRef.current) {
      clearInterval(autoScrollRef.current);
      autoScrollRef.current = null;
    }
  };

  const handleTouchEnd = () => {
    handleLongPressEnd();
    stopAutoScroll();
  };

  const toggleSelection = (id: number) => {
    if (!isSelecting) return;

    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
    setIsSelecting(false);
  };

  const handleCategorize = async (categoryId: number) => {
    try {
      await mediaApi.categorizeMedia(Array.from(selectedIds), [categoryId]);
      setShowCategoryModal(false);
      clearSelection();
      await loadData();
    } catch (error) {
      console.error('Failed to categorize:', error);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Delete ${selectedIds.size} items?`)) return;

    try {
      await Promise.all(
        Array.from(selectedIds).map(id => mediaApi.deleteMedia(id))
      );
      clearSelection();
      await loadData();
    } catch (error) {
      console.error('Failed to delete:', error);
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="bulk-container" ref={containerRef}>
      {isSelecting && (
        <div className="bulk-toolbar">
          <span>{selectedIds.size} selected</span>
          <div className="toolbar-actions">
            <button onClick={() => setShowCategoryModal(true)}>Categorize</button>
            <button onClick={handleDelete} className="delete-btn">Delete</button>
            <button onClick={clearSelection}>Cancel</button>
          </div>
        </div>
      )}

      <div
        className="bulk-grid"
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {media.map((item) => (
          <div
            key={item.id}
            data-id={item.id}
            className={`bulk-item ${selectedIds.has(item.id) ? 'selected' : ''}`}
            onTouchStart={() => handleLongPressStart(item.id)}
            onTouchEnd={handleLongPressEnd}
            onClick={() => toggleSelection(item.id)}
          >
            {item.file_type === 'photo' ? (
              <img src={item.url} alt="" loading="lazy" />
            ) : (
              <div className="video-thumbnail">
                {item.thumbnail_url ? (
                  <img src={item.thumbnail_url} alt="" loading="lazy" />
                ) : (
                  <div className="video-placeholder">▶️</div>
                )}
              </div>
            )}
            {selectedIds.has(item.id) && (
              <div className="selection-indicator">✓</div>
            )}
          </div>
        ))}
      </div>

      {showCategoryModal && (
        <div className="modal-overlay" onClick={() => setShowCategoryModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Select Category</h3>
            <div className="category-list">
              {categories.map((category) => (
                <button
                  key={category.id}
                  className="category-option"
                  style={{ borderLeft: `4px solid ${category.color || '#999'}` }}
                  onClick={() => handleCategorize(category.id)}
                >
                  {category.name}
                </button>
              ))}
            </div>
            <button onClick={() => setShowCategoryModal(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default BulkEdit;
