import { useEffect, useRef, useState } from 'react';
import { CameraIcon, CheckIcon, ClockIcon, CloudArrowUpIcon, CropIcon, FileTextIcon, GlobeIcon, ShieldCheckIcon, XIcon } from '@phosphor-icons/react';
import { Link, useParams } from 'react-router-dom';
import { LanguageSwitch } from '../components/layout/Navbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { data } from '../data/index.js';
import BillCard from '../features/bills/components/BillCard.jsx';
import CropModal from '../features/bills/components/CropModal.jsx';
import { BILL_CATEGORIES, getCategory } from '../features/bills/categories.js';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { CURRENCY } from '../i18n/terms.js';
import { formatAmount } from '../utils/format.js';

const STEPS = [
  { ar: 'الفاتورة', en: 'Bill' },
  { ar: 'التفاصيل', en: 'Details' },
  { ar: 'الحكاية', en: 'Story' },
  { ar: 'المعاينة', en: 'Preview' },
  { ar: 'النشر', en: 'Publish' },
];
const BIO_EXAMPLES = [
  { ar: 'أب لأربعة أطفال', en: 'Father of four' },
  { ar: 'أم تعيل أسرتها', en: 'Mother supporting her family' },
  { ar: 'طالب جامعي متعثر', en: 'Struggling university student' },
  { ar: 'عاطل عن العمل', en: 'Out of work' },
  { ar: 'متقاعد بلا دخل ثابت', en: 'Retired, no steady income' },
];
const COMPANY_SUGGESTIONS = {
  electricity: ['شركة الكهرباء الأردنية', 'شركة توزيع الكهرباء', 'شركة كهرباء محافظة إربد'],
  water: ['مياهنا', 'شركة مياه اليرموك', 'شركة مياه العقبة'],
  gas: ['موزع الغاز'],
  internet: ['أورنج', 'زين', 'أمنية'],
  phone: ['زين', 'أورنج', 'أمنية'],
  education: ['الجامعة الأردنية', 'جامعة اليرموك', 'جامعة البلقاء التطبيقية'],
  medical: ['مستشفى البشير', 'مستشفى الجامعة الأردنية'],
  rent: ['مالك العقار'],
  other: [],
};

const EMPTY_FORM = { category: 'electricity', billerName: '', reference: '', amount: '', dueDate: '', confirmed: false, bio: '', story: '', agreed: false };

export default function PostBillPage() {
  const { id: editId } = useParams();
  const { user } = useAuth();
  const { tx, txError } = useI18n();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(EMPTY_FORM);
  const [proof, setProof] = useState(null);
  const [proofPreview, setProofPreview] = useState(null);
  const [existing, setExisting] = useState(null);
  const [loadState, setLoadState] = useState(editId ? 'loading' : 'ready');
  const [cropSource, setCropSource] = useState(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState(null);

  // Editing: prefill from the owner's bill.
  useEffect(() => {
    if (!editId) return;
    let active = true;
    data.bills.get(editId)
      .then(({ bill }) => {
        if (!active) return;
        if (bill.requester_id !== user?.id) return setLoadState('missing');
        setExisting(bill);
        setForm({
          category: bill.category,
          billerName: bill.biller_name,
          reference: bill.reference ?? '',
          amount: (bill.amount_cents / 100).toFixed(2),
          dueDate: bill.due_date ?? '',
          confirmed: true,
          bio: bill.bio ?? '',
          story: bill.story ?? '',
          agreed: true,
        });
        setLoadState('ready');
      })
      .catch(() => active && setLoadState('missing'));
    return () => { active = false; };
  }, [editId, user?.id]);

  useEffect(() => {
    if (!proof?.type?.startsWith('image/')) {
      setProofPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(proof);
    setProofPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [proof]);

  const hasProof = Boolean(proof || existing);
  const previewBill = {
    category: form.category,
    biller_name: form.billerName || tx({ ar: 'الجهة المصدرة', en: 'Biller' }),
    reference: form.reference,
    amount_cents: Math.round((Number(form.amount) || 0) * 100),
    currency: 'JOD',
    due_date: form.dueDate,
    bio: form.bio,
    story: form.story,
    image_url: proofPreview ?? (proof ? null : existing?.image_url ?? null),
    image_kind: proof ? (proof.type === 'application/pdf' ? 'pdf' : 'image') : existing?.image_kind ?? null,
  };

  function chooseProof(file) {
    setError('');
    if (!file) return setProof(null);
    if (file.type !== 'application/pdf' && !file.type.startsWith('image/')) return setError(tx({ ar: 'نقبل الصور أو ملفات PDF فقط.', en: 'Only photos or PDF files.' }));
    if (file.size > 10 * 1024 * 1024) return setError(tx({ ar: 'حجم الملف يجب ألا يتجاوز 10 ميغابايت.', en: 'The file must be 10 MB or smaller.' }));
    setProof(file);
    if (file.type.startsWith('image/')) setCropSource(URL.createObjectURL(file));
  }

  function closeCrop() {
    if (cropSource) URL.revokeObjectURL(cropSource);
    setCropSource(null);
  }

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value, ...(['billerName', 'reference', 'amount'].includes(name) ? { confirmed: false } : {}) }));
    setError('');
  }

  const update = (event) => {
    const { name, value, checked, type } = event.target;
    updateField(name, type === 'checkbox' ? checked : value);
  };

  function validateStep(current) {
    if (current === 0 && !hasProof) return tx({ ar: 'أرفق صورة الفاتورة أو ملف PDF للمتابعة.', en: 'Attach a photo or PDF of the bill to continue.' });
    if (current === 1) {
      if (form.billerName.trim().length < 2) return tx({ ar: 'اكتب اسم الجهة المصدرة للفاتورة.', en: 'Enter the biller’s name.' });
      const reference = form.reference.trim();
      if (reference.length < 4 || reference.length > 30 || (reference.match(/\d/g) ?? []).length < 3) {
        return tx({ ar: 'تحقق من رقم الفاتورة: يجب أن يحتوي على 3 أرقام على الأقل.', en: 'Check the bill number: it needs at least 3 digits.' });
      }
      const amount = Number(form.amount);
      if (!/^\d+(\.\d{1,2})?$/.test(form.amount) || !Number.isFinite(amount) || amount <= 0 || amount > 5000) {
        return tx({ ar: 'أدخل مبلغاً صحيحاً حتى منزلتين عشريتين، وبحد أقصى 5,000 د.أ.', en: 'Enter an amount with up to two decimals, at most 5,000 JOD.' });
      }
      if (!form.confirmed) return tx({ ar: 'أكّد أن التفاصيل مطابقة للفاتورة.', en: 'Confirm the details match the bill.' });
    }
    if (current === 2) {
      if (form.bio.trim().length < 3) return tx({ ar: 'اكتب نبذة قصيرة تعرّف بوضعك.', en: 'Write a short line about your situation.' });
      if (form.bio.length > 40) return tx({ ar: 'اختصر النبذة إلى 40 حرفاً كحد أقصى.', en: 'Keep the short line to 40 characters.' });
      if (form.story.trim() && form.story.trim().length < 40) return tx({ ar: 'اكتب قصتك في جملتين على الأقل، أو اتركها فارغة.', en: 'Write at least two sentences, or leave the story empty.' });
    }
    return '';
  }

  function nextStep() {
    const message = validateStep(step);
    if (message) return setError(message);
    setError('');
    setStep((current) => Math.min(current + 1, 4));
  }

  async function publish() {
    if (!form.agreed) return setError(tx({ ar: 'يجب الموافقة على شروط النشر والخصوصية.', en: 'Please accept the posting and privacy rules.' }));
    setError('');
    setPending(true);
    const input = {
      billerName: form.billerName.trim(),
      reference: form.reference.trim(),
      bio: form.bio.trim(),
      category: form.category,
      amountCents: Math.round(Number(form.amount) * 100),
      currency: 'JOD',
      dueDate: form.dueDate || undefined,
      story: form.story.trim(),
    };
    try {
      const { bill } = editId ? await data.bills.update(editId, input, proof ?? undefined) : await data.bills.create(input, proof);
      setResult(bill);
    } catch (submitError) {
      setError(txError(submitError, { ar: 'تعذّر إرسال الفاتورة. حاول مرة أخرى.', en: 'Couldn’t send the bill. Try again.' }));
    } finally {
      setPending(false);
    }
  }

  if (loadState === 'loading') return <div className="page-loading page-loading-bare" aria-busy="true"><span className="loading-mark" /></div>;
  if (loadState === 'missing') {
    return (
      <div className="create-success">
        <main className="create-success-body">
          <h1 className="page-title">{tx({ ar: 'لم نجد هذه الفاتورة', en: 'We couldn’t find this bill' })}</h1>
          <p className="page-copy">{tx({ ar: 'يمكنك تعديل فواتيرك أنت فقط.', en: 'You can only edit your own bills.' })}</p>
          <Link to="/me" className="button-primary">{tx({ ar: 'العودة إلى فواتيري', en: 'Back to my bills' })}</Link>
        </main>
      </div>
    );
  }
  if (result) return <Success bill={result} edited={Boolean(editId)} />;

  const headings = [
    editId ? { ar: 'صورة الفاتورة', en: 'The bill photo' } : { ar: 'خلّينا نبدأ بفاتورتك', en: 'Let’s start with your bill' },
    { ar: 'تفاصيل الفاتورة', en: 'Bill details' },
    { ar: 'احكيلنا حكايتك', en: 'Tell us your story' },
    { ar: 'هيك رح تظهر فاتورتك', en: 'This is how your bill will look' },
    editId ? { ar: 'جاهزة للحفظ؟', en: 'Ready to save?' } : { ar: 'جاهزة للنشر؟', en: 'Ready to publish?' },
  ];
  const intros = [
    editId ? { ar: 'أبقِ الصورة الحالية، أو استبدلها بصورة أحدث.', en: 'Keep the current photo or replace it with a newer one.' } : { ar: 'ارفع صورة واضحة للفاتورة التي تحتاج مساعدة في تسديدها.', en: 'Upload a clear photo of the bill you need help with.' },
    { ar: 'انقل اسم الجهة ورقم الفاتورة والمبلغ كما تظهر على فاتورتك تماماً. سيستخدم الزائر هذه المعلومات للدفع مباشرة.', en: 'Copy the biller, bill number and amount exactly as printed. Visitors use them to pay directly.' },
    { ar: 'نبذة قصيرة تظهر على البطاقة، وقصة كاملة لمن يرغب بالقراءة.', en: 'A short line for the card, and a longer story for anyone who wants to read it.' },
    { ar: 'هذه بطاقتك كما يراها الزوار. راجع تفاصيلها قبل المتابعة.', en: 'This is your card as visitors see it. Check it before continuing.' },
    editId ? { ar: 'راجع الملخص، ثم احفظ التعديلات.', en: 'Check the summary, then save your changes.' } : { ar: 'راجع الملخص للمرة الأخيرة ووافق على شروط النشر.', en: 'Check the summary one last time and accept the posting rules.' },
  ];

  return (
    <div className="create-experience">
      <header className="create-topbar">
        <div className="create-topbar-inner">
          <Link to="/" aria-label={tx({ ar: 'أبشر، الرئيسية', en: 'Absher, home' })}><img src="/brand/absher-teal-logo.png" alt={tx({ ar: 'أبشر', en: 'Absher' })} /></Link>
          <nav className="create-progress" aria-label={tx({ ar: 'خطوات الفاتورة', en: 'Steps' })}>
            {STEPS.map((label, index) => (
              <span className="create-progress-item" key={label.en}>
                <button
                  type="button"
                  className={index === step ? 'is-current' : index < step ? 'is-complete' : ''}
                  aria-current={index === step ? 'step' : undefined}
                  onClick={() => index < step && (setError(''), setStep(index))}
                  disabled={index >= step}
                >
                  <span>{index < step ? <CheckIcon size={14} weight="bold" aria-hidden="true" /> : index + 1}</span>
                  {tx(label)}
                </button>
                {index < STEPS.length - 1 && <span className={`create-progress-divider${index < step ? ' is-complete' : ''}`} aria-hidden="true" />}
              </span>
            ))}
          </nav>
          <div className="create-topbar-tools">
            <LanguageSwitch />
            <Link to={editId ? '/me' : '/'} className="create-exit"><XIcon size={18} weight="bold" aria-hidden="true" /><span>{editId ? tx({ ar: 'إلغاء', en: 'Cancel' }) : tx({ ar: 'إغلاق', en: 'Close' })}</span></Link>
          </div>
        </div>
        <div className="create-progress-mobile" aria-hidden="true"><span style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
      </header>

      <div className={`create-workspace${step >= 3 ? ' is-fullwidth' : ''}`}>
        <main className="create-content" id="main">
          <div className="create-step-heading">
            <span className="step-eyebrow">{tx({ ar: 'الخطوة {n} من {total}', en: 'Step {n} of {total}' }, { n: step + 1, total: STEPS.length })}</span>
            <h1>{tx(headings[step])}</h1>
            <p>{tx(intros[step])}</p>
          </div>

          {step === 0 && <ProofStep proof={proof} preview={proofPreview} existing={existing} onChoose={chooseProof} onCrop={() => proof && setCropSource(URL.createObjectURL(proof))} />}
          {step === 1 && <DetailsStep form={form} onChange={update} onFieldChange={updateField} />}
          {step === 2 && <StoryStep form={form} onChange={update} onFieldChange={updateField} />}
          {step === 3 && <PreviewStep bill={previewBill} onEdit={setStep} />}
          {step === 4 && <PublishStep bill={previewBill} proofName={proof?.name ?? tx({ ar: 'الصورة الحالية', en: 'Current photo' })} form={form} onChange={update} error={error} onEdit={setStep} />}

          {error && <p className="form-error form-error-box" role="alert">{error}</p>}
          <div className="create-step-actions">
            {step > 0 && <button type="button" className="button-secondary" onClick={() => (setError(''), setStep((current) => current - 1))}>{tx({ ar: 'السابق', en: 'Back' })}</button>}
            {step < 4 ? (
              <button type="button" className="button-primary" onClick={nextStep}>{tx({ ar: 'متابعة', en: 'Continue' })}</button>
            ) : (
              <button type="button" className="button-copper" onClick={publish} disabled={pending}>
                {pending ? tx({ ar: 'جارٍ الإرسال…', en: 'Sending…' }) : editId ? tx({ ar: 'احفظ التعديلات', en: 'Save changes' }) : tx({ ar: 'أرسل للمراجعة', en: 'Send for review' })}
              </button>
            )}
          </div>
        </main>

        {step < 3 && (
          <aside className="create-preview-rail" aria-label={tx({ ar: 'معاينة البطاقة', en: 'Card preview' })}>
            <div className="create-preview-wrap">
              <div className="create-preview-label"><span>{tx({ ar: 'معاينة مباشرة', en: 'Live preview' })}</span><small><i aria-hidden="true" /> {tx({ ar: 'تتحدّث أثناء الكتابة', en: 'updates as you type' })}</small></div>
              <BillCard bill={previewBill} />
            </div>
          </aside>
        )}
      </div>

      <CropModal
        src={cropSource}
        onClose={closeCrop}
        onApply={(blob) => {
          setProof(new File([blob], 'bill.jpg', { type: 'image/jpeg' }));
          closeCrop();
        }}
      />
    </div>
  );
}

function ProofStep({ proof, preview, existing, onChoose, onCrop }) {
  const { tx } = useI18n();
  const fileInput = useRef(null);
  const cameraInput = useRef(null);
  const [dragging, setDragging] = useState(false);
  const pick = (event) => {
    onChoose(event.target.files?.[0] ?? null);
    event.target.value = '';
  };
  const shown = proof
    ? { name: proof.name, preview, pdf: proof.type === 'application/pdf' }
    : existing ? { name: tx({ ar: 'الصورة الحالية', en: 'Current photo' }), preview: existing.image_url, pdf: existing.image_kind === 'pdf' } : null;

  return (
    <div className="proof-step">
      <input ref={fileInput} className="sr-only" type="file" accept="image/*,application/pdf" onChange={pick} tabIndex={-1} />
      <input ref={cameraInput} className="sr-only" type="file" accept="image/*" capture="environment" onChange={pick} tabIndex={-1} />
      {shown ? (
        <div className="proof-selected">
          {shown.preview && !shown.pdf ? <img src={shown.preview} alt={tx({ ar: 'معاينة صورة الفاتورة', en: 'Bill photo preview' })} /> : <span className="proof-file-icon"><FileTextIcon size={32} aria-hidden="true" /></span>}
          <div className="proof-selected-details">
            <span className="proof-ready"><CheckIcon size={14} weight="bold" aria-hidden="true" /> {proof ? tx({ ar: 'جاهز للرفع', en: 'Ready to upload' }) : tx({ ar: 'مرفقة مسبقاً', en: 'Already attached' })}</span>
            <strong>{shown.name}</strong>
            <small>{tx({ ar: 'تأكد أن المبلغ ورقم الفاتورة واضحان، وأن بياناتك الشخصية مغطاة.', en: 'Make sure the amount and bill number are clear, and your personal details are covered.' })}</small>
            <div className="proof-selected-actions">
              {proof && !shown.pdf && <button type="button" className="button-secondary button-small" onClick={onCrop}><CropIcon size={18} aria-hidden="true" /> {tx({ ar: 'قصّ الصورة', en: 'Crop' })}</button>}
              <button type="button" className="button-secondary button-small" onClick={() => fileInput.current?.click()}><CloudArrowUpIcon size={18} aria-hidden="true" /> {tx({ ar: 'استبدال', en: 'Replace' })}</button>
              {proof && <button type="button" className="proof-remove" onClick={() => onChoose(null)}>{tx({ ar: 'إزالة', en: 'Remove' })}</button>}
            </div>
          </div>
        </div>
      ) : (
        <div
          className={`proof-dropzone${dragging ? ' is-dragging' : ''}`}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => { event.preventDefault(); setDragging(false); onChoose(event.dataTransfer.files?.[0]); }}
        >
          <span className="proof-upload-icon"><CloudArrowUpIcon size={40} aria-hidden="true" /></span>
          <strong>{dragging ? tx({ ar: 'أفلت الملف هنا', en: 'Drop the file here' }) : tx({ ar: 'اسحب صورة الفاتورة إلى هنا', en: 'Drag the bill photo here' })}</strong>
          <span>{tx({ ar: 'صور أو PDF · حتى 10 ميغابايت', en: 'Photo or PDF · up to 10 MB' })}</span>
          <div className="proof-selected-actions">
            <button type="button" className="button-primary" onClick={() => fileInput.current?.click()}><CloudArrowUpIcon size={20} aria-hidden="true" /> {tx({ ar: 'اختر ملفاً', en: 'Choose a file' })}</button>
            <button type="button" className="button-secondary" onClick={() => cameraInput.current?.click()}><CameraIcon size={20} aria-hidden="true" /> {tx({ ar: 'صوّر الفاتورة', en: 'Take a photo' })}</button>
          </div>
        </div>
      )}
      <div className="proof-safety-note">
        <h2><ShieldCheckIcon size={20} aria-hidden="true" /> {tx({ ar: 'قبل الرفع، غطِّ هذه المعلومات', en: 'Before uploading, cover these' })}</h2>
        <ul>
          {[
            { ar: 'الرقم الوطني', en: 'National ID' },
            { ar: 'العنوان التفصيلي للسكن', en: 'Home address' },
            { ar: 'رقم الهاتف', en: 'Phone number' },
            { ar: 'الاسم الكامل (يكفي الاسم الأول)', en: 'Full name (first name is enough)' },
          ].map((item) => <li key={item.en}>{tx(item)}</li>)}
        </ul>
        <p>{tx({ ar: 'أبقِ رقم الفاتورة والمبلغ واسم الجهة المصدرة ظاهرة.', en: 'Keep the bill number, amount and biller visible.' })}</p>
      </div>
    </div>
  );
}

function DetailsStep({ form, onChange, onFieldChange }) {
  const { tx } = useI18n();
  return (
    <div className="create-fields">
      <div className="create-category-field" role="group" aria-labelledby="category-label">
        <span className="form-label" id="category-label">{tx({ ar: 'نوع الفاتورة', en: 'Bill type' })}</span>
        <div className="create-category-grid">
          {BILL_CATEGORIES.map(({ id, label, icon: Icon }) => (
            <button type="button" key={id} className={`create-category-option${form.category === id ? ' is-selected' : ''}`} aria-pressed={form.category === id} onClick={() => onFieldChange('category', id)}>
              <Icon size={22} aria-hidden="true" />{tx(label)}
            </button>
          ))}
        </div>
      </div>
      <label>
        <span className="form-label">{tx({ ar: 'الجهة المصدرة', en: 'Biller' })}</span>
        <input className="form-control" name="billerName" value={form.billerName} onChange={onChange} placeholder={tx({ ar: 'مثلاً: شركة الكهرباء الأردنية', en: 'For example: Jordan Electric Power Co.' })} list={`biller-suggestions-${form.category}`} required />
        <datalist id={`biller-suggestions-${form.category}`}>
          {(COMPANY_SUGGESTIONS[form.category] ?? []).map((company) => <option value={company} key={company} />)}
        </datalist>
      </label>
      <label className="create-reference-field">
        <span className="form-label">{tx({ ar: 'رقم الفاتورة / رقم الدفع', en: 'Bill or payment number' })}</span>
        <input className="form-control num" name="reference" value={form.reference} onChange={onChange} placeholder="123456789" dir="ltr" autoComplete="off" maxLength={30} required />
        <small>{tx({ ar: 'انسخه حرفياً من الفاتورة. لا نستخرجه من الصورة تلقائياً.', en: 'Copy it exactly from the bill. We don’t read it from the photo.' })}</small>
      </label>
      <label>
        <span className="form-label">{tx({ ar: 'المبلغ المستحق', en: 'Amount due' })}</span>
        <div className="amount-input">
          <input className="form-control num" name="amount" type="number" min="0.01" step="0.01" value={form.amount} onChange={onChange} placeholder="42.80" inputMode="decimal" required />
          <span>{tx(CURRENCY)}</span>
        </div>
      </label>
      <label>
        <span className="form-label">{tx({ ar: 'آخر موعد للسداد', en: 'Due date' })} <small>{tx({ ar: 'اختياري', en: 'optional' })}</small></span>
        <input className="form-control" name="dueDate" type="date" value={form.dueDate} onChange={onChange} />
      </label>
      <label className="create-confirm-details">
        <input type="checkbox" name="confirmed" checked={form.confirmed} onChange={onChange} />
        <span>
          {tx({ ar: 'راجعت رقم الفاتورة', en: 'I checked that bill number' })} <bdi dir="ltr">{form.reference || '—'}</bdi>{' '}
          {tx({ ar: 'والمبلغ', en: 'and amount' })} <bdi dir="ltr">{form.amount || '—'}</bdi> {tx(CURRENCY)}{' '}
          {tx({ ar: 'وهما مطابقان للفاتورة.', en: 'match the bill.' })}
        </span>
      </label>
    </div>
  );
}

function StoryStep({ form, onChange, onFieldChange }) {
  const { tx } = useI18n();
  return (
    <div className="create-story-fields">
      <label>
        <span className="form-label">{tx({ ar: 'نبذة قصيرة', en: 'Short line' })}</span>
        <input className="form-control" name="bio" value={form.bio} onChange={onChange} maxLength={40} placeholder={tx({ ar: 'مثلاً: أب لأربعة أطفال', en: 'For example: Father of four' })} />
        <span className="field-count">{tx({ ar: '{n} / 40 حرفاً', en: '{n} / 40 characters' }, { n: form.bio.length })}</span>
      </label>
      <div className="bio-examples" role="group" aria-label={tx({ ar: 'أمثلة على النبذة', en: 'Examples' })}>
        {BIO_EXAMPLES.map((example) => {
          const text = tx(example);
          return <button type="button" key={example.en} aria-pressed={form.bio === text} className={form.bio === text ? 'is-selected' : ''} onClick={() => onFieldChange('bio', text)}>{text}</button>;
        })}
      </div>
      <label>
        <span className="form-label">{tx({ ar: 'احكِ قصتك', en: 'Your story' })} <small>{tx({ ar: 'اختياري', en: 'optional' })}</small></span>
        <textarea className="form-control create-story" name="story" value={form.story} onChange={onChange} maxLength={1000} placeholder={tx({ ar: 'احكِ لنا عن ظروفك وسبب حاجتك للمساعدة.', en: 'Tell us about your situation and why you need help.' })} />
        <span className="field-count">{form.story.length} / 1000</span>
      </label>
      <span className="create-privacy-hint"><ShieldCheckIcon size={18} aria-hidden="true" /> {tx({ ar: 'شارك ما تراه مناسباً فقط، ولا تذكر تفاصيل شخصية لا ترغب بمشاركتها.', en: 'Share only what you’re comfortable with. Leave out personal details you’d rather keep private.' })}</span>
    </div>
  );
}

function PreviewStep({ bill, onEdit }) {
  const { tx } = useI18n();
  return (
    <div className="bill-review">
      <BillCard bill={bill} />
      <div className="bill-review-edit">
        <button type="button" onClick={() => onEdit(0)}>{tx({ ar: 'تعديل الصورة', en: 'Edit photo' })}</button>
        <button type="button" onClick={() => onEdit(1)}>{tx({ ar: 'تعديل التفاصيل', en: 'Edit details' })}</button>
        <button type="button" onClick={() => onEdit(2)}>{tx({ ar: 'تعديل القصة', en: 'Edit story' })}</button>
      </div>
    </div>
  );
}

function PublishStep({ bill, proofName, form, onChange, error, onEdit }) {
  const { tx } = useI18n();
  return (
    <div className="publish-confirmation">
      <dl className="publish-summary">
        {[
          [{ ar: 'نوع الفاتورة', en: 'Type' }, tx(getCategory(bill.category).label), 1],
          [{ ar: 'الجهة المصدرة', en: 'Biller' }, bill.biller_name, 1],
          [{ ar: 'رقم الفاتورة', en: 'Bill number' }, bill.reference, 1],
          [{ ar: 'المبلغ', en: 'Amount' }, `${formatAmount(bill.amount_cents)} ${tx(CURRENCY)}`, 1],
          [{ ar: 'النبذة', en: 'Short line' }, bill.bio, 2],
          [{ ar: 'المرفق', en: 'Attachment' }, proofName, 0],
        ].map(([label, value, editStep]) => (
          <div key={label.en}>
            <dt>{tx(label)}</dt>
            <dd>{value}<button type="button" onClick={() => onEdit(editStep)}>{tx({ ar: 'تعديل', en: 'Edit' })}</button></dd>
          </div>
        ))}
      </dl>
      <div className="publish-facts">
        <div><GlobeIcon size={22} aria-hidden="true" /><span><strong>{tx({ ar: 'معلومات الفاتورة علنية', en: 'Bill details are public' })}</strong><small>{tx({ ar: 'تظهر الصورة والتفاصيل والقصة للزوار.', en: 'Visitors see the photo, details and story.' })}</small></span></div>
        <div><ShieldCheckIcon size={22} aria-hidden="true" /><span><strong>{tx({ ar: 'لا أموال تمر عبر أبشر', en: 'No money passes through Absher' })}</strong><small>{tx({ ar: 'السداد مباشرة لدى الجهة المصدرة.', en: 'Payment goes straight to the biller.' })}</small></span></div>
        <div><ClockIcon size={22} aria-hidden="true" /><span><strong>{tx({ ar: 'مراجعة قبل الظهور', en: 'Reviewed before it appears' })}</strong><small>{tx({ ar: 'يراجع الفريق وضوح المعلومات قبل النشر، ونُعلمك بالنتيجة.', en: 'The team checks it’s clear before publishing, and tells you the result.' })}</small></span></div>
      </div>
      <label className={`publish-agreement${error && !form.agreed ? ' has-error' : ''}`}>
        <input type="checkbox" name="agreed" checked={form.agreed} onChange={onChange} />
        <span>
          {tx({ ar: 'أوافق على', en: 'I accept the' })} <Link to="/how#privacy" target="_blank">{tx({ ar: 'شروط النشر والخصوصية', en: 'posting and privacy rules' })}</Link>
          {tx({ ar: '، وأؤكد أن الفاتورة حقيقية وتخصني أو تخص أسرتي.', en: ', and confirm the bill is real and belongs to me or my family.' })}
        </span>
      </label>
    </div>
  );
}

function Success({ bill, edited }) {
  const { tx } = useI18n();
  const live = edited && bill.status === 'open';
  return (
    <div className="create-success">
      <header className="create-success-header">
        <Link to="/" aria-label={tx({ ar: 'أبشر، الرئيسية', en: 'Absher, home' })}><img src="/brand/absher-teal-logo.png" alt={tx({ ar: 'أبشر', en: 'Absher' })} /></Link>
      </header>
      <main className="create-success-body" id="main">
        <span className="stamp-mark" aria-hidden="true"><span>{tx({ ar: 'أبشر', en: 'Absher' })}</span></span>
        <h1 className="page-title">{edited ? tx({ ar: 'حفظنا التعديلات.', en: 'Changes saved.' }) : tx({ ar: 'وصلت فاتورتك، أبشر.', en: 'We’ve got your bill.' })}</h1>
        <p className="page-copy">
          {live
            ? tx({ ar: 'التعديلات ظاهرة الآن في الاكتشاف، وأُغلقت طلبات تحديث المبلغ.', en: 'Your changes are live in Discover, and update requests are closed.' })
            : tx({ ar: 'فاتورتك الآن قيد المراجعة، وتظهر في الاكتشاف بعد الموافقة. المراجعة تتأكد من وضوح المعلومات، ولا تعني التحقق من الفاتورة لدى الجهة المصدرة.', en: 'Your bill is now in review and will appear in Discover once approved. Review checks the details are clear; it doesn’t mean the biller confirmed it.' })}
        </p>
        {!live && (
          <ol className="review-steps">
            <li className="is-done"><span><CheckIcon size={14} weight="bold" aria-hidden="true" /></span>{tx({ ar: 'استلمنا فاتورتك', en: 'Received' })}</li>
            <li className="is-current"><span><ClockIcon size={16} aria-hidden="true" /></span>{tx({ ar: 'قيد المراجعة', en: 'In review' })}</li>
            <li><span className="num">3</span>{tx({ ar: 'تظهر في الاكتشاف، ونُعلمك بذلك', en: 'Appears in Discover, and we’ll tell you' })}</li>
          </ol>
        )}
        <div className="success-actions">
          <Link to="/me" className="button-primary">{tx({ ar: 'فواتيري', en: 'My bills' })}</Link>
          {!edited && <Link to="/bills/new" className="button-secondary" reloadDocument>{tx({ ar: 'أضف فاتورة أخرى', en: 'Add another bill' })}</Link>}
        </div>
      </main>
    </div>
  );
}
