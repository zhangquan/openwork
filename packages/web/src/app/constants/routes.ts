export const ROUTES = {
  HOME: '/',
  DOCUMENTS: {
    ROOT: '/documents',
    FOLDER: '/documents/folder',
    FILE: '/documents/file',
    SEARCH: '/documents/search',
    GRAPH: '/documents/graph',
  },
  CHAT: {
    ROOT: '/chat',
    CONVERSATION: '/chat/conversation',
  },
  SETTINGS: {
    ROOT: '/settings',
    PROVIDERS: '/settings/providers',
    MODELS: '/settings/models',
  },
};

export const buildQueryString = (params: Record<string, string | number | boolean | null | undefined>) => {
  const queryParams = new URLSearchParams();
  
  Object.entries(params).forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      queryParams.append(key, String(value));
    }
  });
  
  const queryString = queryParams.toString();
  return queryString ? `?${queryString}` : '';
}; 