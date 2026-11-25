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

## Core flows

1. **Post a bill**: requester fills in biller, category, amount, due date and a short story, then uploads proof (a photo or PDF of the bill).
2. **Review**: the bill waits in `pending_review` until it's verified, then becomes `open`. *(Manual or automatic: to decide.)*
3. **Discover (swipe deck)**: the payer gets open bills they haven't swiped yet. Each swipe is recorded.
4. **Pay**: a right swipe starts a payment. When it succeeds, the bill moves to `funded`, then to `paid` once the payment reaches the biller.
5. **Close the loop**: the requester sees who helped (unless anonymous) and can send a thank-you.

## Bill lifecycle

```
draft -> pending_review -> open -> funded -> paid
                       \-> rejected
                 open  -> expired   (due date passed, nobody paid)
```

## Open questions

These decide parts of the schema and the payments module, so settle them early.

- [ ] **Where does the money go?** Paying the biller directly cuts fraud a lot. Sending money to the requester is simpler but riskier.
- [ ] **Full or partial funding?** Does one payer cover the whole bill, or can several chip in? (The schema allows several payments per bill.)
- [ ] **Payment provider?** Which provider, and is it available in the launch country?
- [ ] **Verification**: how is a bill confirmed as real (manual review, the biller's API, OCR)?
- [ ] **Photo privacy check**: a future AI feature may detect personal information in uploaded photos before publication. This is not implemented; decide what is detected, how users can correct it, and how to avoid storing unnecessary image data.
- [ ] **Identity / KYC**: what checks do requesters and payers need?
- [ ] **Fees**: does the platform take a cut, or ask for an optional tip?
- [ ] **Anonymity**: can payers stay anonymous? Can requesters?
- [ ] **Legal**: moving money between strangers may need a licence or a licensed partner where you launch.
- [ ] **Final name**: see [RENAMING.md](RENAMING.md).
