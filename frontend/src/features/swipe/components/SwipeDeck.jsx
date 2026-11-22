import BillCard from '../../bills/components/BillCard.jsx';
import { useSwipeDeck } from '../hooks/useSwipeDeck.js';

// TODO: add drag / swipe gestures (e.g. a gesture or animation library).
// Buttons stay as the accessible fallback.
export default function SwipeDeck() {
  const { current, loading, error, pass, pay, reload } = useSwipeDeck();

  if (loading) return <p>Loading bills...</p>;
  if (error) return <p>Couldn't load bills. <button onClick={reload}>Try again</button></p>;
  if (!current) return <p>No open bills right now. Check back soon.</p>;

  return (
    <div className="swipe-deck">
      <BillCard bill={current} />
      <div className="swipe-actions">
        <button type="button" onClick={pass} aria-label="Pass">Pass</button>
        <button type="button" onClick={pay} aria-label="Pay this bill">Pay</button>
      </div>
    </div>
  );
}
