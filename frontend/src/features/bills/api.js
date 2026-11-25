import { api } from '../../lib/api.js';

export const billsApi = {
  feed: () => api.get('/bills/feed'), // open bills for the swipe deck
  mine: () => api.get('/bills/mine'),
  get: (id) => api.get(`/bills/${id}`),
  create: (bill) => api.post('/bills', bill),
  createProofUploadUrl: () => api.post('/bills/proof-upload-url'),
};
