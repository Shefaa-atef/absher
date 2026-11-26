import { ChartPieSliceIcon, CheckCircleIcon, PlusIcon, ShieldWarningIcon } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';
import { JourneySpot, MoneyFlow, OwnerPhone, PrivacyDoc, ReportsQueue } from '../components/illustrations/Illustrations.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useFeed } from '../features/bills/useFeed.js';
import ShowcaseDeck from '../features/swipe/components/ShowcaseDeck.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';

const journey = [
  {
    kind: 'deck',
    title: { ar: 'اسحب لتختار', en: 'Swipe to choose' },
    text: {
      ar: 'تظهر الفواتير واحدة تلو الأخرى. اسحب البطاقة يميناً إن أردت المساعدة، ويساراً لتتخطاها. الأزرار وأسهم لوحة المفاتيح تعمل أيضاً، وتستطيع الرجوع خطوة إن غيّرت رأيك.',
      en: 'Bills appear one at a time. Swipe right to help, left to skip. Buttons and arrow keys work too, and you can step back if you change your mind.',
    },
  },
  {
    kind: 'story',
    title: { ar: 'اقرأ الحكاية', en: 'Read the story' },
    text: {
      ar: 'على البطاقة نبذة قصيرة، وخلف «اقرأ القصة» حكاية كتبها صاحب الفاتورة بكلماته. لا أسماء كاملة ولا عناوين، فقط ما اختار أن يشاركه.',
      en: 'Each card has a short line, and behind “Read the story” the owner tells it in their own words. No full names or addresses, only what they chose to share.',
    },
  },
  {
    kind: 'copy',
    title: { ar: 'انسخ رقم الفاتورة', en: 'Copy the bill number' },
    text: {
      ar: 'رقم الفاتورة هو كل ما تحتاجه للدفع. يظهر بخط واضح على كل بطاقة، وتنسخه بلمسة واحدة دون أن تكتبه بيدك.',
      en: 'The bill number is all you need to pay. It’s printed clearly on every card and copies with one tap.',
    },
  },
  {
    kind: 'pay',
    title: { ar: 'سدّد من تطبيقك', en: 'Pay from your app' },
    text: {
      ar: 'افتح تطبيق البنك أو المحفظة أو إي فواتيركم، اختر الجهة المصدرة والصق الرقم. تأكد من الاسم والمبلغ، ثم ادفع.',
      en: 'Open your bank, wallet or eFAWATEERcom, pick the biller and paste the number. Check the name and amount, then pay.',
    },
  },
];

const reportKinds = [
  {
    icon: CheckCircleIcon,
    title: { ar: 'دفعت الفاتورة كاملة', en: 'I paid it in full' },
    text: { ar: 'تنتقل إلى آخر القائمة حتى يتأكد فريق أبشر، كي لا يدفعها شخص آخر مرة ثانية.', en: 'It moves to the end of the list until the Absher team checks, so nobody pays it twice.' },
  },
  {
    icon: ChartPieSliceIcon,
    title: { ar: 'دفعت جزءاً منها', en: 'I paid part of it' },
    text: { ar: 'يصل تنبيه لصاحبها ليحدّث المبلغ المتبقي بنفسه، ولا نغيّر المبلغ تلقائياً.', en: 'The owner gets a note to update what’s left. We never change the amount ourselves.' },
  },
  {
    icon: ShieldWarningIcon,
    title: { ar: 'معلوماتها غير صحيحة', en: 'The details are wrong' },
    text: { ar: 'تنتقل إلى آخر القائمة ويراجعها الفريق، ثم تُعاد كما كانت أو تُخفى.', en: 'It moves to the end and the team reviews it, then restores or hides it.' },
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const { tx } = useI18n();
  const { bills, loading, error, reload } = useFeed();
  const addBillPath = user ? '/bills/new' : '/login?next=/bills/new';

  return (
    <>
      <section className="home-hero">
        <div className="home-copy">
          <h1>
            <span className="reveal-line"><span>{tx({ ar: 'فاتورة واحدة،', en: 'One bill,' })}</span></span>
            <span className="reveal-line"><span>{tx({ ar: 'فرق كبير.', en: 'a big difference.' })}</span></span>
          </h1>
          <p className="home-lede">
            {tx({
              ar: 'وراء كل فاتورة حكاية. تصفّح فواتير حقيقية نشرها أصحابها، واختر واحدة تسدّدها بنفسك مباشرة لدى الجهة المصدرة.',
              en: 'Every bill has a story. Browse real bills posted by the people who owe them, and pay one yourself, straight to the biller.',
            })}
          </p>
          <div className="home-actions">
            <Link to="/discover" className="button-primary button-large">{tx({ ar: 'اكتشف الفواتير', en: 'Discover bills' })}</Link>
            <Link to={addBillPath} className="button-secondary button-large">
              <PlusIcon size={20} weight="bold" aria-hidden="true" /> {tx({ ar: 'أضف فاتورتك', en: 'Add your bill' })}
            </Link>
          </div>
        </div>

        <div className="home-deck">
          {loading ? (
            <div className="deck-state" aria-busy="true"><span className="loading-mark" /></div>
          ) : error ? (
            <div className="deck-state" role="alert">
              <h2>{tx({ ar: 'الفواتير غير متاحة الآن', en: 'Bills aren’t available right now' })}</h2>
              <button type="button" className="button-secondary" onClick={reload}>{tx({ ar: 'حاول مجدداً', en: 'Try again' })}</button>
            </div>
          ) : bills.length ? (
            <ShowcaseDeck bills={bills} />
          ) : (
            <div className="deck-state"><h2>{tx({ ar: 'لا توجد فواتير منشورة بعد', en: 'No bills posted yet' })}</h2></div>
          )}
        </div>
      </section>

      <section className="home-journey" aria-labelledby="journey-title">
        <div className="section-inner">
          <header className="section-head">
            <h2 id="journey-title" className="section-title">{tx({ ar: 'من البطاقة إلى الجهة المصدرة، في أربع خطوات.', en: 'From card to biller, in four steps.' })}</h2>
            <p>{tx({ ar: 'لا تحتاج إلى حساب لتساعد. كل ما تفعله يحدث على هذه الصفحة، وفي تطبيق البنك الذي تستخدمه أصلاً.', en: 'You don’t need an account to help. Everything happens on this page and in the bank app you already use.' })}</p>
          </header>
          <ol className="journey">
            {journey.map((step, index) => (
              <li key={step.kind}>
                <div className="journey-art"><JourneySpot kind={step.kind} /></div>
                <span className="journey-no num" dir="ltr">{index + 1}</span>
                <h3>{tx(step.title)}</h3>
                <p>{tx(step.text)}</p>
              </li>
            ))}
          </ol>
          <Link to="/discover" className="button-primary">{tx({ ar: 'ابدأ التصفح', en: 'Start browsing' })}</Link>
        </div>
      </section>

      <section className="home-money" aria-labelledby="money-title">
        <div className="section-inner split">
          <div className="split-copy">
            <h2 id="money-title" className="section-title">{tx({ ar: 'المال لا يمرّ بنا. أبداً.', en: 'The money never touches us.' })}</h2>
            <p className="section-lede">
              {tx({
                ar: 'أبشر مساحة لاكتشاف الفواتير فقط: لا محفظة ولا تبرعات ولا وسيط. تدفع للجهة المصدرة من القناة التي تثق بها، فيُسجَّل المبلغ على الفاتورة نفسها.',
                en: 'Absher is only a place to find bills: no wallet, no donations, no middleman. You pay the biller through a channel you trust, and the payment lands on the bill itself.',
              })}
            </p>
            <dl className="fact-list">
              <div>
                <dt>{tx({ ar: 'لا رسوم', en: 'No fees' })}</dt>
                <dd>{tx({ ar: 'لا نأخذ أي نسبة، لأننا لا نلمس المبلغ أصلاً.', en: 'We take no cut, because we never touch the money.' })}</dd>
              </div>
              <div>
                <dt>{tx({ ar: 'إيصال باسمك', en: 'Your receipt' })}</dt>
                <dd>{tx({ ar: 'إيصال الدفع يصلك من البنك أو الجهة مباشرة، كأي فاتورة تدفعها لنفسك.', en: 'The receipt comes from your bank or the biller, like any bill you pay for yourself.' })}</dd>
              </div>
              <div>
                <dt>{tx({ ar: 'قرارك بالكامل', en: 'Your call' })}</dt>
                <dd>{tx({ ar: 'تختار الفاتورة ووقت الدفع، ويمكنك سداد جزء منها فقط.', en: 'You pick the bill and when to pay, and you can pay just part of it.' })}</dd>
              </div>
            </dl>
          </div>
          <MoneyFlow />
        </div>
      </section>

      <section className="home-reports" aria-labelledby="reports-title">
        <div className="section-inner split">
          <div className="split-art"><ReportsQueue /></div>
          <div className="split-copy">
            <h2 id="reports-title" className="section-title">{tx({ ar: 'سدّدت فاتورة؟ أخبرنا لتبقى القائمة صادقة.', en: 'Paid a bill? Tell us, so the list stays honest.' })}</h2>
            <p className="section-lede">
              {tx({
                ar: 'البلاغ لا يحذف الفاتورة ولا يغيّر مبلغها. هو إشارة للزائر التالي، ولفريق أبشر الذي يراجعها. كل بطاقة فيها زر إبلاغ، ولا يحتاج حساباً.',
                en: 'A report never deletes a bill or changes its amount. It’s a signal for the next visitor and for the Absher team who review it. Every card has a report button, no account needed.',
              })}
            </p>
            <ul className="icon-list">
              {reportKinds.map(({ icon: Icon, title, text }) => (
                <li key={title.en}>
                  <span className="icon-list-mark"><Icon size={24} aria-hidden="true" /></span>
                  <span><strong>{tx(title)}</strong>{tx(text)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="home-privacy" aria-labelledby="privacy-title">
        <div className="section-inner split">
          <div className="split-copy">
            <h2 id="privacy-title" className="section-title">{tx({ ar: 'الكرامة جزء من التصميم.', en: 'Dignity is part of the design.' })}</h2>
            <p className="section-lede">
              {tx({
                ar: 'لا نطلب اسماً كاملاً ولا رقماً وطنياً. قبل النشر يغطي صاحب الفاتورة بياناته الشخصية، ويراجع فريقنا كل صورة قبل أن تظهر لأحد.',
                en: 'We never ask for a full name or national ID. Owners cover their personal details before posting, and our team checks every photo before anyone sees it.',
              })}
            </p>
            <div className="keep-hide">
              <div>
                <h3>{tx({ ar: 'يبقى ظاهراً', en: 'Stays visible' })}</h3>
                <ul>
                  <li>{tx({ ar: 'الجهة المصدرة', en: 'The biller' })}</li>
                  <li>{tx({ ar: 'رقم الفاتورة', en: 'Bill number' })}</li>
                  <li>{tx({ ar: 'المبلغ المستحق', en: 'Amount due' })}</li>
                </ul>
              </div>
              <div>
                <h3>{tx({ ar: 'يُغطّى قبل الرفع', en: 'Covered before upload' })}</h3>
                <ul>
                  <li>{tx({ ar: 'الاسم الكامل', en: 'Full name' })}</li>
                  <li>{tx({ ar: 'الرقم الوطني', en: 'National ID' })}</li>
                  <li>{tx({ ar: 'العنوان ورقم الهاتف', en: 'Address and phone' })}</li>
                </ul>
              </div>
            </div>
          </div>
          <div className="split-art"><PrivacyDoc /></div>
        </div>
      </section>

      <section className="home-owner" aria-labelledby="owner-title">
        <div className="section-inner split">
          <div className="split-art"><OwnerPhone /></div>
          <div className="split-copy">
            <h2 id="owner-title" className="section-title">{tx({ ar: 'عندك فاتورة صعب تسديدها؟', en: 'Struggling with a bill?' })}</h2>
            <p className="section-lede">
              {tx({
                ar: 'انشرها في خمس دقائق. ترى بطاقتك وهي تتشكّل أمامك أثناء الكتابة، ثم ترسلها للمراجعة، ونُعلمك حين تُنشر أو إن احتاجت تعديلاً.',
                en: 'Post it in five minutes. You see your card take shape as you type, send it for review, and we let you know when it’s live or needs a change.',
              })}
            </p>
            <ol className="owner-steps">
              <li>{tx({ ar: 'صوّر الفاتورة وغطِّ بياناتك الشخصية', en: 'Photograph the bill and cover your personal details' })}</li>
              <li>{tx({ ar: 'أدخل الجهة ورقم الفاتورة والمبلغ', en: 'Enter the biller, bill number and amount' })}</li>
              <li>{tx({ ar: 'اكتب نبذة قصيرة، وحكايتك إن أردت', en: 'Write a short line, and your story if you like' })}</li>
              <li>{tx({ ar: 'راجع بطاقتك وأرسلها للمراجعة', en: 'Check your card and send it for review' })}</li>
            </ol>
            <Link to={addBillPath} className="button-copper button-large">{tx({ ar: 'أضف فاتورتك', en: 'Add your bill' })}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
