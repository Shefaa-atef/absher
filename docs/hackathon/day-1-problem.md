# Day 1: The problem (Mountain Method)

> **Draft.** Anything in `[brackets]` is for you to fill in, because only you know it. Day 1's trainer asked
> everyone to put the final version in their own words, so treat this as a starting point.

## The problem in one sentence

When someone can't cover an essential bill (electricity, rent, medicine) before it's due, there's no fast,
dignified way to ask people who want to help. And people who want to give have no simple way to help one
real person and know the money went to a real bill.

**Why I care:** [one or two lines: who you pictured when you got this idea. A real story is stronger than any statistic.]

## Who it affects

- **People asking for help:** individuals and families who are short on a bill and close to the due date. [Narrow it down: students? families in your city? workers between paychecks?]
- **People who give:** people who'd rather help one person directly than donate to a big pool, and who want to see where their money went.

## 1. Goal: what changes when it's solved

| | Today | With Absher |
|---|---|---|
| Person asking | Asks relatives, posts on social media, or waits for the cut-off | Posts the bill with proof and gets help before the due date |
| Person giving | Gives to a pool and never sees who it helped | Picks one bill, pays it, and sees it marked paid |
| The money | Sent to a person, with no way to check where it went | Goes straight to the biller (to confirm, see question 3) |

**Measurable target:** [for example: in a two-week pilot, X verified bills, and Y% of them paid before their due date]

## 2. Research: what already exists

| Who | What it does | Lesson for us |
|---|---|---|
| [Ehsan](https://saudipedia.com/en/ehsan-platform) (Saudi Arabia, run by SDAIA) | The government's donation platform for the non-profit sector. Its Furijat service pays off debts for people jailed over money they owe. | People give a lot when they trust the platform. Trust is the bar to reach. |
| [HelpPay](https://www.choice.com.au/shopping/shopping-for-services/utilities/articles/helppay-investigation) (Australia) | You share a link to your bill, and helpers pay part or all of it. The money goes straight to the energy company, which partners with HelpPay. | Paying the biller directly works. But consumer groups criticise it for passing unaffordable bills on to the public instead of fixing them. |
| [Billancho](https://apps.apple.com/us/app/billancho/id1555866832) (US) | People post bills, and donors pay part, all, or into a shared pool. The company mails checks to the billers. | Partial funding and a shared pool are both proven ideas. Paying by mailed check is slow. |
| Swipe-style apps such as Pay My Billy and SugarBill | They grew out of a viral post about a "Tinder for paying bills" ([report](https://www.ibtimes.co.uk/billionaire-tinder-bill-paying-app-elon-musk-link-1829744)). | Our idea isn't new, so we have to stand out on something specific. |

**Where Absher can be different:** [pick one or two and cut the rest:]

- Built for our region: Arabic first, with local billers and local payment methods
- Strong checks so that every bill on the app is real
- Dignity: people asking can stay anonymous, and there's a thank-you when the bill is paid

**Still to check myself:**

- [ ] Do Ehsan or the utility companies already let people pay someone else's bill?
- [ ] Are the apps above still running, and what do their reviews complain about?
- [ ] Which payment provider works in our launch country?

## 3. Interview: questions only I can answer

These are the questions the AI should ask me, one at a time, until it understands the idea:

1. Which country, and which city, do we start in?
2. Who did I picture when I got this idea?
3. Does the money go to the biller or to the person asking? (Paying the biller cuts fraud a lot.)
4. Does one person pay the whole bill, or can several people chip in?
5. How do we confirm a bill is real: a manual check, the biller's system, or reading the bill image?
6. Can the person asking stay anonymous? Can the person giving?
7. Why would someone give here instead of through Ehsan or a charity?
8. Is swiping through other people's hardship respectful? How do we design it so it doesn't feel like a game?

## 4. What "done" looks like

**For this hackathon:** a working demo of the full loop:

1. Someone posts a bill and uploads proof.
2. The bill is checked and approved.
3. It shows up in the swipe deck.
4. A right swipe pays it (a test payment).
5. The bill shows as paid, and the person who asked can send a thank-you.

**Signs it's working (pilot):** [N] real bills posted, each checked within [X] hours, [Y]% paid before the due date, and zero fake bills paid.

**What could break it:**

- **Fake bills and fraud:** the whole app depends on people trusting it.
- **Money going to the person instead of the bill:** some of it may not reach the bill.
- **The law:** moving money between strangers may need a licence or a licensed payment partner.
- **Supply and demand:** many people asking and few people giving, so bills expire unpaid.
- **Tone:** if swiping feels like a game, people won't want to post their bills.
