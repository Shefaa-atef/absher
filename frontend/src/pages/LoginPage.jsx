import { useEffect, useState } from 'react';
import { EnvelopeSimpleIcon, ShieldCheckIcon } from '@phosphor-icons/react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { data, DEMO_ADMIN_EMAIL, DEMO_OWNER_EMAIL } from '../data/index.js';
import BillCard from '../features/bills/components/BillCard.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';

// Enable email links once Supabase Auth has a verified SMTP sender and delivery has been tested.
const EMAIL_LINKS_ENABLED = import.meta.env.VITE_EMAIL_LINKS_ENABLED === 'true';
const REVIEWER_EMAIL = import.meta.env.VITE_REVIEWER_EMAIL;
const REVIEWER_PASSWORD = import.meta.env.VITE_REVIEWER_PASSWORD;

const safePath = (value, fallback) => (value?.startsWith('/') && !value.startsWith('//') ? value : fallback);

const SAMPLE = {
  category: 'water',
  bio: { ar: 'أم تعيل أسرتها', en: 'Mother supporting her family' },
  biller_name: { ar: 'مياهنا', en: 'Miyahuna' },
  amount_fils: 18350,
  currency: 'JOD',
  reference: '0412 7783 19',
  due_date: '2026-12-13',
};

// Accounts are for bill owners (and admins). Helping never needs one.
export default function LoginPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { tx, txError } = useI18n();
  const next = safePath(params.get('next'), '/me');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const demo = data.mode === 'local';

  useEffect(() => {
    if (user) navigate(next, { replace: true });
  }, [user, next, navigate]);

  async function signIn(address, enteredPassword = '') {
    if (!/^\S+@\S+\.\S+$/.test(address.trim())) {
      setError(tx({ ar: 'اكتب بريداً إلكترونياً صحيحاً، مثل name@example.com', en: 'Enter a valid email, like name@example.com' }));
      return;
    }
    if (!demo && !EMAIL_LINKS_ENABLED && !enteredPassword) {
      setError(tx({ ar: 'أدخل كلمة المرور.', en: 'Enter your password.' }));
      return;
    }
    setError('');
    setPending(true);
    try {
      if (!demo && enteredPassword) {
        await data.auth.signInWithPassword(address, enteredPassword);
        return;
      }
      const { mode } = await data.auth.signIn(address, next);
      if (mode === 'link') setSent(true);
    } catch (authError) {
      setError(txError(authError, enteredPassword ? { ar: 'تعذّر تسجيل الدخول. تحقّق من بريدك وكلمة المرور.', en: 'Couldn’t sign in. Check your email and password.' } : { ar: 'تعذّر إرسال رابط الدخول. حاول مرة أخرى.', en: 'Couldn’t send the sign-in link. Try again.' }));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="auth">
      <div className="auth-panel">
        <h1 className="page-title">{tx({ ar: 'دخول أصحاب الفواتير', en: 'Sign in to post a bill' })}</h1>
        <p className="page-copy">
          {tx({ ar: 'الحساب لمن يريد نشر فاتورته ومتابعتها. من يرغب بالمساعدة لا يحتاج إلى حساب.', en: 'Accounts are for people posting and tracking a bill. You don’t need one to help.' })}
        </p>

        {sent ? (
          <div className="auth-sent" role="status">
            <EnvelopeSimpleIcon size={36} aria-hidden="true" />
            <h2>{tx({ ar: 'افتح بريدك', en: 'Check your inbox' })}</h2>
            <p>
              {tx({ ar: 'أرسلنا رابط الدخول إلى', en: 'We sent a sign-in link to' })} <strong dir="ltr">{email}</strong>.{' '}
              {tx({ ar: 'افتحه على هذا الجهاز للمتابعة.', en: 'Open it on this device to continue.' })}
            </p>
            <button type="button" className="button-secondary" onClick={() => setSent(false)}>{tx({ ar: 'استخدم بريداً آخر', en: 'Use another email' })}</button>
          </div>
        ) : (
          <form className="auth-form" onSubmit={(event) => { event.preventDefault(); signIn(email, password); }} noValidate>
            {!demo && REVIEWER_EMAIL && REVIEWER_PASSWORD && (
              <div className="demo-accounts">
                <p>{tx({ ar: 'استخدم حساب المراجعة المشترك لتجربة النشر بفواتير وهمية فقط.', en: 'Use the shared reviewer account to try posting with fictional bills only.' })}</p>
                <p dir="ltr"><code>{REVIEWER_EMAIL}</code></p>
                <p dir="ltr"><code>{REVIEWER_PASSWORD}</code></p>
                <button type="button" disabled={pending} onClick={() => signIn(REVIEWER_EMAIL, REVIEWER_PASSWORD)}>
                  <strong>{tx({ ar: 'ادخل بحساب المراجعة', en: 'Use reviewer account' })}</strong>
                </button>
              </div>
            )}
            {!demo && !EMAIL_LINKS_ENABLED && (
              <p className="auth-privacy">{tx({ ar: 'روابط الدخول بالبريد الإلكتروني بانتظار إعداد SMTP.', en: 'Email sign-in is pending SMTP setup.' })}</p>
            )}
            <label>
              <span className="form-label">{tx({ ar: 'البريد الإلكتروني', en: 'Email' })}</span>
              <input
                className="form-control form-control-large"
                type="email"
                name="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                autoComplete="email"
                dir="ltr"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'email-error' : undefined}
                required
              />
            </label>
            {!demo && (
              <label>
                <span className="form-label">{tx(EMAIL_LINKS_ENABLED ? { ar: 'كلمة المرور (اختياري)', en: 'Password (optional)' } : { ar: 'كلمة المرور', en: 'Password' })}</span>
                <input className="form-control form-control-large" type="password" autoComplete="current-password" required={!EMAIL_LINKS_ENABLED} value={password} onChange={(event) => setPassword(event.target.value)} />
              </label>
            )}
            {error && <p className="form-error" id="email-error" role="alert">{error}</p>}
            <button type="submit" className="button-primary button-large auth-submit" disabled={pending}>
              {pending ? tx({ ar: 'لحظة…', en: 'One moment…' }) : (demo || password || !EMAIL_LINKS_ENABLED) ? tx({ ar: 'ادخل', en: 'Sign in' }) : tx({ ar: 'أرسل رابط الدخول', en: 'Email me a sign-in link' })}
            </button>

            {demo ? (
              <div className="demo-accounts">
                <p>{tx({ ar: 'نسخة تجريبية: الدخول مباشر دون رسالة بريد. جرّب حساباً جاهزاً:', en: 'Demo: sign-in is instant, no email. Try a ready-made account:' })}</p>
                <div>
                  <button type="button" onClick={() => signIn(DEMO_OWNER_EMAIL)}>
                    <strong>{tx({ ar: 'صاحب فواتير', en: 'Bill owner' })}</strong>
                    <small dir="ltr">{DEMO_OWNER_EMAIL}</small>
                  </button>
                  <button type="button" onClick={() => signIn(DEMO_ADMIN_EMAIL)}>
                    <strong>{tx({ ar: 'فريق الإدارة', en: 'Admin team' })}</strong>
                    <small dir="ltr">{DEMO_ADMIN_EMAIL}</small>
                  </button>
                </div>
              </div>
            ) : EMAIL_LINKS_ENABLED && (
              <ol className="auth-steps">
                <li>{tx({ ar: 'اكتب بريدك', en: 'Enter your email' })}</li>
                <li>{tx({ ar: 'افتح الرابط في الرسالة', en: 'Open the link we send' })}</li>
                <li>{tx({ ar: 'تعود إلى هنا مسجّلاً', en: 'You’re back here, signed in' })}</li>
              </ol>
            )}

            <p className="auth-privacy">
              <ShieldCheckIcon size={18} aria-hidden="true" />
              {tx({ ar: 'بريدك لا يظهر على أي فاتورة منشورة، ولا نرسل لك إلا ما يخص فواتيرك.', en: 'Your email never appears on a bill, and we only write to you about your bills.' })}
            </p>
          </form>
        )}
      </div>

      <aside className="auth-showcase" aria-hidden="true">
        <div className="auth-showcase-card">
          <BillCard bill={{ ...SAMPLE, bio: tx(SAMPLE.bio), biller_name: tx(SAMPLE.biller_name) }} />
          <span className="stamp-mark">{tx({ ar: 'أبشر', en: 'Absher' })}</span>
        </div>
        <p>{tx({ ar: 'هكذا تظهر فاتورتك للزوار: نبذة قصيرة، المبلغ، ورقم يدفعون به مباشرة.', en: 'This is how visitors see your bill: a short line, the amount, and a number they pay with directly.' })}</p>
        <Link to="/how" tabIndex={-1}>{tx({ ar: 'كيف يعمل النشر', en: 'How posting works' })}</Link>
      </aside>
    </section>
  );
}
