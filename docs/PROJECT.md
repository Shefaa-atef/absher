# Project brief

## The idea

A swipe-to-pay platform for strangers' bills. Someone who can't cover a bill posts it with proof.
Other people browse a deck of bill cards, one at a time, and swipe:

- **Left**: pass, show me the next one
- **Right**: I'll pay this one

The goal is to make direct, person-to-person help fast and personal, the way dating apps made
meeting people fast.

## Roles

One account can do both.

- **Requester**: posts a bill they need help with
- **Payer**: swipes through open bills and pays some of them

## Core flows (Jordanian pilot)

1. **Post a bill**: the requester photographs the bill and covers their personal details on it in
   the browser. Only the covered copy is uploaded. They type the biller, bill number, amount (JOD,
   up to 3 decimals) and a short story, then publish. There is no approval step.
2. **Discover (swipe deck)**: visitors browse open bills without an account. Swipes and saved
   bills stay on their device.
3. **Pay**: a right swipe shows how to pay the biller directly (bank app, wallet, eFAWATEERcom).
   Absher never handles money.
4. **Report**: anyone can say a bill was paid, partly paid or is wrong. Reports are claims: they
   move a bill down the deck and notify the owner, nothing more.
5. **Resolve**: the owner marks the bill paid or takes it down; the team can remove it after a
   report.

## Bill lifecycle

```
draft (legacy, needs a covered photo) -> open
open <-> paid          (owner or team)
open <-> withdrawn     (owner)
any  ->  rejected      (team takes it down; team can restore)
```

## Decided for the pilot

- Money goes straight from the helper to the biller. No payment provider, no donor accounts.
- Photos only (JPEG / PNG). PDFs later.
- No admin approval: the owner's confirmation publishes the bill. Moderation happens after
  publication, through reports.
- Covering personal details is manual and the owner's responsibility. Optional OCR suggestions may
  come later ([CUTOVER.md](CUTOVER.md), "Later").

## Open questions

- [ ] **Verification**: how is a bill confirmed as real (the biller's API, OCR, partner checks)?
- [ ] **Data protection**: review the Jordanian Personal Data Protection Law before collecting real
      bills (see the checklist in [CUTOVER.md](CUTOVER.md)).
- [ ] **Identity / KYC**: what checks do requesters and payers need?
- [ ] **Fees**: does the platform take a cut, or ask for an optional tip?
- [ ] **Anonymity**: can payers stay anonymous? Can requesters?
- [ ] **Legal**: moving money between strangers may need a licence or a licensed partner where you launch.
- [ ] **Final name**: see [RENAMING.md](RENAMING.md).
