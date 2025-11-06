import { useState, useEffect, useRef } from 'react';
import { mediaApi, categoryApi } from '../api';
import { MediaItem, Category } from '../types';
import './Tinder.css';

const Tinder = () => {
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [selectedPie, setSelectedPie] = useState<number | null>(null);

  const cardRef = useRef<HTMLDivElement>(null);
  const startPosRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [mediaResponse, categoriesResponse] = await Promise.all([
        mediaApi.getMedia(true, 100, 0), // Only uncategorized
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

  const getPieSliceFromAngle = (angle: number): number => {
    if (categories.length === 0) return -1;

    // Normalize angle to 0-360
    const normalizedAngle = ((angle % 360) + 360) % 360;

    // Calculate which slice based on number of categories
    const sliceSize = 360 / categories.length;
    const offset = sliceSize / 2; // Start first slice at top

    const adjustedAngle = (normalizedAngle + offset) % 360;
    const sliceIndex = Math.floor(adjustedAngle / sliceSize);

    return sliceIndex % categories.length;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    startPosRef.current = { x: touch.clientX, y: touch.clientY };
    setIsDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;

    const touch = e.touches[0];
    const dx = touch.clientX - startPosRef.current.x;
    const dy = touch.clientY - startPosRef.current.y;

    setDragOffset({ x: dx, y: dy });

    // Calculate angle and distance
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance > 50) {
      const angle = Math.atan2(dy, dx) * (180 / Math.PI);
      const pieIndex = getPieSliceFromAngle(angle);
      setSelectedPie(pieIndex);
    } else {
      setSelectedPie(null);
    }
  };

  const handleTouchEnd = async () => {
    if (!isDragging) return;

    const distance = Math.sqrt(
      dragOffset.x * dragOffset.x + dragOffset.y * dragOffset.y
    );

    // If dragged far enough and a category was selected
    if (distance > 100 && selectedPie !== null && categories[selectedPie]) {
      const currentItem = media[currentIndex];
      if (currentItem) {
        try {
          await mediaApi.categorizeMedia([currentItem.id], [categories[selectedPie].id]);

          // Check if it's the delete category
          if (categories[selectedPie].name === 'Delete') {
            await mediaApi.deleteMedia(currentItem.id);
          }

          // Move to next item
          setCurrentIndex(currentIndex + 1);
        } catch (error) {
          console.error('Failed to categorize:', error);
        }
      }
    }

    // Reset
    setIsDragging(false);
    setDragOffset({ x: 0, y: 0 });
    setSelectedPie(null);
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  if (categories.length === 0) {
    return (
      <div className="empty-state">
        <h2>No categories</h2>
        <p>Create categories first to start categorizing!</p>
      </div>
    );
  }

  if (currentIndex >= media.length) {
    return (
      <div className="empty-state">
        <h2>All done!</h2>
        <p>All media has been categorized.</p>
        <button onClick={() => { setCurrentIndex(0); loadData(); }}>
          Reload
        </button>
      </div>
    );
  }

  const currentItem = media[currentIndex];

  return (
    <div className="tinder-container">
      <div className="progress-bar">
        <div
          className="progress-fill"
          style={{ width: `${((currentIndex + 1) / media.length) * 100}%` }}
        />
      </div>

      <div className="counter">
        {currentIndex + 1} / {media.length}
      </div>

      {isDragging && (
        <div className="pie-overlay">
          <svg viewBox="0 0 200 200" className="pie-chart">
            {categories.map((category, index) => {
              const sliceSize = 360 / categories.length;
              const startAngle = (index * sliceSize - 90) * (Math.PI / 180);
              const endAngle = ((index + 1) * sliceSize - 90) * (Math.PI / 180);

              const x1 = 100 + 80 * Math.cos(startAngle);
              const y1 = 100 + 80 * Math.sin(startAngle);
              const x2 = 100 + 80 * Math.cos(endAngle);
              const y2 = 100 + 80 * Math.sin(endAngle);

              const largeArcFlag = sliceSize > 180 ? 1 : 0;

              return (
                <g key={category.id}>
                  <path
                    d={`M 100 100 L ${x1} ${y1} A 80 80 0 ${largeArcFlag} 1 ${x2} ${y2} Z`}
                    fill={category.color || '#999'}
                    opacity={selectedPie === index ? 0.9 : 0.5}
                    stroke="white"
                    strokeWidth="2"
                  />
                  <text
                    x={100 + 50 * Math.cos((startAngle + endAngle) / 2)}
                    y={100 + 50 * Math.sin((startAngle + endAngle) / 2)}
                    textAnchor="middle"
                    fill="white"
                    fontSize="12"
                    fontWeight="bold"
                  >
                    {category.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      <div
        ref={cardRef}
        className="swipe-card"
        style={{
          transform: `translate(${dragOffset.x}px, ${dragOffset.y}px) rotate(${dragOffset.x * 0.1}deg)`,
          transition: isDragging ? 'none' : 'transform 0.3s ease',
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {currentItem.file_type === 'photo' ? (
          <img src={currentItem.url} alt="" draggable={false} />
        ) : (
          <video src={currentItem.url} controls={false} />
        )}
      </div>

      <div className="hint-text">
        Swipe in any direction to categorize
      </div>
    </div>
  );
};

export default Tinder;
