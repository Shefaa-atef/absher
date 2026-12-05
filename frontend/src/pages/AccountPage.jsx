// import { useEffect, useState } from 'react';
// import {
//   ArrowClockwiseIcon,
//   ArrowSquareOutIcon,
//   BellIcon,
//   ChartPieSliceIcon,
//   CheckCircleIcon,
//   FileTextIcon,
//   GearSixIcon,
//   PencilSimpleLineIcon,
//   PlusIcon,
//   ShieldWarningIcon,
//   SignOutIcon,
//   XCircleIcon,
// } from '@phosphor-icons/react';
// import { Link, NavLink, useNavigate, useParams } from 'react-router-dom';
// import { useToast } from '../components/ui/Toast.jsx';
// import { useAuth } from '../context/AuthContext.jsx';
// import { data } from '../data/index.js';
// import BillImage from '../features/bills/components/BillImage.jsx';
// import { getCategory } from '../features/bills/categories.js';
// import { useI18n } from '../i18n/I18nProvider.jsx';
// import { BILL_STATUS, CURRENCY } from '../i18n/terms.js';
// import { formatAmount, timeAgo } from '../utils/format.js';

// const TABS = [
//   { id: 'bills', to: '/me', label: { ar: 'فواتيري', en: 'My bills' }, icon: FileTextIcon },
//   { id: 'notifications', to: '/me/notifications', label: { ar: 'الإشعارات', en: 'Notifications' }, icon: BellIcon },
//   { id: 'settings', to: '/me/settings', label: { ar: 'الحساب', en: 'Account' }, icon: GearSixIcon },
// ];

// function useLoad(loader, deps = []) {
//   const [state, setState] = useState({ loading: true, error: false, value: null });
//   const [key, setKey] = useState(0);
//   useEffect(() => {
//     let active = true;
//     setState((current) => ({ ...current, loading: true, error: false }));
//     loader()
//       .then((value) => active && setState({ loading: false, error: false, value }))
//       .catch(() => active && setState({ loading: false, error: true, value: null }));
//     return () => { active = false; };
//   }, [key, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
//   return { ...state, reload: () => setKey((value) => value + 1) };
// }

// export default function AccountPage() {
//   const { tab = 'bills' } = useParams();
//   const { user } = useAuth();
//   const { tx } = useI18n();
//   const active = TABS.some((item) => item.id === tab) ? tab : 'bills';

//   return (
//     <section className="page account-page">
//       <div className="account-head">
//         <div>
//           <p className="account-greeting">{tx({ ar: 'أهلاً {name}', en: 'Hello {name}' }, { name: user?.displayName || '' })}</p>
//           <h1 className="page-title">{tx({ ar: 'لوحة فواتيرك', en: 'Your bills' })}</h1>
//         </div>
//         <Link to="/bills/new" className="button-primary"><PlusIcon size={18} weight="bold" aria-hidden="true" /> {tx({ ar: 'أضف فاتورة', en: 'Add a bill' })}</Link>
//       </div>
//       <nav className="tabs" aria-label={tx({ ar: 'أقسام الحساب', en: 'Account sections' })}>
//         {TABS.map(({ id, to, label, icon: Icon }) => (
//           <NavLink key={id} to={to} end className={active === id ? 'is-active' : ''} aria-current={active === id ? 'page' : undefined}>
//             <Icon size={20} aria-hidden="true" /> {tx(label)}
//           </NavLink>
//         ))}
//       </nav>
//       {active === 'notifications' ? <Notifications /> : active === 'settings' ? <SettingsTab /> : <MyBills />}
//     </section>
//   );
// }

// function statusOf(bill) {
//   if (bill.status === 'pending_review') return [BILL_STATUS.pending_review, 'status-pending'];
//   if (bill.status === 'rejected') return [BILL_STATUS.rejected, 'status-neutral'];
//   if (bill.status !== 'open') return [BILL_STATUS.other, 'status-neutral'];
//   if (bill.low_priority) return [BILL_STATUS.reported, 'status-warn'];
//   return [BILL_STATUS.open, 'status-open'];
// }

// function MyBills() {
//   const { tx, lang } = useI18n();
//   const { loading, error, value, reload } = useLoad(() => data.bills.mine());
//   const bills = value?.bills ?? [];

//   if (loading) return <div className="page-loading" aria-busy="true"><span className="loading-mark" />{tx({ ar: 'جارٍ تحميل فواتيرك…', en: 'Loading your bills…' })}</div>;
//   if (error) {
//     return (
//       <div className="empty-state" role="alert">
//         <h2>{tx({ ar: 'تعذّر تحميل فواتيرك', en: 'Couldn’t load your bills' })}</h2>
//         <button type="button" className="button-secondary" onClick={reload}><ArrowClockwiseIcon size={18} aria-hidden="true" /> {tx({ ar: 'حاول مجدداً', en: 'Try again' })}</button>
//       </div>
//     );
//   }
//   if (!bills.length) {
//     return (
//       <div className="empty-state">
//         <span className="empty-icon"><FileTextIcon size={26} aria-hidden="true" /></span>
//         <h2>{tx({ ar: 'لم تنشر أي فاتورة بعد', en: 'You haven’t posted a bill yet' })}</h2>
//         <p>{tx({ ar: 'ابدأ بصورة واضحة لفاتورتك، والباقي سهل.', en: 'Start with a clear photo of your bill. The rest is easy.' })}</p>
//         <Link to="/bills/new" className="button-primary">{tx({ ar: 'أضف فاتورتك', en: 'Add your bill' })}</Link>
//       </div>
//     );
//   }

//   return (
//     <ul className="owner-bills">
//       {bills.map((bill) => {
//         const [status, statusClass] = statusOf(bill);
//         const partial = bill.partial_reports ?? [];
//         return (
//           <li key={bill.id} className="owner-bill">
//             {partial.length > 0 && (
//               <div className="owner-bill-alert">
//                 <p>
//                   <ChartPieSliceIcon size={20} aria-hidden="true" />
//                   <span>
//                     {partial.length === 1
//                       ? tx({ ar: 'أبلغ زائر أنه دفع جزءاً من الفاتورة', en: 'A visitor says they paid part of this bill' })
//                       : tx({ ar: 'أبلغ {count} زوار أنهم دفعوا جزءاً من الفاتورة', en: '{count} visitors say they paid part of this bill' }, { count: partial.length })}
//                     {partial[0].note && <q dir="auto">{partial[0].note}</q>}. {tx({ ar: 'تحقق من المبلغ المتبقي وحدّثه.', en: 'Check what’s left and update it.' })}
//                   </span>
//                 </p>
//                 <Link to={`/bills/${bill.id}/edit`} className="button-copper button-small">{tx({ ar: 'حدّث المبلغ', en: 'Update amount' })}</Link>
//               </div>
//             )}
//             <div className="owner-bill-row">
//               <BillImage bill={bill} className="owner-bill-thumb" />
//               <div className="owner-bill-body">
//                 <p className="owner-bill-meta">
//                   <span className={`bill-status ${statusClass}`}>{tx(status)}</span>
//                   {tx(getCategory(bill.category).label)} · {tx({ ar: 'حُدّثت {when}', en: 'updated {when}' }, { when: timeAgo(bill.updated_at, lang) })}
//                 </p>
//                 <h2 dir="auto">{bill.bio}</h2>
//                 <p>
//                   <span className="num" dir="ltr">{formatAmount(bill.amount_cents)}</span> {tx(CURRENCY)} · {tx({ ar: 'رقم', en: 'No.' })} <bdi dir="ltr" className="num">{bill.reference}</bdi>
//                 </p>
//               </div>
//               <div className="owner-bill-actions">
//                 {bill.reports_count > 0 && <span className="owner-bill-reports">{tx({ ar: '{count} بلاغ', en: '{count} reports' }, { count: bill.reports_count })}</span>}
//                 {bill.status === 'open' && <Link to={`/bill/${bill.id}`} className="button-quiet"><ArrowSquareOutIcon size={18} aria-hidden="true" /> {tx({ ar: 'عرض', en: 'View' })}</Link>}
//                 <Link to={`/bills/${bill.id}/edit`} className="button-secondary button-small"><PencilSimpleLineIcon size={18} aria-hidden="true" /> {tx({ ar: 'تعديل', en: 'Edit' })}</Link>
//               </div>
//             </div>
//           </li>
//         );
//       })}
//     </ul>
//   );
// }

// const NOTIFICATION_TEXT = {
//   partial: {
//     icon: ChartPieSliceIcon,
//     title: { ar: 'بلاغ دفع جزئي', en: 'Partly paid' },
//     text: { ar: 'أبلغ زائر أنه دفع جزءاً من فاتورتك. حدّث المبلغ المتبقي ليبقى دقيقاً.', en: 'A visitor says they paid part of your bill. Update what’s left so it stays accurate.' },
//     cta: { ar: 'حدّث المبلغ', en: 'Update amount' },
//     edit: true,
//   },
//   false: {
//     icon: ShieldWarningIcon,
//     title: { ar: 'بلاغ حول دقة المعلومات', en: 'Accuracy report' },
//     text: { ar: 'أبلغ زائر أن معلومات فاتورتك قد تكون غير صحيحة. سيراجعها فريق أبشر، ويمكنك تعديلها الآن.', en: 'A visitor says your bill’s details may be wrong. The Absher team will review it, and you can edit it now.' },
//     cta: { ar: 'راجع الفاتورة', en: 'Review the bill' },
//     edit: true,
//   },
//   approved: {
//     icon: CheckCircleIcon,
//     title: { ar: 'نُشرت فاتورتك', en: 'Your bill is published' },
//     text: { ar: 'فاتورتك الآن ظاهرة في الاكتشاف.', en: 'Your bill now appears in Discover.' },
//     cta: { ar: 'عرض الفاتورة', en: 'View the bill' },
//     edit: false,
//   },
//   rejected: {
//     icon: XCircleIcon,
//     title: { ar: 'لم تُنشر فاتورتك بعد', en: 'Your bill needs changes' },
//     text: { ar: 'تحتاج إلى تعديل قبل النشر. تأكد من وضوح الصورة ومطابقة الرقم والمبلغ، ثم أعد إرسالها.', en: 'It needs changes before it can be published. Check the photo is clear and the number and amount match, then send it again.' },
//     cta: { ar: 'عدّل الفاتورة', en: 'Edit the bill' },
//     edit: true,
//   },
// };

// function Notifications() {
//   const { tx, lang } = useI18n();
//   const { loading, error, value } = useLoad(() => data.notifications.list());
//   const notifications = value?.notifications ?? [];
//   const [unreadAtOpen, setUnreadAtOpen] = useState(() => new Set());

//   useEffect(() => {
//     if (!notifications.length) return undefined;
//     setUnreadAtOpen(new Set(notifications.filter((item) => !item.read).map((item) => item.id)));
//     const timer = setTimeout(() => data.notifications.markRead().catch(() => {}), 800);
//     return () => clearTimeout(timer);
//   }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

//   if (loading) return <div className="page-loading" aria-busy="true"><span className="loading-mark" />{tx({ ar: 'جارٍ التحميل…', en: 'Loading…' })}</div>;
//   if (error) return <div className="empty-state" role="alert"><h2>{tx({ ar: 'تعذّر تحميل الإشعارات', en: 'Couldn’t load notifications' })}</h2></div>;
//   if (!notifications.length) {
//     return (
//       <div className="empty-state">
//         <span className="empty-icon"><BellIcon size={26} aria-hidden="true" /></span>
//         <h2>{tx({ ar: 'لا إشعارات حالياً', en: 'No notifications' })}</h2>
//         <p>{tx({ ar: 'نُعلمك هنا حين تُراجع فاتورتك أو يصل بلاغ عنها.', en: 'We’ll tell you here when your bill is reviewed or reported.' })}</p>
//       </div>
//     );
//   }

//   return (
//     <ul className="notifications">
//       {notifications.map((item) => {
//         const meta = NOTIFICATION_TEXT[item.kind];
//         const Icon = meta.icon;
//         return (
//           <li key={item.id} className={unreadAtOpen.has(item.id) ? 'is-unread' : ''}>
//             <span className="notification-icon"><Icon size={22} aria-hidden="true" /></span>
//             <div>
//               <div className="notification-head">
//                 <h2>{tx(meta.title)}</h2>
//                 <time dateTime={item.created_at}>{timeAgo(item.created_at, lang)}</time>
//               </div>
//               <p>{tx(meta.text)}</p>
//               {item.bill && (
//                 <>
//                   <p className="notification-bill">{item.bill.bio} · <span className="num" dir="ltr">{formatAmount(item.bill.amount_cents)}</span> {tx(CURRENCY)}</p>
//                   <Link to={meta.edit ? `/bills/${item.bill.id}/edit` : `/bill/${item.bill.id}`} className="text-link">{tx(meta.cta)}</Link>
//                 </>
//               )}
//             </div>
//           </li>
//         );
//       })}
//     </ul>
//   );
// }

// function SettingsTab() {
//   const { user, signOut } = useAuth();
//   const { tx } = useI18n();
//   const navigate = useNavigate();
//   const notify = useToast();
//   const { loading, value } = useLoad(() => data.profile.get());
//   const [profile, setProfile] = useState({ display_name: '', city: '', bio: '' });
//   const [saving, setSaving] = useState(false);
//   const [error, setError] = useState('');

//   useEffect(() => {
//     if (value?.profile) setProfile({ display_name: value.profile.display_name ?? '', city: value.profile.city ?? '', bio: value.profile.bio ?? '' });
//   }, [value]);

//   async function save(event) {
//     event.preventDefault();
//     setSaving(true);
//     setError('');
//     try {
//       await data.profile.update(profile);
//       notify(tx({ ar: 'حُفظت التغييرات', en: 'Changes saved' }));
//     } catch {
//       setError(tx({ ar: 'تعذّر حفظ التغييرات.', en: 'Couldn’t save your changes.' }));
//     } finally {
//       setSaving(false);
//     }
//   }

//   async function logout() {
//     try {
//       await signOut();
//       navigate('/');
//     } catch {
//       setError(tx({ ar: 'تعذّر تسجيل الخروج.', en: 'Couldn’t sign out.' }));
//     }
//   }

//   if (loading) return <div className="page-loading" aria-busy="true"><span className="loading-mark" />{tx({ ar: 'جارٍ التحميل…', en: 'Loading…' })}</div>;

//   return (
//     <form className="settings-form" onSubmit={save}>
//       <label>
//         <span className="form-label">{tx({ ar: 'الاسم', en: 'Name' })} <small>{tx({ ar: 'يظهر لك فقط', en: 'only you see it' })}</small></span>
//         <input className="form-control" value={profile.display_name} maxLength={80} onChange={(event) => setProfile({ ...profile, display_name: event.target.value })} placeholder={tx({ ar: 'مثلاً: أبو محمد', en: 'For example: Abu Mohammad' })} />
//       </label>
//       <label>
//         <span className="form-label">{tx({ ar: 'المدينة', en: 'City' })} <small>{tx({ ar: 'اختياري', en: 'optional' })}</small></span>
//         <input className="form-control" value={profile.city} maxLength={100} onChange={(event) => setProfile({ ...profile, city: event.target.value })} />
//       </label>
//       <div>
//         <span className="form-label">{tx({ ar: 'البريد الإلكتروني', en: 'Email' })}</span>
//         <p className="settings-email" dir="ltr">{user?.email}</p>
//         <small className="field-hint">{tx({ ar: 'لا يظهر لأي زائر ولا على فواتيرك.', en: 'Never shown to visitors or on your bills.' })}</small>
//       </div>
//       {error && <p className="form-error" role="alert">{error}</p>}
//       <div className="settings-actions">
//         <button type="submit" className="button-primary" disabled={saving}>{saving ? tx({ ar: 'جارٍ الحفظ…', en: 'Saving…' }) : tx({ ar: 'احفظ التغييرات', en: 'Save changes' })}</button>
//         <button type="button" className="button-secondary" onClick={logout}><SignOutIcon size={18} aria-hidden="true" /> {tx({ ar: 'تسجيل الخروج', en: 'Sign out' })}</button>
//       </div>
//       {data.reset && (
//         <button type="button" className="text-link settings-reset" onClick={() => { data.reset(); signOut(); navigate('/'); }}>
//           {tx({ ar: 'إعادة ضبط بيانات النسخة التجريبية', en: 'Reset the demo data' })}
//         </button>
//       )}
//     </form>
//   );
// }

import { useEffect, useState } from "react";
import {
  ArrowClockwiseIcon,
  ArrowSquareOutIcon,
  BellIcon,
  ChartPieSliceIcon,
  CheckCircleIcon,
  FileTextIcon,
  GearSixIcon,
  PencilSimpleLineIcon,
  PlusIcon,
  ShieldWarningIcon,
  SignOutIcon,
  TrashIcon,
  XCircleIcon,
} from "@phosphor-icons/react";
import { Link, NavLink, useNavigate, useParams } from "react-router-dom";
import { useToast } from "../components/ui/Toast.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { data } from "../data/index.js";
import BillImage from "../features/bills/components/BillImage.jsx";
import { getCategory } from "../features/bills/categories.js";
import { useI18n } from "../i18n/I18nProvider.jsx";
import { BILL_STATUS, CURRENCY } from "../i18n/terms.js";
import { formatAmount, timeAgo } from "../utils/format.js";

const TABS = [
  {
    id: "bills",
    to: "/me",
    label: { ar: "فواتيري", en: "My bills" },
    icon: FileTextIcon,
  },
  {
    id: "notifications",
    to: "/me/notifications",
    label: { ar: "الإشعارات", en: "Notifications" },
    icon: BellIcon,
  },
  {
    id: "settings",
    to: "/me/settings",
    label: { ar: "الحساب", en: "Account" },
    icon: GearSixIcon,
  },
];

function useLoad(loader, deps = []) {
  const [state, setState] = useState({
    loading: true,
    error: false,
    value: null,
  });
  const [key, setKey] = useState(0);
  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true, error: false }));
    loader()
      .then(
        (value) => active && setState({ loading: false, error: false, value }),
      )
      .catch(
        () => active && setState({ loading: false, error: true, value: null }),
      );
    return () => {
      active = false;
    };
  }, [key, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...state, reload: () => setKey((value) => value + 1) };
}

export default function AccountPage() {
  const { tab = "bills" } = useParams();
  const { user } = useAuth();
  const { tx } = useI18n();
  const active = TABS.some((item) => item.id === tab) ? tab : "bills";

  return (
    <section className="page account-page">
      <div className="account-head">
        <div>
          <p className="account-greeting">
            {tx(
              { ar: "أهلاً {name}", en: "Hello {name}" },
              { name: user?.displayName || "" },
            )}
          </p>
          <h1 className="page-title">
            {tx({ ar: "لوحة فواتيرك", en: "Your bills" })}
          </h1>
        </div>
        <Link to="/bills/new" className="button-primary">
          <PlusIcon size={18} weight="bold" aria-hidden="true" />{" "}
          {tx({ ar: "أضف فاتورة", en: "Add a bill" })}
        </Link>
      </div>
      <nav
        className="tabs"
        aria-label={tx({ ar: "أقسام الحساب", en: "Account sections" })}
      >
        {TABS.map(({ id, to, label, icon: Icon }) => (
          <NavLink
            key={id}
            to={to}
            end
            className={active === id ? "is-active" : ""}
            aria-current={active === id ? "page" : undefined}
          >
            <Icon size={20} aria-hidden="true" /> {tx(label)}
          </NavLink>
        ))}
      </nav>
      {active === "notifications" ? (
        <Notifications />
      ) : active === "settings" ? (
        <SettingsTab />
      ) : (
        <MyBills />
      )}
    </section>
  );
}

function statusOf(bill) {
  if (bill.status === "pending_review")
    return [BILL_STATUS.pending_review, "status-pending"];
  if (bill.status === "rejected")
    return [BILL_STATUS.rejected, "status-neutral"];
  if (bill.status !== "open") return [BILL_STATUS.other, "status-neutral"];
  if (bill.low_priority) return [BILL_STATUS.reported, "status-warn"];
  return [BILL_STATUS.open, "status-open"];
}

function MyBills() {
  const { tx, lang } = useI18n();
  const notify = useToast();
  const { loading, error, value, reload } = useLoad(() => data.bills.mine());
  const [deletingId, setDeletingId] = useState(null);
  const bills = value?.bills ?? [];

  async function handleRemove(bill) {
    if (!bill?.id || deletingId) return;
    const confirmed = window.confirm(
      tx({
        ar: "هل أنت متأكد من إزالة هذه الفاتورة؟",
        en: "Are you sure you want to remove this bill?",
      }),
    );
    if (!confirmed) return;

    setDeletingId(bill.id);
    try {
      await data.bills.remove(bill.id);
      notify(tx({ ar: "تمت إزالة الفاتورة", en: "Bill removed" }));
      reload();
    } catch {
      notify(
        tx({ ar: "تعذّر إزالة الفاتورة", en: "Couldn’t remove the bill" }),
      );
    } finally {
      setDeletingId(null);
    }
  }

  if (loading)
    return (
      <div className="page-loading" aria-busy="true">
        <span className="loading-mark" />
        {tx({ ar: "جارٍ تحميل فواتيرك…", en: "Loading your bills…" })}
      </div>
    );
  if (error) {
    return (
      <div className="empty-state" role="alert">
        <h2>
          {tx({ ar: "تعذّر تحميل فواتيرك", en: "Couldn’t load your bills" })}
        </h2>
        <button type="button" className="button-secondary" onClick={reload}>
          <ArrowClockwiseIcon size={18} aria-hidden="true" />{" "}
          {tx({ ar: "حاول مجدداً", en: "Try again" })}
        </button>
      </div>
    );
  }
  if (!bills.length) {
    return (
      <div className="empty-state">
        <span className="empty-icon">
          <FileTextIcon size={26} aria-hidden="true" />
        </span>
        <h2>
          {tx({
            ar: "لم تنشر أي فاتورة بعد",
            en: "You haven’t posted a bill yet",
          })}
        </h2>
        <p>
          {tx({
            ar: "ابدأ بصورة واضحة لفاتورتك، والباقي سهل.",
            en: "Start with a clear photo of your bill. The rest is easy.",
          })}
        </p>
        <Link to="/bills/new" className="button-primary">
          {tx({ ar: "أضف فاتورتك", en: "Add your bill" })}
        </Link>
      </div>
    );
  }

  return (
    <ul className="owner-bills">
      {bills.map((bill) => {
        const [status, statusClass] = statusOf(bill);
        const partial = bill.partial_reports ?? [];
        const isDeleting = deletingId === bill.id;
        return (
          <li key={bill.id} className="owner-bill">
            {partial.length > 0 && (
              <div className="owner-bill-alert">
                <p>
                  <ChartPieSliceIcon size={20} aria-hidden="true" />
                  <span>
                    {partial.length === 1
                      ? tx({
                          ar: "أبلغ زائر أنه دفع جزءاً من الفاتورة",
                          en: "A visitor says they paid part of this bill",
                        })
                      : tx(
                          {
                            ar: "أبلغ {count} زوار أنهم دفعوا جزءاً من الفاتورة",
                            en: "{count} visitors say they paid part of this bill",
                          },
                          { count: partial.length },
                        )}
                    {partial[0].note && <q dir="auto">{partial[0].note}</q>}.{" "}
                    {tx({
                      ar: "تحقق من المبلغ المتبقي وحدّثه.",
                      en: "Check what’s left and update it.",
                    })}
                  </span>
                </p>
                <Link
                  to={`/bills/${bill.id}/edit`}
                  className="button-copper button-small"
                >
                  {tx({ ar: "حدّث المبلغ", en: "Update amount" })}
                </Link>
              </div>
            )}
            <div className="owner-bill-row">
              <BillImage bill={bill} className="owner-bill-thumb" />
              <div className="owner-bill-body">
                <p className="owner-bill-meta">
                  <span className={`bill-status ${statusClass}`}>
                    {tx(status)}
                  </span>
                  {tx(getCategory(bill.category).label)} ·{" "}
                  {tx(
                    { ar: "حُدّثت {when}", en: "updated {when}" },
                    { when: timeAgo(bill.updated_at, lang) },
                  )}
                </p>
                <h2 dir="auto">{bill.bio}</h2>
                <p>
                  <span className="num" dir="ltr">
                    {formatAmount(bill.amount_cents)}
                  </span>{" "}
                  {tx(CURRENCY)} · {tx({ ar: "رقم", en: "No." })}{" "}
                  <bdi dir="ltr" className="num">
                    {bill.reference}
                  </bdi>
                </p>
              </div>
              <div className="owner-bill-actions">
                {bill.reports_count > 0 && (
                  <span className="owner-bill-reports">
                    {tx(
                      { ar: "{count} بلاغ", en: "{count} reports" },
                      { count: bill.reports_count },
                    )}
                  </span>
                )}
                {bill.status === "open" && (
                  <Link to={`/bill/${bill.id}`} className="button-quiet">
                    <ArrowSquareOutIcon size={18} aria-hidden="true" />{" "}
                    {tx({ ar: "عرض", en: "View" })}
                  </Link>
                )}
                <Link
                  to={`/bills/${bill.id}/edit`}
                  className="button-secondary button-small"
                >
                  <PencilSimpleLineIcon size={18} aria-hidden="true" />{" "}
                  {tx({ ar: "تعديل", en: "Edit" })}
                </Link>
                <button
                  type="button"
                  className="button-secondary button-small"
                  onClick={() => handleRemove(bill)}
                  disabled={isDeleting}
                >
                  <TrashIcon size={18} aria-hidden="true" />{" "}
                  {isDeleting
                    ? tx({ ar: "جارٍ الإزالة…", en: "Removing…" })
                    : tx({ ar: "إزالة", en: "Remove" })}
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

const NOTIFICATION_TEXT = {
  partial: {
    icon: ChartPieSliceIcon,
    title: { ar: "بلاغ دفع جزئي", en: "Partly paid" },
    text: {
      ar: "أبلغ زائر أنه دفع جزءاً من فاتورتك. حدّث المبلغ المتبقي ليبقى دقيقاً.",
      en: "A visitor says they paid part of your bill. Update what’s left so it stays accurate.",
    },
    cta: { ar: "حدّث المبلغ", en: "Update amount" },
    edit: true,
  },
  false: {
    icon: ShieldWarningIcon,
    title: { ar: "بلاغ حول دقة المعلومات", en: "Accuracy report" },
    text: {
      ar: "أبلغ زائر أن معلومات فاتورتك قد تكون غير صحيحة. سيراجعها فريق أبشر، ويمكنك تعديلها الآن.",
      en: "A visitor says your bill’s details may be wrong. The Absher team will review it, and you can edit it now.",
    },
    cta: { ar: "راجع الفاتورة", en: "Review the bill" },
    edit: true,
  },
  approved: {
    icon: CheckCircleIcon,
    title: { ar: "نُشرت فاتورتك", en: "Your bill is published" },
    text: {
      ar: "فاتورتك الآن ظاهرة في الاكتشاف.",
      en: "Your bill now appears in Discover.",
    },
    cta: { ar: "عرض الفاتورة", en: "View the bill" },
    edit: false,
  },
  rejected: {
    icon: XCircleIcon,
    title: { ar: "لم تُنشر فاتورتك بعد", en: "Your bill needs changes" },
    text: {
      ar: "تحتاج إلى تعديل قبل النشر. تأكد من وضوح الصورة ومطابقة الرقم والمبلغ، ثم أعد إرسالها.",
      en: "It needs changes before it can be published. Check the photo is clear and the number and amount match, then send it again.",
    },
    cta: { ar: "عدّل الفاتورة", en: "Edit the bill" },
    edit: true,
  },
};

function Notifications() {
  const { tx, lang } = useI18n();
  const { loading, error, value } = useLoad(() => data.notifications.list());
  const notifications = value?.notifications ?? [];
  const [unreadAtOpen, setUnreadAtOpen] = useState(() => new Set());

  useEffect(() => {
    if (!notifications.length) return undefined;
    setUnreadAtOpen(
      new Set(
        notifications.filter((item) => !item.read).map((item) => item.id),
      ),
    );
    const timer = setTimeout(
      () => data.notifications.markRead().catch(() => {}),
      800,
    );
    return () => clearTimeout(timer);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading)
    return (
      <div className="page-loading" aria-busy="true">
        <span className="loading-mark" />
        {tx({ ar: "جارٍ التحميل…", en: "Loading…" })}
      </div>
    );
  if (error)
    return (
      <div className="empty-state" role="alert">
        <h2>
          {tx({
            ar: "تعذّر تحميل الإشعارات",
            en: "Couldn’t load notifications",
          })}
        </h2>
      </div>
    );
  if (!notifications.length) {
    return (
      <div className="empty-state">
        <span className="empty-icon">
          <BellIcon size={26} aria-hidden="true" />
        </span>
        <h2>{tx({ ar: "لا إشعارات حالياً", en: "No notifications" })}</h2>
        <p>
          {tx({
            ar: "نُعلمك هنا حين تُراجع فاتورتك أو يصل بلاغ عنها.",
            en: "We’ll tell you here when your bill is reviewed or reported.",
          })}
        </p>
      </div>
    );
  }

  return (
    <ul className="notifications">
      {notifications.map((item) => {
        const meta = NOTIFICATION_TEXT[item.kind];
        const Icon = meta.icon;
        return (
          <li
            key={item.id}
            className={unreadAtOpen.has(item.id) ? "is-unread" : ""}
          >
            <span className="notification-icon">
              <Icon size={22} aria-hidden="true" />
            </span>
            <div>
              <div className="notification-head">
                <h2>{tx(meta.title)}</h2>
                <time dateTime={item.created_at}>
                  {timeAgo(item.created_at, lang)}
                </time>
              </div>
              <p>{tx(meta.text)}</p>
              {item.bill && (
                <>
                  <p className="notification-bill">
                    {item.bill.bio} ·{" "}
                    <span className="num" dir="ltr">
                      {formatAmount(item.bill.amount_cents)}
                    </span>{" "}
                    {tx(CURRENCY)}
                  </p>
                  <Link
                    to={
                      meta.edit
                        ? `/bills/${item.bill.id}/edit`
                        : `/bill/${item.bill.id}`
                    }
                    className="text-link"
                  >
                    {tx(meta.cta)}
                  </Link>
                </>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function SettingsTab() {
  const { user, signOut } = useAuth();
  const { tx } = useI18n();
  const navigate = useNavigate();
  const notify = useToast();
  const { loading, value } = useLoad(() => data.profile.get());
  const [profile, setProfile] = useState({
    display_name: "",
    city: "",
    bio: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (value?.profile)
      setProfile({
        display_name: value.profile.display_name ?? "",
        city: value.profile.city ?? "",
        bio: value.profile.bio ?? "",
      });
  }, [value]);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await data.profile.update(profile);
      notify(tx({ ar: "حُفظت التغييرات", en: "Changes saved" }));
    } catch {
      setError(
        tx({ ar: "تعذّر حفظ التغييرات.", en: "Couldn’t save your changes." }),
      );
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    try {
      await signOut();
      navigate("/");
    } catch {
      setError(tx({ ar: "تعذّر تسجيل الخروج.", en: "Couldn’t sign out." }));
    }
  }

  if (loading)
    return (
      <div className="page-loading" aria-busy="true">
        <span className="loading-mark" />
        {tx({ ar: "جارٍ التحميل…", en: "Loading…" })}
      </div>
    );

  return (
    <form className="settings-form" onSubmit={save}>
      <label>
        <span className="form-label">
          {tx({ ar: "الاسم", en: "Name" })}{" "}
          <small>{tx({ ar: "يظهر لك فقط", en: "only you see it" })}</small>
        </span>
        <input
          className="form-control"
          value={profile.display_name}
          maxLength={80}
          onChange={(event) =>
            setProfile({ ...profile, display_name: event.target.value })
          }
          placeholder={tx({
            ar: "مثلاً: أبو محمد",
            en: "For example: Abu Mohammad",
          })}
        />
      </label>
      <label>
        <span className="form-label">
          {tx({ ar: "المدينة", en: "City" })}{" "}
          <small>{tx({ ar: "اختياري", en: "optional" })}</small>
        </span>
        <input
          className="form-control"
          value={profile.city}
          maxLength={100}
          onChange={(event) =>
            setProfile({ ...profile, city: event.target.value })
          }
        />
      </label>
      <div>
        <span className="form-label">
          {tx({ ar: "البريد الإلكتروني", en: "Email" })}
        </span>
        <p className="settings-email" dir="ltr">
          {user?.email}
        </p>
        <small className="field-hint">
          {tx({
            ar: "لا يظهر لأي زائر ولا على فواتيرك.",
            en: "Never shown to visitors or on your bills.",
          })}
        </small>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="settings-actions">
        <button type="submit" className="button-primary" disabled={saving}>
          {saving
            ? tx({ ar: "جارٍ الحفظ…", en: "Saving…" })
            : tx({ ar: "احفظ التغييرات", en: "Save changes" })}
        </button>
        <button type="button" className="button-secondary" onClick={logout}>
          <SignOutIcon size={18} aria-hidden="true" />{" "}
          {tx({ ar: "تسجيل الخروج", en: "Sign out" })}
        </button>
      </div>
      {data.reset && (
        <button
          type="button"
          className="text-link settings-reset"
          onClick={() => {
            data.reset();
            signOut();
            navigate("/");
          }}
        >
          {tx({
            ar: "إعادة ضبط بيانات النسخة التجريبية",
            en: "Reset the demo data",
          })}
        </button>
      )}
    </form>
  );
}
