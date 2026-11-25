import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { appConfig } from '../../config/app.config.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function Navbar() {
  const { user, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signOutError, setSignOutError] = useState('');
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand" aria-label={`${appConfig.name} — الصفحة الرئيسية`} onClick={closeMenu}>
          <img src="/brand/absher-teal-logo.png" alt={appConfig.name} />
        </Link>

        <button
          type="button"
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
        </button>

        <nav className={`navbar-links${menuOpen ? ' is-open' : ''}`} aria-label="التنقل الرئيسي">
          <NavLink to="/" end onClick={closeMenu}>الرئيسية</NavLink>
          <NavLink to="/discover" onClick={closeMenu}>اكتشف الفواتير</NavLink>
          <NavLink to="/how" onClick={closeMenu}>كيف يعمل أبشر</NavLink>
          {user ? (
            <>
              <NavLink to="/bills/mine" onClick={closeMenu}>فواتيري</NavLink>
              <NavLink to="/profile" onClick={closeMenu}>حسابي</NavLink>
              <button
                type="button"
                className="nav-signout"
                onClick={async () => {
                  setSignOutError('');
                  const { error } = await signOut();
                  if (error) {
                    setSignOutError(error.message || 'تعذّر تسجيل الخروج.');
                    return;
                  }
                  closeMenu();
                }}
              >
                تسجيل الخروج
              </button>
            </>
          ) : (
            <NavLink to="/login" onClick={closeMenu}>دخول</NavLink>
          )}
          <Link to="/bills/new" className="nav-cta" onClick={closeMenu}>أضف فاتورتك</Link>
          {signOutError && <p className="nav-error" role="alert">{signOutError}</p>}
        </nav>
      </div>
    </header>
  );
}
