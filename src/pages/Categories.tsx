import { useState, useEffect } from 'react';
import { categoryApi } from '../api';
import { Category } from '../types';
import './Categories.css';

const Categories = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState('#3390ec');

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const response = await categoryApi.getCategories();
      setCategories(response.categories);
    } catch (error) {
      console.error('Failed to load categories:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;

    try {
      await categoryApi.createCategory(newCategoryName, newCategoryColor);
      setNewCategoryName('');
      setNewCategoryColor('#3390ec');
      setShowAddModal(false);
      await loadCategories();
    } catch (error) {
      console.error('Failed to create category:', error);
      alert('Failed to create category. It might already exist.');
    }
  };

  const handleDeleteCategory = async (id: number, name: string) => {
    if (name === 'Delete') {
      alert('Cannot delete the default Delete category');
      return;
    }

    if (!confirm(`Delete category "${name}"?`)) return;

    try {
      await categoryApi.deleteCategory(id);
      await loadCategories();
    } catch (error) {
      console.error('Failed to delete category:', error);
      alert('Failed to delete category');
    }
  };

  const predefinedColors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A',
    '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2',
    '#F8B739', '#52B788', '#FF6F91', '#3390EC'
  ];

  if (loading) {
    return <div className="loading">Loading categories...</div>;
  }

  return (
    <div className="categories-container">
      <div className="categories-header">
        <h2>Categories</h2>
        <button className="add-btn" onClick={() => setShowAddModal(true)}>
          + Add Category
        </button>
      </div>

      <div className="categories-list">
        {categories.map((category) => (
          <div
            key={category.id}
            className="category-item"
            style={{ borderLeft: `6px solid ${category.color || '#999'}` }}
          >
            <div className="category-info">
              <h3>{category.name}</h3>
              <small>Created: {new Date(category.created_at).toLocaleDateString()}</small>
            </div>
            {category.name !== 'Delete' && (
              <button
                className="delete-btn"
                onClick={() => handleDeleteCategory(category.id, category.name)}
              >
                🗑️
              </button>
            )}
          </div>
        ))}
      </div>

      {categories.length === 1 && (
        <div className="hint">
          <p>You only have the default "Delete" category.</p>
          <p>Add more categories to organize your media!</p>
        </div>
      )}

      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Add New Category</h3>

            <div className="form-group">
              <label>Category Name</label>
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="e.g., Vacation, Family, Work"
                autoFocus
              />
            </div>

            <div className="form-group">
              <label>Color</label>
              <div className="color-picker">
                {predefinedColors.map((color) => (
                  <button
                    key={color}
                    className={`color-option ${newCategoryColor === color ? 'selected' : ''}`}
                    style={{ background: color }}
                    onClick={() => setNewCategoryColor(color)}
                  />
                ))}
              </div>
              <input
                type="color"
                value={newCategoryColor}
                onChange={(e) => setNewCategoryColor(e.target.value)}
                className="color-input"
              />
            </div>

            <div className="modal-actions">
              <button onClick={handleAddCategory} disabled={!newCategoryName.trim()}>
                Add Category
              </button>
              <button onClick={() => setShowAddModal(false)} className="cancel-btn">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Categories;
