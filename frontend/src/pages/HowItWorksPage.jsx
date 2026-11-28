import { useState } from 'react';
import { CaretDownIcon } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';
import { JourneySpot, PrivacyDoc } from '../components/illustrations/Illustrations.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';

const FLOWS = {
  helper: [
    { art: 'deck', title: { ar: 'اكتشف الفواتير', en: 'Find a bill' }, text: { ar: 'اسحب البطاقة يميناً إن أردت المساعدة، ويساراً للتخطي. الأزرار وأسهم لوحة المفاتيح تعمل أيضاً، و«تراجع» يعيد البطاقة السابقة.', en: 'Swipe right to help, left to skip. Buttons and arrow keys work too, and “Undo” brings the last card back.' } },
    { art: 'story', title: { ar: 'اقرأ الحكاية', en: 'Read the story' }, text: { ar: 'النبذة القصيرة على البطاقة، والقصة الكاملة خلف «اقرأ القصة». احفظ ما يهمك لتعود إليه من «المحفوظات».', en: 'The short line is on the card; the full story is behind “Read the story”. Save anything you want to come back to.' } },
    { art: 'copy', title: { ar: 'انسخ رقم الفاتورة', en: 'Copy the bill number' }, text: { ar: 'رقم الفاتورة هو كل ما تحتاجه للدفع لدى الجهة المصدرة. انسخه بلمسة من البطاقة أو من صفحة الفاتورة.', en: 'The bill number is all the biller needs. Copy it with one tap from the card or the bill page.' } },
    { art: 'pay', title: { ar: 'سدّد مباشرة خارج أبشر', en: 'Pay outside Absher' }, text: { ar: 'عبر تطبيق البنك أو المحفظة الإلكترونية أو إي فواتيركم. تحقق من اسم الجهة والمبلغ قبل الدفع.', en: 'Through your bank, a wallet app or eFAWATEERcom. Check the biller’s name and the amount before you pay.' } },
  ],
  owner: [
    { art: 'upload', title: { ar: 'صوّر الفاتورة وغطِّ بياناتك', en: 'Photograph the bill, cover your details' }, text: { ar: 'صورة واضحة، ثم تسحب مربعات سوداء فوق اسمك ورقمك الوطني وعنوانك ورقم هاتفك والرموز. تبقى الصورة الأصلية على جهازك، ولا تُرفع إلا النسخة المغطاة.', en: 'A clear photo, then you drag black blocks over your name, national ID, address, phone number and codes. The original stays on your device; only the covered copy is uploaded.' } },
    { art: 'form', title: { ar: 'أدخل تفاصيلها', en: 'Enter the details' }, text: { ar: 'التصنيف، الجهة المصدرة، رقم الفاتورة، والمبلغ بالدينار، كما تظهر على الفاتورة تماماً.', en: 'Category, biller, bill number and amount in JOD, exactly as printed on the bill.' } },
    { art: 'story', title: { ar: 'احكِ حكايتك', en: 'Tell your story' }, text: { ar: 'نبذة من بضع كلمات تظهر على البطاقة، وقصة كاملة لمن يرغب بالقراءة. شارك ما تراه مناسباً فقط.', en: 'A few words for the card, and a longer story for anyone who wants to read it. Share only what you’re comfortable with.' } },
    { art: 'deck', title: { ar: 'شاهد بطاقتك', en: 'Preview your card' }, text: { ar: 'ترى بطاقتك والصورة المغطاة تماماً كما سيراها الزوار، وتعدّل أي جزء قبل النشر.', en: 'See your card and the covered photo exactly as visitors will, and change anything before publishing.' } },
    { art: 'review', title: { ar: 'انشرها بنفسك', en: 'Publish it yourself' }, text: { ar: 'تظهر فاتورتك فور تأكيدك، دون انتظار مراجعة. علّمها مسدّدة أو أخفِها متى شئت. يستطيع الزوار الإبلاغ عنها، ويستطيع فريق أبشر إزالتها.', en: 'Your bill appears as soon as you confirm, with no waiting for review. Mark it paid or take it down any time. Visitors can report it, and the Absher team can remove it.' } },
  ],
};

const STAMPS = [
  { word: { ar: 'سُدّدت', en: 'Paid' }, title: { ar: 'دفعت الفاتورة', en: 'Bill paid' }, text: { ar: 'تنتقل الفاتورة إلى آخر قائمة الاكتشاف حتى يطّلع الفريق على البلاغ، أو يعلّمها صاحبها مسدّدة.', en: 'The bill moves to the end of the list until the team looks at the report or the owner marks it paid.' } },
  { word: { ar: 'جزئياً', en: 'Partly' }, title: { ar: 'دفعت جزءاً منها', en: 'Partly paid' }, text: { ar: 'يصل تنبيه لصاحب الفاتورة ليحدّث المبلغ المتبقي. لا نغيّر المبلغ تلقائياً.', en: 'The owner is asked to update what’s left. We never change the amount automatically.' } },
  { word: { ar: 'خطأ', en: 'Wrong' }, title: { ar: 'معلومات غير صحيحة', en: 'Wrong information' }, text: { ar: 'تنتقل الفاتورة إلى آخر القائمة ويطّلع عليها فريق الإدارة، ثم تُستعاد أو تُزال.', en: 'The bill moves to the end and the admin team looks at it, then restores or removes it.' } },
];

const FAQ = [
  { q: { ar: 'هل يأخذ أبشر عمولة أو يحتفظ بالمال؟', en: 'Does Absher take a fee or hold money?' }, a: { ar: 'لا. أبشر لا يستقبل أي مبلغ. أنت تدفع للجهة المصدرة مباشرة من تطبيقك، فيصلك الإيصال منها.', en: 'No. Absher never receives money. You pay the biller from your own app, and the receipt comes from them.' } },
  { q: { ar: 'كيف أعرف أن الفاتورة حقيقية؟', en: 'How do I know a bill is real?' }, a: { ar: 'لا نتحقق من الفواتير قبل ظهورها، فأصحابها ينشرونها بأنفسهم. لكن عند الدفع تُظهر لك قناة الدفع اسم الجهة والمبلغ المستحق على الرقم، فتطابقها قبل أن تدفع. وإن بدت لك فاتورة غير صحيحة، أبلغ عنها.', en: 'We don’t verify bills before they appear: owners publish them themselves. But when you pay, your payment channel shows the biller and the amount due on that number, so you can match them first. If a bill looks wrong, report it.' } },
  { q: { ar: 'ماذا لو دفع شخص آخر الفاتورة نفسها؟', en: 'What if someone else already paid it?' }, a: { ar: 'تظهر قناة الدفع المبلغ المتبقي فعلاً. ومن يدفع يمكنه الإبلاغ «دفعت الفاتورة»، فتنتقل إلى آخر القائمة.', en: 'Your payment channel shows what’s actually still due. Whoever pays can report “I paid this bill”, which moves it to the end of the list.' } },
  { q: { ar: 'هل يظهر اسمي أو بريدي على فاتورتي؟', en: 'Will my name or email appear on my bill?' }, a: { ar: 'لا. يظهر فقط ما تكتبه في النبذة والقصة، والصورة بعد أن تغطي بياناتك. بريدك لا يظهر لأي زائر.', en: 'No. Only your short line, your story and the photo with your details covered. Your email is never shown.' } },
  { q: { ar: 'هل أحتاج إلى حساب لأساعد؟', en: 'Do I need an account to help?' }, a: { ar: 'لا. التصفح والحفظ والإبلاغ والدفع كلها دون حساب. الحساب لأصحاب الفواتير فقط.', en: 'No. Browsing, saving, reporting and paying all work without one. Accounts are only for people posting bills.' } },
];

export default function HowItWorksPage() {
  const { user } = useAuth();
  const { tx } = useI18n();
  const [audience, setAudience] = useState('helper');
  const steps = FLOWS[audience];

  return (
    <div className="how-page">
      <header className="how-intro">
        <h1 className="page-title">{tx({ ar: 'كيف يعمل أبشر', en: 'How Absher works' })}</h1>
        <p className="page-copy">
          {tx({
            ar: 'أبشر يصل بين من يحتاج مساعدة في فاتورة، ومن يرغب في تسديدها. لا نجمع الأموال ولا نعالج المدفوعات، بل نجعل معلومات الفاتورة واضحة وسهلة الوصول.',
            en: 'Absher connects people who need help with a bill and people who want to pay one. We don’t collect or process money; we make the bill’s details clear and easy to reach.',
          })}
        </p>
        <div className="audience-switch" role="tablist" aria-label={tx({ ar: 'اختر دليلك', en: 'Choose your guide' })}>
          <button type="button" role="tab" aria-selected={audience === 'helper'} aria-controls="how-guide" onClick={() => setAudience('helper')}>
            {tx({ ar: 'أريد أن أساعد', en: 'I want to help' })}
          </button>
          <button type="button" role="tab" aria-selected={audience === 'owner'} aria-controls="how-guide" onClick={() => setAudience('owner')}>
            {tx({ ar: 'عندي فاتورة', en: 'I have a bill' })}
          </button>
        </div>
      </header>

      <section id="how-guide" className="how-receipt" role="tabpanel" aria-label={audience === 'helper' ? tx({ ar: 'دليل المساعدة', en: 'Helping guide' }) : tx({ ar: 'دليل نشر فاتورة', en: 'Posting guide' })}>
        <header className="how-receipt-head">
          <span>{audience === 'helper' ? tx({ ar: 'للزوار، بلا حساب', en: 'For visitors, no account' }) : tx({ ar: 'لأصحاب الفواتير', en: 'For bill owners' })}</span>
          <span className="num" dir="ltr">{steps.length} {tx({ ar: 'خطوات', en: 'steps' })}</span>
        </header>
        <ol className="how-lines" key={audience}>
          {steps.map((step, index) => (
            <li key={step.title.en} style={{ '--i': index }}>
              <div className="how-line-art"><JourneySpot kind={step.art} /></div>
              <span className="how-line-no num" dir="ltr">{String(index + 1).padStart(2, '0')}</span>
              <div>
                <h2>{tx(step.title)}</h2>
                <p>{tx(step.text)}</p>
              </div>
            </li>
          ))}
        </ol>
        <footer className="how-receipt-foot">
          {audience === 'helper' ? (
            <Link to="/discover" className="button-primary">{tx({ ar: 'اكتشف الفواتير', en: 'Discover bills' })}</Link>
          ) : (
            <Link to={user ? '/bills/new' : '/login?next=/bills/new'} className="button-copper">{tx({ ar: 'أضف فاتورتك', en: 'Add your bill' })}</Link>
          )}
        </footer>
      </section>

      <section id="reports" className="how-section">
        <div className="how-section-head">
          <h2>{tx({ ar: 'البلاغات ادعاءات، لا أدلة.', en: 'Reports are claims, not proof.' })}</h2>
          <p>{tx({ ar: 'لهذا لا تحذف الفاتورة ولا تغيّر مبلغها، بل ترتّب الأولوية حتى يطّلع عليها الفريق. البلاغ مجهول ولا يحتاج حساباً.', en: 'So they never delete a bill or change its amount. They only change its place in the list until the team looks at it. Reporting is anonymous.' })}</p>
        </div>
        <ul className="stamp-cards">
          {STAMPS.map((stamp) => (
            <li key={stamp.title.en}>
              <span className="stamp-word" aria-hidden="true">{tx(stamp.word)}</span>
              <h3>{tx(stamp.title)}</h3>
              <p>{tx(stamp.text)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="faq" className="how-section">
        <div className="how-section-head">
          <h2>{tx({ ar: 'أسئلة نسمعها كثيراً', en: 'Questions we hear a lot' })}</h2>
        </div>
        <div className="faq">
          {FAQ.map((item, index) => (
            <details key={item.q.en} open={index === 0}>
              <summary>
                {tx(item.q)}
                <CaretDownIcon size={20} weight="bold" aria-hidden="true" />
              </summary>
              <p>{tx(item.a)}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="privacy" className="how-privacy">
        <div className="how-privacy-copy">
          <h2>{tx({ ar: 'الخصوصية وشروط النشر', en: 'Privacy and posting rules' })}</h2>
          <p>{tx({ ar: 'معلومات الفاتورة المنشورة (الصورة المغطاة، التصنيف، المبلغ، الرقم، النبذة والقصة) تكون علنية لكل الزوار فور النشر. لا تنشر رقمك الوطني أو عنوانك التفصيلي أو رقم هاتفك، وغطّها في الصورة قبل الرفع. التغطية مسؤوليتك: لا نستطيع التأكد آلياً أن الصورة خالية من البيانات الشخصية، لذا راجعها كاملة. تبقى الصورة الأصلية على جهازك ولا نستلمها أبداً.', en: 'A published bill’s covered photo, category, amount, number, short line and story are public as soon as it’s published. Don’t post your national ID, full address or phone number, and cover them in the photo before uploading. Covering is up to you: we can’t check automatically that a photo is free of personal details, so check all of it. The original photo stays on your device and never reaches us.' })}</p>
          <p>{tx({ ar: 'المحفوظات تُخزَّن على جهازك فقط. البلاغات مجهولة، ونمنع تكرار البلاغ نفسه ونحدّ من عدد البلاغات لكل متصفح لتقليل الإساءة.', en: 'Saved bills stay on your device. Reports are anonymous; we block repeats and limit how many each browser can send.' })}</p>
          <p>{tx({ ar: 'بنشر فاتورتك تؤكد أنها حقيقية وتخصك أو تخص أسرتك، وأن المبلغ والرقم مطابقان لها.', en: 'By posting, you confirm the bill is real, belongs to you or your family, and the amount and number match it.' })}</p>
        </div>
        <div className="how-privacy-art"><PrivacyDoc /></div>
      </section>
    </div>
  );
}
