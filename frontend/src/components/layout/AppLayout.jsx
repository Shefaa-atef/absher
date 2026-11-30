import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { appConfig } from '../../config/app.config.js';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import Navbar from './Navbar.jsx';

export default function AppLayout() {
  const { pathname, hash } = useLocation();
  const { tx } = useI18n();

  // New page: start at the top, or at the #section the link points to.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className={`app-shell${pathname === '/discover' ? ' is-discover' : ''}`}>
      <a className="skip-link" href="#main">{tx({ ar: 'تخطَّ إلى المحتوى', en: 'Skip to content' })}</a>
      <Navbar />
      <main className="app-main" id="main">
        <Outlet />
      </main>
      {pathname !== '/discover' && (
        <footer className="site-footer">
          <div className="site-footer-inner">
            <Link to="/" aria-label={tx({ ar: '{name}، الرئيسية', en: '{name}, home' }, { name: appConfig.name })}>
              <img src={import.meta.env.BASE_URL + 'brand/absher-teal-logo.png'} alt={appConfig.name} />
            </Link>
            <p>
              {tx({
                ar: 'منصة أردنية لاكتشاف الفواتير. السداد يتم مباشرة لدى الجهة المصدرة، ولا يستقبل أبشر أي أموال.',
                en: 'A Jordanian platform for discovering bills. Payment goes straight to the biller; Absher never receives money.',
              })}
            </p>
            <nav className="site-footer-links" aria-label={tx({ ar: 'روابط التذييل', en: 'Footer' })}>
              <Link to="/how">{tx({ ar: 'كيف يعمل', en: 'How it works' })}</Link>
              <Link to="/how#privacy">{tx({ ar: 'الخصوصية وشروط النشر', en: 'Privacy and posting rules' })}</Link>
              <Link to="/admin">{tx({ ar: 'دخول الإدارة', en: 'Admin' })}</Link>
              <span>© {new Date().getFullYear()} {tx({ ar: 'أبشر', en: 'Absher' })}</span>
            </nav>
          </div>
        </footer>
      )}
    </div>
  );
}
