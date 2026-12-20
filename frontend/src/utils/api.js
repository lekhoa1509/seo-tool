import axios from 'axios';

const DEFAULT_TIMEOUT = 120000;
const LONG_RUNNING_TIMEOUT = 300000;

const BASE_URL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : '/api';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: DEFAULT_TIMEOUT,
});

function normalizeApiErrorMessage(message) {
  const cleaned = String(message || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (/504 Gateway Time-out/i.test(cleaned)) {
    return 'AI provider bị timeout (504). Hãy thử lại bằng luồng streaming hoặc giảm số từ.';
  }

  return cleaned;
}

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
      return Promise.reject(new Error('Yêu cầu xử lý quá lâu. Nếu đang tạo kèm hình ảnh, hãy thử lại bằng nút Viết trực tiếp (Stream) hoặc tắt hình ảnh.'));
    }

    const responseData = error.response?.data;
    const rawMessage = responseData?.error || (typeof responseData === 'string' ? responseData : error.message);
    const message = normalizeApiErrorMessage(rawMessage || 'An error occurred');
    return Promise.reject(new Error(message));
  }
);

export const keywordsAPI = {
  research: (data) => api.post('/keywords/research', data),
  analyze: (data) => api.post('/keywords/analyze', data),
};

export const auditAPI = {
  auditUrl: (data) => api.post('/audit/url', data),
  quickCheck: (data) => api.post('/audit/quick', data),
};

export const competitorsAPI = {
  analyze: (data) => api.post('/competitors/analyze', data),
  backlinks: (data) => api.post('/competitors/backlinks', data),
};

export const contentAPI = {
  optimize: (data) => api.post('/content/optimize', data),
  outline: (data) => api.post('/content/outline', data),
};

export const blogAPI = {
  generate: (data) => api.post('/blog/generate', data, { timeout: LONG_RUNNING_TIMEOUT }),
  improve: (data) => api.post('/blog/improve', data),
  titles: (data) => api.post('/blog/titles', data),
  publishWordPress: (data) => api.post('/blog/publish-wordpress', data),
  previewProductTabs: (data) => api.post('/blog/wp-product-tabs/preview', data, { timeout: LONG_RUNNING_TIMEOUT }),
  syncProductTabs: (data) => api.post('/blog/wp-product-tabs/sync', data, { timeout: LONG_RUNNING_TIMEOUT }),
};

export const productTabsAPI = {
  listProducts: (data) => api.post('/product-tabs/products', data, { timeout: LONG_RUNNING_TIMEOUT }),
  getProduct: (data) => api.post('/product-tabs/product', data, { timeout: LONG_RUNNING_TIMEOUT }),
  saveProductTabs: (data) => api.post('/product-tabs/save', data, { timeout: LONG_RUNNING_TIMEOUT }),
  previewSync: (data) => api.post('/product-tabs/preview', data, { timeout: LONG_RUNNING_TIMEOUT }),
  syncFromSheet: (data) => api.post('/product-tabs/sync', data, { timeout: LONG_RUNNING_TIMEOUT }),
  googleStatus: () => api.get('/product-tabs/google/status'),
  googleAuth: () => api.get('/product-tabs/google/auth'),
  markMissingProducts: (data) => api.post('/product-tabs/mark-missing', data, { timeout: LONG_RUNNING_TIMEOUT }),
};

export const wpPostFinderAPI = {
  preview: data => api.post('/wp-post-finder/preview', data),
  apply: data => api.post('/wp-post-finder/apply', data, { timeout: LONG_RUNNING_TIMEOUT }),
  backups: data => api.post('/wp-post-finder/backups', data),
  undo: data => api.post('/wp-post-finder/undo', data, { timeout: LONG_RUNNING_TIMEOUT }),
  search: (data) => api.post('/wp-post-finder/search', data, { timeout: LONG_RUNNING_TIMEOUT }),
};

export const chatAPI = {
  message: (data) => api.post('/chat/message', data),
};

export const imageAPI = {
  generateSeo: (data) => api.post('/images/seo', data, { timeout: LONG_RUNNING_TIMEOUT }),
  editSeo: (data) => api.post('/images/seo/edit', data, { timeout: LONG_RUNNING_TIMEOUT }),
};

export const salesAPI = {
  dashboard: (data) => api.post('/sales/dashboard', data, { timeout: LONG_RUNNING_TIMEOUT }),
  intentMap: (data) => api.post('/sales/intent-map', data, { timeout: LONG_RUNNING_TIMEOUT }),
  moneyPage: (data) => api.post('/sales/money-page', data, { timeout: LONG_RUNNING_TIMEOUT }),
  internalLinks: (data) => api.post('/sales/internal-links', data, { timeout: LONG_RUNNING_TIMEOUT }),
  serpGap: (data) => api.post('/sales/serp-gap', data, { timeout: LONG_RUNNING_TIMEOUT }),
  rankOpportunities: (data) => api.post('/sales/rank-opportunities', data, { timeout: LONG_RUNNING_TIMEOUT }),
  croSchema: (data) => api.post('/sales/cro-schema', data, { timeout: LONG_RUNNING_TIMEOUT }),
};

export const gscAPI = {
  getAuthUrl: () => api.get('/gsc/auth'),
  getStatus: () => api.get('/gsc/status'),
  disconnect: () => api.post('/gsc/disconnect'),
  getSites: () => api.get('/gsc/sites'),
  getPerformance: (data) => api.post('/gsc/performance', data),
  getPages: (data) => api.post('/gsc/pages', data),
  getSummary: (data) => api.post('/gsc/summary', data),
};

export const settingsAPI = {
  models: () => api.get('/settings/models'),
  get: () => api.get('/settings'),
  save: (data) => api.post('/settings', data),
};

export default api;
