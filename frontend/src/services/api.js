import axios from 'axios';

const API_URL = 'http://localhost:8082';

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

// Auth is handled exclusively via HttpOnly cookies (withCredentials: true).
// No token is stored in sessionStorage or sent via Authorization header.

export const authAPI = {
  login: (email, password) => api.post('/api/auth/login', { email, password }),
  register: (name, email, password, isSuperAdmin = false) => 
    api.post('/api/auth/register', { name, email, password, isSuperAdmin }),
  googleLogin: (email, name, isSignUp = false) => api.post('/api/auth/google', { email, name, isSignUp }),
  logout: () => api.post('/api/auth/logout'),
  getMe: () => api.get('/api/auth/me'),
  forgotPassword: (email) => api.post(`/api/auth/forgot-password?email=${email}`),
  resetPassword: (token, newPassword) => api.post('/api/auth/reset-password', { token, newPassword }),
};

export const workspaceAPI = {
  list: () => api.get('/api/workspaces'),
  get: (id) => api.get(`/api/workspaces/${id}`),
  create: (name, description) => api.post('/api/workspaces', { name, description }),
  delete: (id) => api.delete(`/api/workspaces/${id}`),
  getMembers: (id) => api.get(`/api/workspaces/${id}/members`),
  invite: (id, email, role) => api.post(`/api/workspaces/${id}/invite`, { email, role }),
  removeMember: (id, userId) => api.delete(`/api/workspaces/${id}/members/${userId}`),
  updateRole: (id, userId, role) => api.put(`/api/workspaces/${id}/members/${userId}/role`, { role }),
  getMyRole: (id) => api.get(`/api/workspaces/${id}/my-role`),
  getAuditLogs: (id) => api.get(`/api/workspaces/${id}/audit-logs`),
  join: (id, role) => api.post(`/api/workspaces/${id}/join`, null, { params: { role } }),
};

export const noteAPI = {
  list: (workspaceId) => api.get(`/api/workspaces/${workspaceId}/notes`),

  get: (id) => api.get(`/api/notes/${id}`),

  create: (workspaceId, title, content) =>
    api.post(`/api/workspaces/${workspaceId}/notes`, { title, content }),

  update: (id, title, content) =>
    api.put(`/api/notes/${id}`, { title, content }),

  delete: (id) =>
    api.delete(`/api/notes/${id}`),

  getHistory: (id) =>
    api.get(`/api/notes/${id}/history`),

  restore: (id, versionId) =>
    api.post(`/api/notes/${id}/restore/${versionId}`),

  exportPdf: (id) =>
    api.get(`/api/notes/${id}/export/pdf`, {
      responseType: "blob",
    }),
};

export const commentAPI = {
  list: (noteId) => api.get(`/api/notes/${noteId}/comments`),
  create: (noteId, content, parentId = null) => api.post(`/api/notes/${noteId}/comments`, { content, parentId }),
  delete: (id) => api.delete(`/api/comments/${id}`),
};

export const fileAPI = {
  list: (noteId) => api.get(`/api/notes/${noteId}/attachments`),
  upload: (noteId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/api/notes/${noteId}/attachments`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  delete: (id) => api.delete(`/api/files/attachments/${id}`),
  getDownloadUrl: (id) => `${API_URL}/api/files/download/${id}`,
};

export const notificationAPI = {
  list: () => api.get('/api/notifications'),
  listUnread: () => api.get('/api/notifications/unread'),
  markRead: (id) => api.put(`/api/notifications/${id}/read`),
  markAllRead: () => api.put('/api/notifications/read-all'),
};

export const analyticsAPI = {
  get: (workspaceId) => api.get(`/api/workspaces/${workspaceId}/analytics`),
};

export const aiAPI = {
  summarize: (noteId) => api.post(`/api/notes/${noteId}/ai/summarize`),
  extractTasks: (noteId) => api.post(`/api/notes/${noteId}/ai/extract-tasks`),
  askAssistant: (workspaceId, query) => api.post(`/api/workspaces/${workspaceId}/ai/assistant`, { query }),
  semanticSearch: (workspaceId, query) => api.get(`/api/workspaces/${workspaceId}/ai/search`, { params: { query } }),
  transcribeVoice: (noteId, audioBlob) => {
    const formData = new FormData();
    formData.append('file', audioBlob, 'recording.webm');
    return api.post(`/api/notes/${noteId}/ai/voice-transcribe`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
};

export const adminAPI = {
  listUsers: () => api.get('/api/admin/users'),
  deleteUser: (userId) => api.delete(`/api/admin/users/${userId}`),
  listWorkspaces: () => api.get('/api/admin/workspaces'),
  deleteWorkspace: (workspaceId) => api.delete(`/api/admin/workspaces/${workspaceId}`),
  getStats: () => api.get('/api/admin/stats'),
  getAuditLogs: () => api.get('/api/admin/audit-logs'),
};

export const taskAPI = {
  list: (workspaceId) => api.get(`/api/workspaces/${workspaceId}/tasks`),
  create: (workspaceId, title, description, status, assignedUserId) => 
    api.post(`/api/workspaces/${workspaceId}/tasks`, { title, description, status, assignedUserId }),
  update: (taskId, status, assignedUserId) => 
    api.put(`/api/workspaces/tasks/${taskId}`, null, { params: { status, assignedUserId } }),
  delete: (taskId) => api.delete(`/api/workspaces/tasks/${taskId}`),
  scan: (workspaceId) => api.post(`/api/workspaces/${workspaceId}/tasks/scan`),
};

export default api;
