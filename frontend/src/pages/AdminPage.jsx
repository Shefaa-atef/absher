import { useEffect, useState } from 'react';
import {
  ArrowCounterClockwiseIcon,
  ChartBarIcon,
  ChartPieSliceIcon,
  CheckCircleIcon,
  CheckIcon,
  ClipboardTextIcon,
  FlagIcon,
  ListChecksIcon,
  LockSimpleIcon,
  ProhibitIcon,
  ShieldWarningIcon,
  SignOutIcon,
  UsersIcon,
  XIcon,
} from '@phosphor-icons/react';
import { Link, NavLink, useParams } from 'react-router-dom';
import { useToast } from '../components/ui/Toast.jsx';
import { LanguageSwitch } from '../components/layout/Navbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { data } from '../data/index.js';
import BillImage from '../features/bills/components/BillImage.jsx';
import { BILL_CATEGORIES, getCategory } from '../features/bills/categories.js';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { BILL_STATUS, CURRENCY, REPORT_TYPE } from '../i18n/terms.js';
import { formatAmount, timeAgo } from '../utils/format.js';

const TABS = [
  { id: 'review', label: { ar: 'مراجعة الفواتير', en: 'Review queue' }, icon: ClipboardTextIcon },
  { id: 'reports', label: { ar: 'البلاغات', en: 'Reports' }, icon: FlagIcon },
  { id: 'bills', label: { ar: 'حالة الفواتير', en: 'All bills' }, icon: ListChecksIcon },
  { id: 'owners', label: { ar: 'أصحاب الفواتير', en: 'Bill owners' }, icon: UsersIcon },
  { id: 'stats', label: { ar: 'إحصائيات', en: 'Statistics' }, icon: ChartBarIcon },
];

const REPORT_ICON = { paid: CheckCircleIcon, partial: ChartPieSliceIcon, false: ShieldWarningIcon };
const STATUS_LABEL = { pending_review: BILL_STATUS.pending_review, open: BILL_STATUS.open, rejected: BILL_STATUS.hidden };

export default function AdminPage() {
  const { tab = 'review' } = useParams();
  const { user, loading, signOut } = useAuth();
  const { tx } = useI18n();
  const active = TABS.find((item) => item.id === tab) ?? TABS[0];

  if (loading) return <div className="page-loading page-loading-bare" aria-busy="true"><span className="loading-mark" /></div>;
  if (!user?.isAdmin) return <AdminGate signedIn={Boolean(user)} />;

  return (
    <div className="admin-shell">
      <aside className="admin-nav">
        <div className="admin-brand">
          <Link to="/" aria-label={tx({ ar: 'العودة للموقع', en: 'Back to the site' })}><img src="/brand/absher-teal-logo.png" alt={tx({ ar: 'أبشر', en: 'Absher' })} /></Link>
          <span>{tx({ ar: 'الإدارة', en: 'Admin' })}</span>
        </div>
        <nav aria-label={tx({ ar: 'أقسام الإدارة', en: 'Admin sections' })}>
          {TABS.map(({ id, label, icon: Icon }) => (
            <NavLink key={id} to={`/admin/${id}`} className={active.id === id ? 'is-active' : ''}>
              <Icon size={20} aria-hidden="true" /> {tx(label)}
            </NavLink>
          ))}
        </nav>
        <div className="admin-nav-foot">
          <LanguageSwitch />
          <Link to="/">{tx({ ar: 'العودة للموقع', en: 'Back to the site' })}</Link>
          <button type="button" onClick={signOut}><SignOutIcon size={18} aria-hidden="true" /> {tx({ ar: 'تسجيل الخروج', en: 'Sign out' })}</button>
        </div>
      </aside>
      <main className="admin-main" id="main">
        <h1 className="admin-title">{tx(active.label)}</h1>
        {active.id === 'reports' ? <Reports /> : active.id === 'bills' ? <BillsTable /> : active.id === 'owners' ? <Owners /> : active.id === 'stats' ? <Stats /> : <Review />}
      </main>
    </div>
  );
}

function AdminGate({ signedIn }) {
  const { tx } = useI18n();
  return (
    <div className="admin-gate">
      <div>
        <img src="/brand/absher-teal-logo.png" alt={tx({ ar: 'أبشر', en: 'Absher' })} />
        <h1><LockSimpleIcon size={24} aria-hidden="true" /> {tx({ ar: 'دخول الإدارة', en: 'Admin sign-in' })}</h1>
        <p>
          {signedIn
            ? tx({ ar: 'حسابك الحالي ليس حساب إدارة. حسابات الإدارة تُمنح داخلياً فقط.', en: 'This account isn’t an admin. Admin access is granted internally only.' })
            : tx({ ar: 'سجّل الدخول بحساب الإدارة للمتابعة. حسابات الإدارة تُمنح داخلياً، ولا يوجد تسجيل عام.', en: 'Sign in with an admin account to continue. Admin access is granted internally; there’s no public sign-up.' })}
        </p>
        {!signedIn && <Link to="/login?next=/admin" className="button-primary">{tx({ ar: 'تسجيل الدخول', en: 'Sign in' })}</Link>}
        <Link to="/" className="button-quiet">{tx({ ar: 'العودة للموقع', en: 'Back to the site' })}</Link>
      </div>
    </div>
  );
}

function useAdminList(loader, deps = []) {
  const [state, setState] = useState({ loading: true, error: false, items: null });
  const [key, setKey] = useState(0);
  useEffect(() => {
    let active = true;
    loader()
      .then((items) => active && setState({ loading: false, error: false, items }))
      .catch(() => active && setState({ loading: false, error: true, items: null }));
    return () => { active = false; };
  }, [key, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...state, reload: () => setKey((value) => value + 1) };
}

function Loading({ state, empty, children }) {
  const { tx } = useI18n();
  if (state.loading) return <div className="page-loading" aria-busy="true"><span className="loading-mark" />{tx({ ar: 'جارٍ التحميل…', en: 'Loading…' })}</div>;
  if (state.error) return <p className="form-error" role="alert">{tx({ ar: 'تعذّر التحميل.', en: 'Couldn’t load this.' })}</p>;
  if (!state.items?.length) return <p className="admin-empty">{empty}</p>;
  return children;
}

function BillRow({ bill, children }) {
  const { tx, lang } = useI18n();
  return (
    <div className="admin-bill">
      <BillImage bill={bill} className="admin-bill-thumb" />
      <div className="admin-bill-body">
        <p className="admin-bill-meta">{tx(getCategory(bill.category).label)} · {bill.biller_name} · {timeAgo(bill.created_at, lang)}</p>
        <h2 dir="auto">{bill.bio}</h2>
        <p><span className="num" dir="ltr">{formatAmount(bill.amount_cents)}</span> {tx(CURRENCY)} · <bdi dir="ltr" className="num">{bill.reference}</bdi></p>
      </div>
      {children}
    </div>
  );
}

function Review() {
  const { tx } = useI18n();
  const notify = useToast();
  const state = useAdminList(() => data.admin.review().then((result) => result.bills));
  const [openStory, setOpenStory] = useState(null);

  async function decide(bill, status) {
    await data.admin.setStatus(bill.id, status);
    notify(status === 'open' ? tx({ ar: 'نُشرت الفاتورة', en: 'Bill published' }) : tx({ ar: 'أُعيدت الفاتورة لصاحبها', en: 'Sent back to the owner' }));
    state.reload();
  }

  return (
    <Loading state={state} empty={tx({ ar: 'لا توجد فواتير بانتظار المراجعة.', en: 'Nothing waiting for review.' })}>
      <ul className="admin-list">
        {state.items?.map((bill) => (
          <li key={bill.id}>
            <BillRow bill={bill}>
              <div className="admin-actions">
                <button type="button" className="button-quiet" aria-expanded={openStory === bill.id} onClick={() => setOpenStory(openStory === bill.id ? null : bill.id)}>{tx({ ar: 'القصة', en: 'Story' })}</button>
                <button type="button" className="button-secondary button-small" onClick={() => decide(bill, 'rejected')}><XIcon size={16} weight="bold" aria-hidden="true" /> {tx({ ar: 'إعادة للتعديل', en: 'Send back' })}</button>
                <button type="button" className="button-primary button-small" onClick={() => decide(bill, 'open')}><CheckIcon size={16} weight="bold" aria-hidden="true" /> {tx({ ar: 'نشر', en: 'Publish' })}</button>
              </div>
            </BillRow>
            {openStory === bill.id && <p className="admin-story">{bill.story || tx({ ar: 'لا توجد قصة.', en: 'No story.' })}</p>}
          </li>
        ))}
      </ul>
    </Loading>
  );
}

function Reports() {
  const { tx, lang } = useI18n();
  const notify = useToast();
  const [show, setShow] = useState('open');
  const state = useAdminList(() => data.admin.reports(show).then((result) => result.reports), [show]);

  async function resolve(report, resolution, message) {
    await data.admin.resolve(report.id, resolution);
    notify(tx(message));
    state.reload();
  }

  return (
    <>
      <div className="segmented" role="group" aria-label={tx({ ar: 'عرض البلاغات', en: 'Show reports' })}>
        {[['open', { ar: 'مفتوحة', en: 'Open' }], ['all', { ar: 'كل السجل', en: 'All' }]].map(([id, label]) => (
          <button key={id} type="button" aria-pressed={show === id} className={show === id ? 'is-active' : ''} onClick={() => setShow(id)}>{tx(label)}</button>
        ))}
      </div>
      <Loading state={state} empty={tx({ ar: 'لا توجد بلاغات مفتوحة.', en: 'No open reports.' })}>
        <ul className="admin-list">
          {state.items?.filter((report) => report.bill).map((report) => {
            const Icon = REPORT_ICON[report.type];
            return (
              <li key={report.id}>
                <div className="admin-report-head">
                  <span><Icon size={20} aria-hidden="true" /> {tx(REPORT_TYPE[report.type])} <small>· {timeAgo(report.created_at, lang)}</small></span>
                  <span className="tag">
                    {report.resolved
                      ? report.resolution === 'restored' ? tx({ ar: 'استُعيدت', en: 'Restored' }) : report.resolution === 'upheld' ? tx({ ar: 'تم التأكيد', en: 'Confirmed' }) : tx({ ar: 'مغلق', en: 'Closed' })
                      : report.type === 'partial' ? tx({ ar: 'بانتظار تحديث صاحبها', en: 'Waiting for the owner' }) : tx({ ar: 'أولوية منخفضة', en: 'Low priority' })}
                  </span>
                </div>
                {report.note && <p className="admin-story">«{report.note}»</p>}
                <BillRow bill={report.bill}>
                  {!report.resolved && (
                    <div className="admin-actions">
                      {report.type !== 'partial' && (
                        <button type="button" className="button-secondary button-small" onClick={() => resolve(report, 'restored', { ar: 'استُعيدت الأولوية العادية', en: 'Normal priority restored' })}>
                          <ArrowCounterClockwiseIcon size={16} aria-hidden="true" /> {tx({ ar: 'استعادة', en: 'Restore' })}
                        </button>
                      )}
                      {report.type === 'false' && (
                        <button type="button" className="button-danger button-small" onClick={() => resolve(report, 'upheld', { ar: 'أُخفيت الفاتورة', en: 'Bill hidden' })}>
                          <ProhibitIcon size={16} aria-hidden="true" /> {tx({ ar: 'إخفاء الفاتورة', en: 'Hide the bill' })}
                        </button>
                      )}
                      {report.type === 'paid' && (
                        <button type="button" className="button-primary button-small" onClick={() => resolve(report, 'upheld', { ar: 'تم تأكيد البلاغ', en: 'Report confirmed' })}>
                          <CheckIcon size={16} weight="bold" aria-hidden="true" /> {tx({ ar: 'تأكيد', en: 'Confirm' })}
                        </button>
                      )}
                      {report.type === 'partial' && (
                        <button type="button" className="button-quiet" onClick={() => resolve(report, 'dismissed', { ar: 'أُغلق البلاغ', en: 'Report closed' })}>{tx({ ar: 'إغلاق', en: 'Close' })}</button>
                      )}
                    </div>
                  )}
                </BillRow>
              </li>
            );
          })}
        </ul>
      </Loading>
    </>
  );
}

function BillsTable() {
  const { tx } = useI18n();
  const notify = useToast();
  const state = useAdminList(() => data.admin.bills().then((result) => result.bills));

  async function change(bill, status) {
    await data.admin.setStatus(bill.id, status);
    notify(tx({ ar: 'أصبحت الفاتورة: {status}', en: 'Bill is now: {status}' }, { status: tx(STATUS_LABEL[status]) }));
    state.reload();
  }

  return (
    <Loading state={state} empty={tx({ ar: 'لا توجد فواتير.', en: 'No bills.' })}>
      <div className="table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>{tx({ ar: 'النبذة', en: 'Short line' })}</th>
              <th>{tx({ ar: 'التصنيف', en: 'Category' })}</th>
              <th>{tx({ ar: 'المبلغ', en: 'Amount' })}</th>
              <th>{tx({ ar: 'البلاغات', en: 'Reports' })}</th>
              <th>{tx({ ar: 'الأولوية', en: 'Priority' })}</th>
              <th>{tx({ ar: 'الحالة', en: 'Status' })}</th>
            </tr>
          </thead>
          <tbody>
            {state.items?.map((bill) => (
              <tr key={bill.id}>
                <td>{bill.bio}</td>
                <td>{tx(getCategory(bill.category).label)}</td>
                <td className="num" dir="ltr">{formatAmount(bill.amount_cents)}</td>
                <td className="num">{bill.reports_count}</td>
                <td>{bill.low_priority ? <span className="tag tag-warn">{tx({ ar: 'منخفضة', en: 'Low' })}</span> : <span className="tag">{tx({ ar: 'عادية', en: 'Normal' })}</span>}</td>
                <td>
                  <select className="form-control form-control-small" value={STATUS_LABEL[bill.status] ? bill.status : ''} onChange={(event) => change(bill, event.target.value)} aria-label={tx({ ar: 'حالة {bill}', en: 'Status of {bill}' }, { bill: bill.bio })}>
                    {!STATUS_LABEL[bill.status] && <option value="">{bill.status}</option>}
                    {Object.entries(STATUS_LABEL).map(([value, label]) => <option key={value} value={value}>{tx(label)}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Loading>
  );
}

function Owners() {
  const { tx, lang } = useI18n();
  const state = useAdminList(() => data.admin.owners().then((result) => result.owners));
  return (
    <Loading state={state} empty={tx({ ar: 'لا يوجد أصحاب فواتير بعد.', en: 'No bill owners yet.' })}>
      <ul className="owner-cards">
        {state.items?.map((owner) => (
          <li key={owner.id}>
            <span className="owner-avatar" aria-hidden="true">{(owner.display_name || '?').slice(0, 1)}</span>
            <div>
              <strong>{owner.display_name || tx({ ar: 'بلا اسم', en: 'No name' })}</strong>
              <span dir="ltr">{owner.email}</span>
              <small>{tx({ ar: '{count} فاتورة · انضم {when}', en: '{count} bills · joined {when}' }, { count: owner.bills_count, when: timeAgo(owner.created_at, lang) })}</small>
            </div>
          </li>
        ))}
      </ul>
    </Loading>
  );
}

function Stats() {
  const { tx } = useI18n();
  const state = useAdminList(() => data.admin.stats().then((result) => [result.stats]));
  const stats = state.items?.[0];
  const max = stats ? Math.max(1, ...Object.values(stats.by_category)) : 1;
  return (
    <Loading state={state} empty={tx({ ar: 'لا توجد بيانات.', en: 'No data.' })}>
      {stats && (
        <div className="admin-stats">
          <dl className="stat-tiles">
            {[
              [{ ar: 'فواتير منشورة', en: 'Published' }, stats.open],
              [{ ar: 'قيد المراجعة', en: 'In review' }, stats.pending],
              [{ ar: 'أولوية منخفضة', en: 'Low priority' }, stats.low_priority],
              [{ ar: 'بلاغات مفتوحة', en: 'Open reports' }, stats.open_reports],
              [{ ar: 'أصحاب الفواتير', en: 'Bill owners' }, stats.owners],
              [{ ar: 'مجموع المبالغ المنشورة', en: 'Total published' }, `${formatAmount(stats.open_amount_cents)} ${tx(CURRENCY)}`],
            ].map(([label, value]) => (
              <div key={label.en}><dt>{tx(label)}</dt><dd className="num">{value}</dd></div>
            ))}
          </dl>
          <section className="category-bars">
            <h2>{tx({ ar: 'الفواتير المنشورة حسب التصنيف', en: 'Published bills by category' })}</h2>
            <ul>
              {BILL_CATEGORIES.map((category) => {
                const count = stats.by_category[category.id] ?? 0;
                return (
                  <li key={category.id}>
                    <span>{tx(category.label)}</span>
                    <span className="bar"><span style={{ inlineSize: `${(count / max) * 100}%` }} /></span>
                    <span className="num">{count}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}
    </Loading>
  );
}
