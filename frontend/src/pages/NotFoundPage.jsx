import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nProvider.jsx';

export default function NotFoundPage() {
  const { tx } = useI18n();
  return (
    <section className="page not-found-page">
      <p className="not-found-code num" dir="ltr">404</p>
      <h1 className="page-title">{tx({ ar: 'هذه الصفحة غير موجودة', en: 'This page doesn’t exist' })}</h1>
      <p className="page-copy">{tx({ ar: 'ربما تغيّر الرابط أو كُتب بشكل خاطئ.', en: 'The link may have changed or been mistyped.' })}</p>
      <Link to="/" className="button-primary">{tx({ ar: 'العودة للرئيسية', en: 'Back to home' })}</Link>
    </section>
  );
}
