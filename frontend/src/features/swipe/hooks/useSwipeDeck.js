import { useCallback, useEffect, useState } from 'react';
import { billsApi } from '../../bills/api.js';
import { swipeApi } from '../api.js';

// Holds the deck of open bills and moves through it one swipe at a time.
export function useSwipeDeck() {
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { bills } = await billsApi.feed();
      setCards(bills ?? []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const swipe = useCallback(async (direction) => {
    const [current, ...rest] = cards;
    if (!current) return;
    setCards(rest); // optimistic: show the next card right away
    await swipeApi.swipe(current.id, direction);
    // TODO: on 'pay', open the payment flow (features/payments)
    if (rest.length === 0) load();
  }, [cards, load]);

  return {
    current: cards[0] ?? null,
    remaining: cards.length,
    loading,
    error,
    pass: () => swipe('pass'),
    pay: () => swipe('pay'),
    reload: load,
  };
}
