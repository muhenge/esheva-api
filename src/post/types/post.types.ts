// Shared types for post service
export interface PostPaginatedResult {
  data: any[]; // Will be PostEntity[] with relations
  total: number;
  page: number;
  lastPage: number;
}

export interface PostCursorPaginatedResult {
  data: any[]; // Will be PostEntity[] with relations
  hasNext: boolean;
  nextCursor: string | null;
}