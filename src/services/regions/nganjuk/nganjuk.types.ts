export interface NganjukCategoryRef {
  id?: number | string | null;
  name?: string | null;
}

export interface NganjukCctvItem {
  id?: number | string | null;
  category_id?: number | string | null;
  name?: string | null;
  url?: string | null;
  posisi?: string | null;
  active?: boolean | number | null;
  latitude?: number | string | null;
  longtitude?: number | string | null;
  longitude?: number | string | null;
  category?: NganjukCategoryRef | null;
}
