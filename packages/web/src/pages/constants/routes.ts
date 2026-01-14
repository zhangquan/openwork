export const ROUTES = {
  DOCUMENTS: {
    ROOT: '/documents',
    FOLDER: '/documents/folder',
    FILE: '/documents/file',
    DETAIL: (id: number | string) => `/documents/file/${id}`,
    UPLOAD: '/documents/upload',
    SEARCH: '/documents/search',
  }
} as const;

export const buildQueryString = (params: Record<string, string | number | null>) => {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      searchParams.append(key, value.toString());
    }
  });
  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : '';
}; 