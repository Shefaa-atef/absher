// Allowed bill status changes. The database enforces the same list in public.set_bill_status
// (supabase/migrations/20261128000400_pilot_functions.sql); the UI uses it to decide which
// buttons to show, and the demo data source to behave the same way.
//
//   draft      private: a legacy bill waiting for a covered photo
//   open       public in Discover
//   paid       resolved by the owner or the team
//   withdrawn  the owner took it down
//   rejected   the team took it down (owners can't undo this)
export const OWNER_MOVES = ['draft>open', 'open>paid', 'open>withdrawn', 'withdrawn>open', 'paid>open'];
export const ADMIN_MOVES = ['open>rejected', 'rejected>open', 'open>paid', 'paid>open', 'draft>rejected', 'withdrawn>rejected', 'paid>rejected'];

// Bills an owner can still edit.
export const EDITABLE_STATUSES = ['draft', 'open', 'withdrawn'];

export function canMove(from, to, { owner = false, admin = false } = {}) {
  const move = `${from}>${to}`;
  return (owner && OWNER_MOVES.includes(move)) || (admin && ADMIN_MOVES.includes(move));
}

// Going live needs a covered photo when the owner does it.
export const needsPhotoFor = (to, { owner }) => owner && to === 'open';
