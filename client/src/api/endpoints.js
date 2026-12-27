import api from './client';

export const authApi = {
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
};

export const dashboardApi = {
  get: () => api.get('/dashboard').then((r) => r.data),
};

export const journalApi = {
  getStudents: (params) => api.get('/journal/students', { params }).then((r) => r.data),
  getEntries: (params) => api.get('/journal', { params }).then((r) => r.data),
  createEntry: (payload) => api.post('/journal', payload).then((r) => r.data),
  updateEntry: (id, payload) => api.put(`/journal/${id}`, payload).then((r) => r.data),
  deleteEntry: (id) => api.delete(`/journal/${id}`).then((r) => r.data),
};

export const homeworkApi = {
  getList: (params) => api.get('/homework', { params }).then((r) => r.data),
  create: (payload) => api.post('/homework', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/homework/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/homework/${id}`).then((r) => r.data),
};

export const scheduleApi = {
  get: (params) => api.get('/schedule', { params }).then((r) => r.data),
};

export const aiApi = {
  progressSummary: (payload) => api.post('/ai/progress-summary', payload).then((r) => r.data),
  generateHomework: (payload) => api.post('/ai/generate-homework', payload).then((r) => r.data),
};