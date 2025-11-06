import axios from 'axios';
import { MediaResponse, CategoriesResponse, Category } from './types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
});

export const mediaApi = {
  getMedia: async (uncategorizedOnly = false, limit = 100, offset = 0): Promise<MediaResponse> => {
    const response = await api.get('/api/media', {
      params: { uncategorized_only: uncategorizedOnly, limit, offset }
    });
    return response.data;
  },

  getMediaById: async (id: number) => {
    const response = await api.get(`/api/media/${id}`);
    return response.data;
  },

  deleteMedia: async (id: number) => {
    const response = await api.delete(`/api/media/${id}`);
    return response.data;
  },

  addCategoryToMedia: async (mediaId: number, categoryId: number) => {
    const response = await api.post(`/api/media/${mediaId}/categories`, {
      category_id: categoryId
    });
    return response.data;
  },

  removeCategoryFromMedia: async (mediaId: number, categoryId: number) => {
    const response = await api.delete(`/api/media/${mediaId}/categories/${categoryId}`);
    return response.data;
  },

  categorizeMedia: async (mediaIds: number[], categoryIds: number[]) => {
    const response = await api.post('/api/media/categorize', {
      media_ids: mediaIds,
      category_ids: categoryIds
    });
    return response.data;
  }
};

export const categoryApi = {
  getCategories: async (): Promise<CategoriesResponse> => {
    const response = await api.get('/api/categories');
    return response.data;
  },

  createCategory: async (name: string, color?: string): Promise<Category> => {
    const response = await api.post('/api/categories', { name, color });
    return response.data;
  },

  deleteCategory: async (id: number) => {
    const response = await api.delete(`/api/categories/${id}`);
    return response.data;
  }
};
