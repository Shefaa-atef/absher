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

  const swipe = useCallback(async (billId, direction) => {
    const current = cards.find((bill) => bill.id === billId);
    if (!current) return;
    const rest = cards.filter((bill) => bill.id !== billId);
    setCards(rest);
    await swipeApi.swipe(current.id, direction);
    if (rest.length === 0) load();
  }, [cards, load]);

  const swipeCard = useCallback((billId, direction) => swipe(billId, direction), [swipe]);
  const currentId = cards[0]?.id;

  return {
    cards,
    current: cards[0] ?? null,
    remaining: cards.length,
    loading,
    error,
    pass: () => currentId && swipe(currentId, 'pass'),
    pay: () => currentId && swipe(currentId, 'pay'),
    swipeCard,
    reload: load,
  };
}
