import { formatMoney } from '../../../utils/format.js';

// One bill as shown in the swipe deck. Keep it presentational: no data fetching here.
export default function BillCard({ bill }) {
  return (
    <article className="bill-card">
      <span className="bill-card-category">{bill.category}</span>
      <h2 className="bill-card-amount">{formatMoney(bill.amount_cents, bill.currency)}</h2>
      <p className="bill-card-biller">{bill.biller_name}</p>
      {bill.story && <p className="bill-card-story">{bill.story}</p>}
      {bill.due_date && <p className="bill-card-due">Due {bill.due_date}</p>}
    </article>
  );
}
