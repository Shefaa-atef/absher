import { useEffect, useState } from 'react';
import { BellIcon, BookmarkSimpleIcon, PlusIcon } from '@phosphor-icons/react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { appConfig } from '../../config/app.config.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { data, useSavedBills } from '../../data/index.js';
import { useI18n } from '../../i18n/I18nProvider.jsx';

export function LanguageSwitch({ className = '' }) {
  const { lang, setLang, tx } = useI18n();
  return (
    <div className={`lang-switch ${className}`} role="group" aria-label={tx({ ar: 'اللغة', en: 'Language' })}>
      <button type="button" lang="ar" aria-pressed={lang === 'ar'} onClick={() => setLang('ar')}>عربي</button>
      <button type="button" lang="en" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
    </div>
  );
}

export default function Navbar() {
  const { user } = useAuth();
  const { tx } = useI18n();
  const saved = useSavedBills();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    setMenuOpen(false);
    if (!user) return setUnread(0);
    let active = true;
    data.notifications.unreadCount().then((count) => active && setUnread(count)).catch(() => {});
    return () => { active = false; };
  }, [user, pathname]);

  const links = [
    { to: '/', end: true, label: tx({ ar: 'الرئيسية', en: 'Home' }) },
    { to: '/discover', label: tx({ ar: 'اكتشف الفواتير', en: 'Discover bills' }) },
    { to: '/how', label: tx({ ar: 'كيف يعمل أبشر', en: 'How it works' }) },
  ];

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand" aria-label={tx({ ar: '{name}، الصفحة الرئيسية', en: '{name}, home' }, { name: appConfig.name })}>
          <img src={import.meta.env.BASE_URL + 'brand/absher-teal-logo.png'} alt={appConfig.name} />
        </Link>

        <nav className="navbar-links" aria-label={tx({ ar: 'التنقل الرئيسي', en: 'Main' })}>
          {links.map((link) => <NavLink key={link.to} to={link.to} end={link.end}>{link.label}</NavLink>)}
        </nav>

        <div className="navbar-tools">
          <LanguageSwitch className="nav-desktop" />
          <Link to="/saved" className="nav-icon" aria-label={tx({ ar: 'المحفوظات ({count})', en: 'Saved ({count})' }, { count: saved.length })} title={tx({ ar: 'المحفوظات', en: 'Saved' })}>
            <BookmarkSimpleIcon size={22} aria-hidden="true" />
            {saved.length > 0 && <span className="nav-badge" aria-hidden="true">{saved.length}</span>}
          </Link>
          {user ? (
            <>
              <Link to="/me/notifications" className="nav-icon" aria-label={unread ? tx({ ar: 'الإشعارات، {count} جديدة', en: 'Notifications, {count} new' }, { count: unread }) : tx({ ar: 'الإشعارات', en: 'Notifications' })}>
                <BellIcon size={22} aria-hidden="true" />
                {unread > 0 && <span className="nav-dot" aria-hidden="true" />}
              </Link>
              <Link to="/me" className="nav-account nav-desktop">
                <span aria-hidden="true">{(user.displayName || user.email || '?').slice(0, 1).toUpperCase()}</span>
                {tx({ ar: 'فواتيري', en: 'My bills' })}
              </Link>
            </>
          ) : (
            <Link to="/login" className="nav-signin nav-desktop">{tx({ ar: 'دخول', en: 'Sign in' })}</Link>
          )}
          <Link to={user ? '/bills/new' : '/login?next=/bills/new'} className="button-primary nav-cta">
            <PlusIcon size={18} weight="bold" aria-hidden="true" />
            {tx({ ar: 'أضف فاتورتك', en: 'Add your bill' })}
          </Link>
          <button
            type="button"
            className="menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? tx({ ar: 'إغلاق القائمة', en: 'Close menu' }) : tx({ ar: 'فتح القائمة', en: 'Open menu' })}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="mobile-menu" className="mobile-menu" aria-label={tx({ ar: 'القائمة', en: 'Menu' })}>
          {links.map((link) => <NavLink key={link.to} to={link.to} end={link.end}>{link.label}</NavLink>)}
          <NavLink to="/saved">{tx({ ar: 'المحفوظات', en: 'Saved' })} {saved.length > 0 && <small>{saved.length}</small>}</NavLink>
          {user ? <NavLink to="/me">{tx({ ar: 'فواتيري', en: 'My bills' })}</NavLink> : <NavLink to="/login">{tx({ ar: 'دخول أصحاب الفواتير', en: 'Bill owner sign in' })}</NavLink>}
          <LanguageSwitch />
        </nav>
      )}
    </header>
  );
}
