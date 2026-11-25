import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  BookOpen,
  Copy,
  Eye,
  EyeOff,
  Flag,
  Landmark,
  Layers,
  PenLine,
  Plus,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import BillCard from '../features/bills/components/BillCard.jsx';
import { useSwipeDeck } from '../features/swipe/hooks/useSwipeDeck.js';

const steps = [
  { icon: Layers, title: 'اكتشف الفواتير', text: 'تصفّح الفواتير واحدة تلو الأخرى. اختر ما ترغب بمعرفة المزيد عنه.' },
  { icon: BookOpen, title: 'اقرأ الحكاية', text: 'اقرأ التفاصيل التي اختار صاحب الفاتورة مشاركتها.' },
  { icon: Copy, title: 'راجع بياناتها', text: 'تأكد من الجهة والمبلغ وتاريخ الاستحقاق قبل اتخاذ قرارك.' },
  { icon: Landmark, title: 'سدّد مباشرة', text: 'استخدم قناة الدفع الرسمية لدى الجهة المصدرة. لا يمر أي مبلغ عبر أبشر.' },
];

const principles = [
  { icon: ShieldCheck, title: 'لا نستقبل أي أموال', text: 'أبشر مساحة للاكتشاف فقط. الدفع يتم مباشرة لدى الجهة المصدرة للفاتورة.' },
  { icon: Flag, title: 'الوضوح أولاً', text: 'اقرأ معلومات الفاتورة بعناية، وتواصل مع الجهة المصدرة عند الحاجة.' },
  { icon: EyeOff, title: 'كرامة وخصوصية', text: 'لا تشارك في قصتك أي معلومات شخصية لا ترغب بظهورها للآخرين.' },
];

export default function LandingPage() {
  const { user, loading } = useAuth();

  return (
    <>
      <section className="home-hero">
        <motion.div
          className="home-copy"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="page-kicker">منصة أردنية لاكتشاف الفواتير</span>
          <h1>فاتورة واحدة،<br /><span>فرق كبير.</span></h1>
          <p>وراء كل فاتورة حكاية. اكتشف فواتير حقيقية وساعد أصحابها بتسديدها مباشرة.</p>
          <div className="home-actions">
            <Link to={user ? '/discover' : '/login'} className="button-primary">
              اكتشف الفواتير <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
            </Link>
            <Link to={user ? '/bills/new' : '/login'} className="button-secondary">
              <Plus size={18} strokeWidth={1.75} aria-hidden="true" /> أضف فاتورتك
            </Link>
          </div>
          <dl className="home-facts">
            <div><dt>السداد</dt><dd>مباشرة للجهة</dd></div>
            <div><dt>الرسوم عبر أبشر</dt><dd>لا يوجد</dd></div>
            <div><dt>معلوماتك</dt><dd>بيدك</dd></div>
          </dl>
        </motion.div>

        <motion.div
          className="home-deck"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        >
          {loading ? <PreviewSkeleton /> : user ? <HomePreview /> : <GuestPreview />}
          <p className="home-deck-caption">جرّب سحب البطاقة يميناً أو يساراً</p>
        </motion.div>
      </section>

      <section className="home-steps">
        <div className="home-section-heading">
          <div>
            <span>كيف يعمل</span>
            <h2>أربع خطوات، ولا شيء بينك وبين صاحب الفاتورة.</h2>
          </div>
        </div>
        <ol>
          {steps.map(({ icon: Icon, title, text }, index) => (
            <li key={title}>
              <div className="home-step-top">
                <span className="step-icon"><Icon size={20} strokeWidth={1.6} aria-hidden="true" /></span>
                <span className="step-index" dir="ltr">0{index + 1}</span>
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="home-principles">
        {principles.map(({ icon: Icon, title, text }) => (
          <article className="panel" key={title}>
            <Icon size={24} strokeWidth={1.5} aria-hidden="true" />
            <h2>{title}</h2>
            <p>{text}</p>
          </article>
        ))}
      </section>

      <section className="home-promo">
        <div className="home-promo-copy">
          <span>لأصحاب الفواتير</span>
          <h2>عندك فاتورة صعب تسديدها؟</h2>
          <p>شارك تفاصيلها وقصتك. ستظهر فاتورتك بعد مراجعتها، ويمكن للآخرين معرفة طريقة مساعدتك مباشرة.</p>
          <Link to={user ? '/bills/new' : '/login'} className="button-secondary">
            أضف فاتورتك <ArrowLeft size={18} aria-hidden="true" />
          </Link>
        </div>
        <ol>
          {[
            { icon: Upload, text: 'أرفق صورة واضحة للفاتورة' },
            { icon: PenLine, text: 'أدخل المبلغ والجهة واكتب نبذة' },
            { icon: Eye, text: 'راجع التفاصيل قبل الإرسال' },
          ].map(({ icon: Icon, text }, index) => (
            <li key={text}>
              <span><Icon size={18} strokeWidth={1.6} aria-hidden="true" /></span>
              <span>{text}</span>
              <b dir="ltr">0{index + 1}</b>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

function HomePreview() {
  const { current, loading, error, pass, pay, reload } = useSwipeDeck();

  if (loading) return <PreviewSkeleton />;
  if (error) {
    return (
      <div className="home-preview-empty panel" role="status">
        <ShieldCheck size={26} aria-hidden="true" />
        <h2>الفواتير غير متاحة الآن</h2>
        <p>{error.message || 'تحقق من اتصالك ثم حاول مجدداً.'}</p>
        <button type="button" className="button-secondary" onClick={reload}>حاول مجدداً</button>
      </div>
    );
  }
  if (!current) {
    return (
      <div className="home-preview-empty panel">
        <ShieldCheck size={26} aria-hidden="true" />
        <h2>لا توجد فواتير جديدة الآن</h2>
        <p>عد لاحقاً لاكتشاف فواتير جديدة.</p>
      </div>
    );
  }

  return (
    <>
      <motion.div
        className="home-preview-card"
        drag="x"
        dragMomentum={false}
        onDragEnd={(_, info) => {
          if (info.offset.x > 90) pay();
          else if (info.offset.x < -90) pass();
        }}
        key={current.id}
      >
        <BillCard bill={current} />
      </motion.div>
      <div className="home-preview-actions" dir="ltr">
        <button type="button" className="swipe-action pass-action" onClick={pass}>تخطّي</button>
        <button type="button" className="swipe-action pay-action" onClick={pay}>أرغب بالمساعدة</button>
      </div>
    </>
  );
}

function GuestPreview() {
  return (
    <div className="home-preview-empty panel">
      <div className="guest-preview-art">
        <img src="/brand/absher-teal-logo.png" alt="أبشر | Absher" />
      </div>
      <span className="page-kicker">فاتورة واحدة، فرق كبير</span>
      <h2>اقرأ الحكاية وراء كل فاتورة.</h2>
      <p>سجّل الدخول لاكتشاف الفواتير المنشورة ومعلوماتها.</p>
      <Link to="/login" className="button-primary">دخول أصحاب الفواتير <ArrowLeft size={17} aria-hidden="true" /></Link>
    </div>
  );
}

function PreviewSkeleton() {
  return (
    <div className="home-preview-skeleton panel" aria-busy="true">
      <span className="loading-mark" />
      <p>جارٍ تجهيز الفواتير...</p>
    </div>
  );
}
