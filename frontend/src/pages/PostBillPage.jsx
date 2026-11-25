import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Clock3,
  Droplets,
  Flame,
  FileText,
  Globe,
  GraduationCap,
  HeartPulse,
  House,
  Phone,
  ShieldCheck,
  Shapes,
  UploadCloud,
  Wifi,
  Zap,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import BillCard from '../features/bills/components/BillCard.jsx';
import { billsApi } from '../features/bills/api.js';
import { supabase } from '../lib/supabase.js';
import { formatMoney } from '../utils/format.js';

const steps = ['الفاتورة', 'التفاصيل', 'الحكاية', 'المعاينة', 'النشر'];
const categories = [
  { value: 'electricity', label: 'كهرباء', icon: Zap },
  { value: 'water', label: 'مياه', icon: Droplets },
  { value: 'gas', label: 'غاز', icon: Flame },
  { value: 'internet', label: 'إنترنت', icon: Wifi },
  { value: 'phone', label: 'اتصالات', icon: Phone },
  { value: 'rent', label: 'إيجار', icon: House },
  { value: 'medical', label: 'علاج', icon: HeartPulse },
  { value: 'education', label: 'تعليم', icon: GraduationCap },
  { value: 'other', label: 'أخرى', icon: Shapes },
];

const bioExamples = ['أب لأربعة أطفال', 'أم تعيل أسرتها', 'طالب جامعي متعثر', 'عاطل عن العمل', 'متقاعد بلا دخل ثابت'];
const companySuggestions = {
  electricity: ['شركة الكهرباء الأردنية', 'شركة توزيع الكهرباء', 'شركة كهرباء محافظة إربد'],
  water: ['مياهنا', 'شركة مياه اليرموك', 'شركة مياه العقبة'],
  education: ['الجامعة الأردنية', 'جامعة اليرموك', 'جامعة البلقاء التطبيقية', 'مدرسة خاصة'],
  medical: ['مستشفى البشير', 'مستشفى الجامعة الأردنية', 'مركز صحي خاص'],
  phone: ['زين', 'أورنج', 'أمنية'],
  rent: ['مالك العقار'],
  other: ['أخرى'],
};

const initialForm = {
  category: 'electricity',
  billerName: '',
  reference: '',
  amount: '',
  dueDate: '',
  confirmed: false,
  bio: '',
  story: '',
  agreed: false,
};

export default function PostBillPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(initialForm);
  const [proof, setProof] = useState(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [proofPreview, setProofPreview] = useState(null);
  useEffect(() => {
    if (!proof?.type?.startsWith('image/')) {
      setProofPreview(null);
      return;
    }
    const previewUrl = URL.createObjectURL(proof);
    setProofPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [proof]);
  const previewBill = {
    category: form.category,
    biller_name: form.billerName || 'الجهة المصدرة',
    reference: form.reference,
    amount_cents: Math.round((Number(form.amount) || 0) * 100),
    currency: 'JOD',
    due_date: form.dueDate,
    bio: form.bio,
    story: form.story,
    previewImage: proofPreview,
  };

  function chooseProof(file) {
    if (!file) {
      setProof(null);
      setError('');
      return;
    }
    if (file.type !== 'application/pdf' && !file.type.startsWith('image/')) {
      setProof(null);
      setError('نقبل الصور أو ملفات PDF فقط.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setProof(null);
      setError('حجم الملف يجب ألا يتجاوز 10 ميغابايت.');
      return;
    }
    setProof(file);
    setError('');
  }

  function updateField(name, value) {
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(['billerName', 'reference', 'amount'].includes(name) ? { confirmed: false } : {}),
    }));
    setError('');
  }

  function update(event) {
    const { name, value, checked, type } = event.target;
    updateField(name, type === 'checkbox' ? checked : value);
  }

  function nextStep() {
    setError('');
    if (step === 0 && !proof) return setError('أرفق صورة الفاتورة أو ملف PDF للمتابعة.');
    if (step === 1) {
      if (form.billerName.trim().length < 2) return setError('اكتب اسم الجهة المصدرة للفاتورة.');
      const reference = form.reference.trim();
      if (reference.length < 4 || reference.length > 30 || (reference.match(/\d/g) ?? []).length < 3) {
        return setError('تحقق من رقم الفاتورة: يجب أن يحتوي على 3 أرقام على الأقل.');
      }
      const amount = Number(form.amount);
      if (!/^\d+(\.\d{1,2})?$/.test(form.amount) || !Number.isFinite(amount) || amount <= 0 || amount > 5000) {
        return setError('أدخل مبلغاً صحيحاً حتى منزلتين عشريتين، وبحد أقصى 5,000 د.أ.');
      }
      if (!form.confirmed) return setError('أكّد أن التفاصيل مطابقة للفاتورة.');
    }
    if (step === 2) {
      if (form.bio.trim().length < 3) return setError('اكتب نبذة قصيرة تعرّف عن وضعك.');
      if (form.bio.length > 40) return setError('اختصر النبذة إلى 40 حرفاً كحد أقصى.');
      if (form.story.trim().length < 40) return setError('شارك قصتك في جملتين على الأقل.');
    }
    if (step === 3) return setStep(4);
    setStep((current) => Math.min(current + 1, 4));
  }

  async function publish() {
    if (!form.agreed) {
      setError('يجب الموافقة على شروط النشر والخصوصية.');
      return;
    }
    setError('');
    setPending(true);
    try {
      const { path, token } = await billsApi.createProofUploadUrl();
      const { error: uploadError } = await supabase.storage
        .from('bill-proofs')
        .uploadToSignedUrl(path, token, proof);
      if (uploadError) throw uploadError;

      await billsApi.create({
        billerName: form.billerName.trim(),
        reference: form.reference.trim(),
        bio: form.bio.trim(),
        category: form.category,
        amountCents: Math.round(Number(form.amount) * 100),
        currency: 'JOD',
        dueDate: form.dueDate || undefined,
        story: form.story.trim(),
        proofPath: path,
      });
      setSubmitted(true);
    } catch (submitError) {
      setError(submitError.message || 'تعذّر إرسال الفاتورة. حاول مرة أخرى.');
    } finally {
      setPending(false);
    }
  }

  if (submitted) {
    return (
      <div className="create-success">
        <header className="create-success-header">
          <Link to="/" aria-label="Absher — الرئيسية"><img src="/brand/absher-teal-logo.png" alt="Absher" /></Link>
        </header>
        <main className="create-success-body">
          <span className="success-mark"><Check size={30} aria-hidden="true" /></span>
          <span className="page-kicker">استلمنا فاتورتك</span>
          <h1 className="page-title">وصلت فاتورتك، أبشر.</h1>
          <p className="page-copy">فاتورتك الآن قيد المراجعة، وستظهر في الاكتشاف بعد الموافقة. المراجعة تتأكد من وضوح المعلومات، ولا تعني التحقق من الفاتورة لدى الجهة المصدرة.</p>
          <ol className="review-steps">
            <li><span><Check size={14} aria-hidden="true" /></span>استلمنا فاتورتك</li>
            <li><span><Clock3 size={14} aria-hidden="true" /></span>قيد المراجعة</li>
            <li><span>3</span>تظهر في الاكتشاف</li>
          </ol>
          <div className="success-actions">
            <Link to="/bills/mine" className="button-primary">فواتيري <ArrowLeft size={17} aria-hidden="true" /></Link>
            <Link to="/" className="button-secondary">العودة للرئيسية</Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="create-experience">
      <header className="create-topbar">
        <div className="create-topbar-inner">
          <Link to="/" aria-label="Absher — الرئيسية"><img src="/brand/absher-teal-logo.png" alt="Absher" /></Link>
          <nav className="create-progress" aria-label="خطوات إضافة الفاتورة">
            {steps.map((label, index) => (
              <span className="create-progress-item" key={label}>
                <button
                  type="button"
                  className={index === step ? 'is-current' : index < step ? 'is-complete' : ''}
                  onClick={() => index < step && (setError(''), setStep(index))}
                  disabled={index >= step}
                >
                  <span>{index < step ? <Check size={13} aria-hidden="true" /> : index + 1}</span>
                  {label}
                </button>
                {index < steps.length - 1 && <span className={`create-progress-divider${index < step ? ' is-complete' : ''}`} aria-hidden="true" />}
              </span>
            ))}
          </nav>
          <Link to="/" className="create-exit" aria-label="إغلاق"><X size={18} aria-hidden="true" /><span>إغلاق</span></Link>
        </div>
        <div className="create-progress-mobile"><span style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
      </header>

      <div className={`create-workspace${step >= 3 ? ' is-fullwidth' : ''}`}>
        <main className="create-content">
          <div className="create-step-heading">
            <span className="step-eyebrow">الخطوة {step + 1} من {steps.length}</span>
            <h1>{[
              'خلّينا نبدأ بفاتورتك',
              'تفاصيل الفاتورة',
              'احكيلنا حكايتك',
              'هيك رح تظهر فاتورتك',
              'جاهزة للنشر؟',
            ][step]}</h1>
            <p>{[
              'ارفع صورة واضحة للفاتورة التي تحتاج مساعدة في تسديدها.',
              'انقل اسم الجهة ورقم الفاتورة والمبلغ كما تظهر على فاتورتك تماماً. سيستخدم الزائر هذه المعلومات للدفع مباشرة.',
              'نبذة قصيرة تظهر على البطاقة، وقصة كاملة لمن يرغب بالقراءة.',
              'هذه بطاقتك تماماً كما يراها الزوار. راجع تفاصيلها قبل المتابعة.',
              'راجع الملخص للمرة الأخيرة ووافق على شروط النشر.',
            ][step]}</p>
          </div>

          {step === 0 && <BillProofStep proof={proof} preview={proofPreview} onChange={chooseProof} />}
          {step === 1 && <BillDetailsStep form={form} onChange={update} onFieldChange={updateField} />}
          {step === 2 && <BillStoryStep form={form} onChange={update} onFieldChange={updateField} />}
          {step === 3 && <BillPreviewStep bill={previewBill} proof={proof} onEdit={setStep} />}
          {step === 4 && <PublishStep bill={previewBill} proof={proof} form={form} onChange={update} error={error} onEdit={setStep} />}

          {error && <p className="form-error form-error-box" role="alert">{error}</p>}
          <div className="create-step-actions">
            {step > 0 && <button type="button" className="button-secondary" onClick={() => (setError(''), setStep((current) => current - 1))}><ArrowRight size={17} aria-hidden="true" /> السابق</button>}
            {step < 4 ? (
              <button type="button" className="button-primary" onClick={nextStep}>متابعة <ArrowLeft size={17} aria-hidden="true" /></button>
            ) : (
              <button type="button" className="button-primary" onClick={publish} disabled={pending}>{pending ? 'جارٍ الإرسال…' : 'أرسل للمراجعة'} <ArrowLeft size={17} aria-hidden="true" /></button>
            )}
          </div>
        </main>

        {step < 3 && (
          <aside className="create-preview-rail">
            <div className="create-preview-wrap">
              <div className="create-preview-label"><span>معاينة مباشرة</span><small><i aria-hidden="true" /> تتحدث أثناء الكتابة</small></div>
              <BillCard bill={previewBill} />
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

function BillProofStep({ proof, preview, onChange }) {
  const fileInput = useRef(null);
  const cameraInput = useRef(null);
  const [dragging, setDragging] = useState(false);
  return (
    <div className="proof-step">
    <input ref={fileInput} className="file-input-visually-hidden" type="file" accept="image/*,application/pdf" onChange={(event) => { onChange(event.target.files?.[0] ?? null); event.target.value = ''; }} />
    <input ref={cameraInput} className="file-input-visually-hidden" type="file" accept="image/*" capture="environment" onChange={(event) => { onChange(event.target.files?.[0] ?? null); event.target.value = ''; }} />
      {proof ? (
        <div className="proof-selected">
          {preview ? <img src={preview} alt="معاينة صورة الفاتورة" /> : <span className="proof-file-icon"><FileText size={28} aria-hidden="true" /></span>}
          <div className="proof-selected-details">
            <span className="proof-ready"><Check size={14} aria-hidden="true" /> تم رفع الملف</span>
            <strong>{proof.name}</strong>
            <small>تأكد أن المبلغ ورقم الفاتورة واضحان في الصورة.</small>
            <div className="proof-selected-actions">
              <button type="button" className="button-secondary" onClick={() => fileInput.current?.click()}><UploadCloud size={16} aria-hidden="true" /> استبدال</button>
              <button type="button" className="proof-remove" onClick={() => onChange(null)}>إزالة</button>
            </div>
          </div>
        </div>
      ) : (
        <div
          className={`proof-dropzone${dragging ? ' is-dragging' : ''}`}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => { event.preventDefault(); setDragging(false); onChange(event.dataTransfer.files?.[0]); }}
        >
          <span className="proof-upload-icon"><UploadCloud size={28} strokeWidth={1.5} aria-hidden="true" /></span>
          <strong>{dragging ? 'أفلت الملف هنا' : 'اسحب صورة الفاتورة إلى هنا'}</strong>
          <span>صور أو PDF · حتى 10 ميغابايت</span>
          <div className="proof-selected-actions">
            <button type="button" className="button-primary" onClick={() => fileInput.current?.click()}><UploadCloud size={17} aria-hidden="true" /> اختر ملفاً</button>
            <button type="button" className="button-secondary proof-camera" onClick={() => cameraInput.current?.click()}><Camera size={17} aria-hidden="true" /> التقط صورة</button>
          </div>
        </div>
      )}
      <div className="proof-safety-note">
        <h2><ShieldCheck size={18} aria-hidden="true" /> قبل الرفع، غطِّ هذه المعلومات</h2>
        <ul>
          {['الرقم الوطني', 'العنوان التفصيلي للسكن', 'رقم الهاتف', 'الاسم الكامل (يكفي الاسم الأول)'].map((item) => <li key={item}>{item}</li>)}
        </ul>
        <p>أبقِ رقم الفاتورة والمبلغ واسم الجهة المصدرة ظاهرة.</p>
      </div>
    </div>
  );
}

function BillDetailsStep({ form, onChange, onFieldChange }) {
  return (
    <div className="create-fields">
      <div className="create-category-field">
        <span className="form-label">نوع الفاتورة</span>
        <div className="create-category-grid">
          {categories.map(({ value, label, icon: Icon }) => (
            <button
              type="button"
              key={value}
              className={`create-category-option${form.category === value ? ' is-selected' : ''}`}
              aria-pressed={form.category === value}
              onClick={() => onFieldChange('category', value)}
            >
              <Icon size={19} strokeWidth={1.7} aria-hidden="true" />{label}
            </button>
          ))}
        </div>
      </div>
      <label>
        <span className="form-label">الجهة المصدرة</span>
        <input className="form-control" name="billerName" value={form.billerName} onChange={onChange} placeholder="مثلاً: شركة الكهرباء الأردنية" list={`biller-suggestions-${form.category}`} minLength={2} required />
        <datalist id={`biller-suggestions-${form.category}`}>
          {(companySuggestions[form.category] ?? []).map((company) => <option value={company} key={company} />)}
        </datalist>
      </label>
      <label className="create-reference-field">
        <span className="form-label">رقم الفاتورة / رقم الدفع</span>
        <input className="form-control num" name="reference" value={form.reference} onChange={onChange} placeholder="123456789" dir="ltr" autoComplete="off" maxLength={30} required />
        <small>انسخه حرفياً من الفاتورة. لن نستخرجه من الصورة تلقائياً.</small>
      </label>
      <label>
        <span className="form-label">المبلغ المستحق</span>
        <div className="amount-input">
          <input className="form-control num" name="amount" type="number" min="0.01" step="0.01" value={form.amount} onChange={onChange} placeholder="42.80" inputMode="decimal" required />
          <span>د.أ</span>
        </div>
      </label>
      <label>
        <span className="form-label">آخر موعد للسداد <small>اختياري</small></span>
        <input className="form-control" name="dueDate" type="date" value={form.dueDate} onChange={onChange} />
      </label>
      <label className="create-confirm-details">
        <input type="checkbox" name="confirmed" checked={form.confirmed} onChange={onChange} />
        <span>راجعت رقم الفاتورة <bdi dir="ltr">{form.reference || '—'}</bdi> والمبلغ <bdi dir="ltr">{form.amount || '—'}</bdi> د.أ، وهما مطابقان للفاتورة.</span>
      </label>
    </div>
  );
}

function BillStoryStep({ form, onChange, onFieldChange }) {
  return (
    <div className="create-story-fields">
      <label>
        <span className="form-label">نبذة قصيرة</span>
        <input className="form-control" name="bio" value={form.bio} onChange={onChange} maxLength={40} placeholder="مثلاً: أب لأربعة أطفال" />
        <span className="field-count">{form.bio.trim().split(/\s+/).filter(Boolean).length} / 3–7 كلمات</span>
      </label>
      <div className="bio-examples">
        {bioExamples.map((example) => (
          <button type="button" key={example} className={form.bio === example ? 'is-selected' : ''} onClick={() => onFieldChange('bio', example)}>{example}</button>
        ))}
      </div>
      <label>
        <span className="form-label">احكِ قصتك</span>
        <textarea className="form-control create-story" name="story" value={form.story} onChange={onChange} maxLength={1000} placeholder="احكِ لنا عن ظروفك وسبب حاجتك للمساعدة." />
        <span className="field-count">{form.story.length} / 1000</span>
      </label>
      <span className="create-privacy-hint"><ShieldCheck size={16} aria-hidden="true" /> شارك ما تراه مناسباً فقط، ولا تذكر تفاصيل شخصية لا ترغب بمشاركتها.</span>
    </div>
  );
}

function BillPreviewStep({ bill, proof, onEdit }) {
  return (
    <div className="bill-review panel">
      <div className="bill-review-proof"><FileText size={18} aria-hidden="true" /><span>{proof?.name}</span></div>
      <BillCard bill={bill} />
      <div className="bill-review-edit">
        <button type="button" onClick={() => onEdit(0)}>تعديل الصورة</button>
        <button type="button" onClick={() => onEdit(1)}>تعديل التفاصيل</button>
        <button type="button" onClick={() => onEdit(2)}>تعديل القصة</button>
      </div>
    </div>
  );
}

function PublishStep({ bill, proof, form, onChange, error, onEdit }) {
  const categoryLabel = categories.find(({ value }) => value === bill.category)?.label ?? 'أخرى';
  return (
    <div className="publish-confirmation">
      <dl className="publish-summary">
        {[
          ['نوع الفاتورة', categoryLabel, 1],
          ['الجهة المصدرة', bill.biller_name, 1],
          ['رقم الفاتورة', bill.reference, 1],
          ['المبلغ', `${formatMoney(bill.amount_cents, bill.currency)}`, 1],
          ['النبذة', bill.bio, 2],
          ['المرفق', proof.name, 0],
        ].map(([label, value, editStep]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}{editStep !== 0 && <button type="button" onClick={() => onEdit(editStep)}>تعديل</button>}</dd>
          </div>
        ))}
      </dl>
      <div className="publish-facts">
        <div><Globe size={19} aria-hidden="true" /><span><strong>معلومات الفاتورة علنية</strong><small>ستظهر الصورة والتفاصيل والقصة للزوار.</small></span></div>
        <div><ShieldCheck size={19} aria-hidden="true" /><span><strong>لا أموال تمر عبر أبشر</strong><small>السداد مباشرة لدى الجهة المصدرة.</small></span></div>
        <div><Clock3 size={19} aria-hidden="true" /><span><strong>مراجعة قبل الظهور</strong><small>سيراجع الفريق وضوح المعلومات قبل النشر.</small></span></div>
      </div>
      <label className={`publish-agreement${error ? ' has-error' : ''}`}>
        <input type="checkbox" name="agreed" checked={form.agreed} onChange={onChange} />
        <span>أوافق على <Link to="/how#privacy" target="_blank">شروط النشر والخصوصية</Link>، وأؤكد أن الفاتورة حقيقية وتخصني أو تخص أسرتي.</span>
      </label>
    </div>
  );
}
