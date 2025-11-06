import { useState, useEffect } from 'react';
import { mediaApi } from '../api';
import { MediaItem } from '../types';
import './Gallery.css';

const Gallery = () => {
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<MediaItem | null>(null);

  useEffect(() => {
    loadMedia();
  }, []);

  const loadMedia = async () => {
    try {
      setLoading(true);
      const response = await mediaApi.getMedia(false, 100, 0);
      setMedia(response.media);
    } catch (error) {
      console.error('Failed to load media:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleItemClick = (item: MediaItem) => {
    setSelectedItem(item);
  };

  const closeModal = () => {
    setSelectedItem(null);
  };

  if (loading) {
    return <div className="loading">Loading gallery...</div>;
  }

  if (media.length === 0) {
    return (
      <div className="empty-state">
        <h2>No media yet</h2>
        <p>Send photos or videos to the bot to get started!</p>
      </div>
    );
  }

  return (
    <div className="gallery-container">
      <div className="gallery-grid">
        {media.map((item) => (
          <div
            key={item.id}
            className="gallery-item"
            onClick={() => handleItemClick(item)}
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
            {item.categories && (
              <div className="item-categories">
                {item.categories.split(',').map((cat, idx) => (
                  <span key={idx} className="category-tag">
                    {cat}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {selectedItem && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={closeModal}>
              ✕
            </button>
            {selectedItem.file_type === 'photo' ? (
              <img src={selectedItem.url} alt="" className="modal-image" />
            ) : (
              <video src={selectedItem.url} controls className="modal-video" />
            )}
            <div className="modal-info">
              <p>Uploaded: {new Date(selectedItem.uploaded_at).toLocaleDateString()}</p>
              {selectedItem.categories && (
                <div className="modal-categories">
                  {selectedItem.categories.split(',').map((cat, idx) => (
                    <span key={idx} className="category-tag">
                      {cat}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Gallery;
