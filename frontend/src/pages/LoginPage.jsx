import { useState } from 'react';
import { ArrowLeft, Mail, ShieldCheck } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';

export default function LoginPage() {
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const from = location.state?.from?.pathname;
  const next = from?.startsWith('/') && !from.startsWith('//') ? from : '/discover';

  async function submit(event) {
    event.preventDefault();
    setError('');
    setPending(true);
    try {
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: new URL(next, window.location.origin).toString() },
      });
      if (authError) throw authError;
      setSent(true);
    } catch (authError) {
      setError(authError.message || 'تعذّر إرسال رابط الدخول. حاول مرة أخرى.');
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="auth-layout">
      <div className="auth-form">
        <span className="page-kicker">دخول آمن إلى حسابك</span>
        <h1 className="page-title">أهلاً بك في أبشر</h1>
        <p className="page-copy">أدخل بريدك الإلكتروني وسنرسل لك رابطاً آمناً لتسجيل الدخول.</p>

        {sent ? (
          <div className="auth-success" role="status">
            <span className="auth-icon"><Mail size={21} aria-hidden="true" /></span>
            <h2>تحقق من بريدك</h2>
            <p>أرسلنا رابط الدخول إلى <strong dir="ltr">{email}</strong>. افتحه على هذا الجهاز للمتابعة.</p>
            <button type="button" className="button-secondary" onClick={() => setSent(false)}>استخدم بريداً آخر</button>
          </div>
        ) : (
          <form className="auth-fields" onSubmit={submit}>
            <label>
              <span className="form-label">البريد الإلكتروني</span>
              <input
                className="form-control"
                type="email"
                name="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                autoComplete="email"
                dir="ltr"
                required
              />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button type="submit" className="button-primary auth-submit" disabled={pending}>
              {pending ? 'جارٍ إرسال الرابط…' : 'أرسل رابط الدخول'}
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
            <p className="auth-privacy">
              <ShieldCheck size={17} aria-hidden="true" />
              لا نعرض بريدك على أي فاتورة منشورة.
            </p>
          </form>
        )}
      </div>
      <aside className="auth-aside">
        <img src="/brand/absher-teal-logo.png" alt="أبشر | Absher" />
        <h2>حساب واحد لإدارة فواتيرك.</h2>
        <p>تصفّح الفواتير متى شئت، أو شارك فاتورة تحتاج إلى مساعدة.</p>
        <Link to="/how">تعرّف على طريقة العمل <ArrowLeft size={16} aria-hidden="true" /></Link>
      </aside>
    </section>
  );
}
