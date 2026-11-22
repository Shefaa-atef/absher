import { api } from '../../lib/api.js';

// The payment provider isn't chosen yet (docs/PROJECT.md, open questions).
// The backend hides the provider; the frontend only talks to /api/payments.
export const paymentsApi = {
  start: (billId, amountCents) => api.post('/payments', { billId, amountCents }),
  mine: () => api.get('/payments/mine'),
};
