export interface MediaItem {
  id: number;
  file_id: string;
  file_unique_id: string;
  file_type: 'photo' | 'video';
  file_path: string;
  thumbnail_path?: string;
  url: string;
  thumbnail_url?: string;
  uploaded_by: number;
  uploaded_at: string;
  width?: number;
  height?: number;
  duration?: number;
  file_size?: number;
  categories?: string;
}

export interface Category {
  id: number;
  name: string;
  color?: string;
  created_at: string;
}

export interface MediaResponse {
  media: MediaItem[];
  count: number;
}

export interface CategoriesResponse {
  categories: Category[];
}
