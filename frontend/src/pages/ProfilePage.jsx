import { useEffect, useState } from 'react';
import { LogOut, Save, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';

const EMPTY_PROFILE = { display_name: '', city: '', bio: '' };

export default function ProfilePage() {
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    api.get('/profiles/me')
      .then(({ profile: result }) => {
        if (active) setProfile({
          display_name: result.display_name ?? '',
          city: result.city ?? '',
          bio: result.bio ?? '',
        });
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'تعذّر تحميل ملفك الشخصي.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const { profile: updated } = await api.patch('/profiles/me', profile);
      setProfile({
        display_name: updated.display_name ?? '',
        city: updated.city ?? '',
        bio: updated.bio ?? '',
      });
      setSaved(true);
    } catch (saveError) {
      setError(saveError.message || 'تعذّر حفظ التغييرات.');
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    setError('');
    const { error: signOutError } = await signOut();
    if (signOutError) setError(signOutError.message || 'تعذّر تسجيل الخروج.');
  }

  return (
    <section className="page profile-page">
      <span className="page-kicker">إعدادات الحساب</span>
      <h1 className="page-title">حسابي</h1>
      <div className="profile-layout">
        <aside className="profile-summary panel">
          <span className="profile-avatar"><UserRound size={25} aria-hidden="true" /></span>
          <h2>{profile.display_name || 'اسمك'}</h2>
          <p dir="ltr">{user?.email}</p>
          <span className="profile-private"><ShieldCheck size={16} aria-hidden="true" /> معلوماتك خاصة</span>
          <button type="button" className="button-secondary profile-signout" onClick={logout}>
            <LogOut size={17} aria-hidden="true" /> تسجيل الخروج
          </button>
        </aside>

        <form className="profile-form panel" onSubmit={save}>
          <div className="profile-form-heading">
            <h2>معلوماتك</h2>
            <p>لن يظهر بريدك الإلكتروني للزوار.</p>
          </div>
          {loading ? (
            <div className="page-loading" aria-busy="true"><span className="loading-mark" />جارٍ تحميل الحساب...</div>
          ) : (
            <>
              <label>
                <span className="form-label">الاسم المعروض</span>
                <input className="form-control" value={profile.display_name} onChange={(event) => setProfile({ ...profile, display_name: event.target.value })} maxLength={80} placeholder="اسمك" />
              </label>
              <label>
                <span className="form-label">المدينة <small>اختياري</small></span>
                <input className="form-control" value={profile.city} onChange={(event) => setProfile({ ...profile, city: event.target.value })} maxLength={100} placeholder="مدينتك" />
              </label>
              <label>
                <span className="form-label">نبذة <small>اختياري</small></span>
                <textarea className="form-control profile-bio" value={profile.bio} onChange={(event) => setProfile({ ...profile, bio: event.target.value })} maxLength={500} placeholder="اكتب نبذة قصيرة عنك." />
              </label>
              {error && <p className="form-error" role="alert">{error}</p>}
              {saved && <p className="form-success" role="status">تم حفظ التغييرات.</p>}
              <button type="submit" className="button-primary" disabled={saving}>
                <Save size={17} aria-hidden="true" /> {saving ? 'جارٍ الحفظ…' : 'حفظ التغييرات'}
              </button>
            </>
          )}
        </form>
      </div>
    </section>
  );
}
