import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'sj_auth_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let unauthorizedHandler = null;

export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthAttempt && typeof unauthorizedHandler === 'function') {
      unauthorizedHandler();
    }

    return Promise.reject(error);
  }
);

export const getApiErrorMessage = (error, fallback = 'მოთხოვნის შესრულება ვერ მოხერხდა.') => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.code === 'ECONNABORTED') {
    return 'სერვერის პასუხის ლოდინის დრო ამოიწურა. სცადეთ თავიდან.';
  }
  if (!error?.response) {
    return 'სერვერთან კავშირი ვერ დამყარდა. შეამოწმეთ ინტერნეტი ან სერვერის სტატუსი.';
  }
  return fallback;
};

export default api;