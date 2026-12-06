export interface PurworejoVideoItem {
  _id?: string | null;
  title?: string | null;
  location?: string | null;
  type?: string | null;
  src?: string | null;
  hidden?: boolean | null;
}

export interface PurworejoLinkedVideoRef {
  _id?: string | null;
  src?: string | null;
}

export interface PurworejoLocationItem {
  _id?: string | null;
  name?: string | null;
  description?: string | null;
  type?: string | null;
  lat?: number | string | null;
  lng?: number | string | null;
  hidden?: boolean | null;
  linkedVideoId?: string | PurworejoLinkedVideoRef | null;
}
