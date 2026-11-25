import { Link, Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar.jsx';

export default function AppLayout() {
  const { pathname } = useLocation();

  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
        <Outlet />
      </main>
      {pathname !== '/discover' && (
        <footer className="site-footer">
          <div className="site-footer-inner">
            <Link to="/" aria-label="Absher — الرئيسية">
              <img src="/brand/absher-teal-logo.png" alt="Absher" />
            </Link>
            <p>منصة لاكتشاف الفواتير. يتم السداد مباشرة لدى الجهة المصدرة، ولا يستقبل أبشر أي أموال.</p>
            <div className="site-footer-links">
              <Link to="/how">كيف يعمل</Link>
              <Link to="/how#privacy">الخصوصية وشروط النشر</Link>
              <span>© {new Date().getFullYear()} أبشر</span>
            </div>
          </div>
        </footer>
      )}

    </div>
  );
}
