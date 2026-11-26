import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../i18n/I18nProvider.jsx';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const { tx } = useI18n();
  const location = useLocation();

  if (loading) {
    return (
      <div className="page-loading page-loading-bare" aria-busy="true">
        <span className="loading-mark" />
        {tx({ ar: 'جارٍ التحقق من حسابك…', en: 'Checking your account…' })}
      </div>
    );
  }
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  return <Outlet />;
}
