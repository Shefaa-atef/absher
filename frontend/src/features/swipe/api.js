import { api } from '../../lib/api.js';

export const swipeApi = {
  // direction: 'pass' (left) | 'pay' (right)
  swipe: (billId, direction) => api.post('/swipes', { billId, direction }),
};
