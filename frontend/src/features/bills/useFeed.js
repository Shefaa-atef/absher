import { useCallback, useEffect, useMemo, useState } from 'react';
import { localizeDemoBill } from '../../data/demoBillTranslations.js';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { data, device } from '../../data/index.js';

// Bills this device hasn't swiped yet come first; the order is otherwise kept.
function unseenFirst(bills) {
  const swiped = device.swipedIds();
  return [...bills.filter((bill) => !swiped.has(bill.id)), ...bills.filter((bill) => swiped.has(bill.id))];
}

// Open bills for the deck (reported ones last). Public: works without an account.
export function useFeed() {
  const { lang } = useI18n();
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await data.bills.feed();
      setBills(unseenFirst(result.bills ?? []));
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const localizedBills = useMemo(() => bills.map((bill) => localizeDemoBill(bill, lang)), [bills, lang]);
  return { bills: localizedBills, loading, error, reload: load };
}
