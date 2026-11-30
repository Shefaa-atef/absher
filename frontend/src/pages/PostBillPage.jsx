import { useEffect, useRef, useState } from 'react';
import { ArrowSquareOutIcon, CameraIcon, CheckIcon, CloudArrowUpIcon, EyeSlashIcon, GlobeIcon, PaintBrushIcon, ShieldCheckIcon, XIcon } from '@phosphor-icons/react';
import { Link, useParams } from 'react-router-dom';
import { LanguageSwitch } from '../components/layout/Navbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { data } from '../data/index.js';
import BillCard from '../features/bills/components/BillCard.jsx';
import { hasLongNumber } from '../features/bills/billInput.js';
import { BILL_CATEGORIES, getCategory } from '../features/bills/categories.js';
import PhotoEditor, { COVER_CHECKLIST } from '../features/photos/PhotoEditor.jsx';
import { checkPhotoFile } from '../features/photos/photoPipeline.js';
import { useI18n } from '../i18n/I18nProvider.jsx';
import { CURRENCY } from '../i18n/terms.js';
import { formatAmount } from '../utils/format.js';
import { filsToInput, parseJodToFils } from '../utils/money.js';
import { appError } from '../data/errors.js';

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
// Paid bills and bills the team took down can't be edited.
const EDITABLE = ['draft', 'open', 'withdrawn'];

const EMPTY_FORM = { category: 'electricity', billerName: '', reference: '', amount: '', dueDate: '', confirmed: false, bio: '', story: '', agreed: false };

export default function PostBillPage() {
  const { id: editId } = useParams();
  const { user } = useAuth();
  const { tx, txError } = useI18n();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(EMPTY_FORM);
  // The covered, re-encoded JPEG. The original photo only ever lives inside PhotoEditor.
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoConfirmed, setPhotoConfirmed] = useState(false);
  const [editing, setEditing] = useState(null); // { file, reopening } while PhotoEditor is open
  const [existing, setExisting] = useState(null);
  const [loadState, setLoadState] = useState(editId ? 'loading' : 'ready');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState(null);

  // Editing: prefill from the owner's bill.
  useEffect(() => {
    if (!editId) return undefined;
    let active = true;
    data.bills.get(editId)
      .then(({ bill }) => {
        if (!active) return;
        if (bill.requester_id !== user?.id) return setLoadState('missing');
        if (!EDITABLE.includes(bill.status)) return setLoadState('locked');
        setExisting(bill);
        setForm({
          category: bill.category,
          billerName: bill.biller_name,
          reference: bill.reference ?? '',
          amount: filsToInput(bill.amount_fils),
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
    if (!photo) {
      setPhotoPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const existingPhoto = existing?.photo_path ? existing.image_url : null;
  const amountFils = parseJodToFils(form.amount);
  const publishesNow = !editId || existing?.status === 'draft';
  const previewBill = {
    category: form.category,
    biller_name: form.billerName || tx({ ar: 'الجهة المصدرة', en: 'Biller' }),
    reference: form.reference,
    amount_fils: amountFils ?? 0,
    currency: 'JOD',
    due_date: form.dueDate,
    bio: form.bio,
    story: form.story,
    image_url: photoPreview ?? existingPhoto,
    image_kind: photoPreview || existingPhoto ? 'image' : null,
  };

  function chooseFile(file) {
    setError('');
    if (!file) return;
    const problem = checkPhotoFile(file);
    if (problem) return setError(txError(appError(problem), { ar: 'تعذّر فتح الصورة.', en: 'Couldn’t open the photo.' }));
    setEditing({ file, reopening: false });
  }

  function acceptCovered(blob) {
    setPhoto(blob);
    setPhotoConfirmed(false);
    setEditing(null);
    setError('');
  }

  function removePhoto() {
    setPhoto(null);
    setPhotoConfirmed(false);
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
    if (current === 0) {
      if (!photo && !existing?.photo_path) return tx({ ar: 'أضف صورة الفاتورة وغطِّ بياناتك الشخصية للمتابعة.', en: 'Add a photo of the bill and cover your personal details to continue.' });
      if (photo && !photoConfirmed) return tx({ ar: 'أكّد أنك راجعت الصورة كاملة بعد التغطية.', en: 'Confirm you checked the whole covered photo.' });
    }
    if (current === 1) {
      if (form.billerName.trim().length < 2) return tx({ ar: 'اكتب اسم الجهة المصدرة للفاتورة.', en: 'Enter the biller’s name.' });
      const reference = form.reference.trim();
      if (reference.length < 4 || reference.length > 30 || (reference.match(/\d/g) ?? []).length < 3) {
        return tx({ ar: 'تحقق من رقم الفاتورة: يجب أن يحتوي على 3 أرقام على الأقل.', en: 'Check the bill number: it needs at least 3 digits.' });
      }
      if (amountFils === null) return tx({ ar: 'أدخل مبلغاً صحيحاً حتى ثلاث منازل عشرية، وبحد أقصى 5,000 د.أ.', en: 'Enter an amount with up to three decimals, at most 5,000 JOD.' });
      if (!form.confirmed) return tx({ ar: 'أكّد أن التفاصيل مطابقة للفاتورة.', en: 'Confirm the details match the bill.' });
    }
    if (current === 2) {
      if (form.bio.trim().length < 3) return tx({ ar: 'اكتب نبذة قصيرة تعرّف بوضعك.', en: 'Write a short line about your situation.' });
      if (form.bio.length > 40) return tx({ ar: 'اختصر النبذة إلى 40 حرفاً كحد أقصى.', en: 'Keep the short line to 40 characters.' });
      if (form.story.trim() && form.story.trim().length < 40) return tx({ ar: 'اكتب قصتك في جملتين على الأقل، أو اتركها فارغة.', en: 'Write at least two sentences, or leave the story empty.' });
      if (hasLongNumber(form.bio) || hasLongNumber(form.story)) return tx({ ar: 'احذف أرقام الهاتف أو الرقم الوطني من النبذة والقصة.', en: 'Remove phone or national ID numbers from the short line and story.' });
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
      amountFils,
      dueDate: form.dueDate || undefined,
      story: form.story.trim(),
    };
    try {
      const { bill } = editId
        ? await data.bills.update(editId, { ...input, publish: publishesNow }, photo ?? undefined)
        : await data.bills.create(input, photo);
      setResult(bill);
    } catch (submitError) {
      setError(txError(submitError, { ar: 'تعذّر إرسال الفاتورة. حاول مرة أخرى.', en: 'Couldn’t send the bill. Try again.' }));
    } finally {
      setPending(false);
    }
  }

  if (loadState === 'loading') return <div className="page-loading page-loading-bare" aria-busy="true"><span className="loading-mark" /></div>;
  if (loadState === 'missing' || loadState === 'locked') {
    return (
      <div className="create-success">
        <main className="create-success-body">
          <h1 className="page-title">{loadState === 'locked' ? tx({ ar: 'لا يمكن تعديل هذه الفاتورة', en: 'This bill can’t be edited' }) : tx({ ar: 'لم نجد هذه الفاتورة', en: 'We couldn’t find this bill' })}</h1>
          <p className="page-copy">
            {loadState === 'locked'
              ? tx({ ar: 'الفواتير المسدّدة أو التي أزالها الفريق لا تُعدَّل. أعد فتح الفاتورة المسدّدة من فواتيري إن احتجت.', en: 'Paid bills and bills the team removed can’t be edited. You can reopen a paid bill from My bills.' })
              : tx({ ar: 'يمكنك تعديل فواتيرك أنت فقط.', en: 'You can only edit your own bills.' })}
          </p>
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
    publishesNow ? { ar: 'جاهزة للنشر؟', en: 'Ready to publish?' } : { ar: 'جاهزة للحفظ؟', en: 'Ready to save?' },
  ];
  const intros = [
    editId
      ? { ar: 'أبقِ الصورة الحالية، أو استبدلها بصورة أحدث بعد تغطية بياناتك.', en: 'Keep the current photo, or replace it with a newer one once your details are covered.' }
      : { ar: 'صوّر الفاتورة، ثم غطِّ بياناتك الشخصية قبل أن يُرفع أي شيء.', en: 'Photograph the bill, then cover your personal details before anything is uploaded.' },
    { ar: 'انقل اسم الجهة ورقم الفاتورة والمبلغ كما تظهر على فاتورتك تماماً. سيستخدم الزائر هذه المعلومات للدفع مباشرة.', en: 'Copy the biller, bill number and amount exactly as printed. Visitors use them to pay directly.' },
    { ar: 'نبذة قصيرة تظهر على البطاقة، وقصة كاملة لمن يرغب بالقراءة.', en: 'A short line for the card, and a longer story for anyone who wants to read it.' },
    { ar: 'هذه بطاقتك كما يراها الزوار. راجع تفاصيلها قبل المتابعة.', en: 'This is your card as visitors see it. Check it before continuing.' },
    publishesNow
      ? { ar: 'راجع الملخص للمرة الأخيرة. تظهر الفاتورة للزوار فور النشر.', en: 'Check the summary one last time. Visitors see the bill as soon as you publish.' }
      : { ar: 'راجع الملخص، ثم احفظ التعديلات.', en: 'Check the summary, then save your changes.' },
  ];

  return (
    <div className="create-experience">
      <header className="create-topbar">
        <div className="create-topbar-inner">
          <Link to="/" aria-label={tx({ ar: 'أبشر، الرئيسية', en: 'Absher, home' })}><img src={import.meta.env.BASE_URL + 'brand/absher-teal-logo.png'} alt={tx({ ar: 'أبشر', en: 'Absher' })} /></Link>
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

          {step === 0 && (
            <ProofStep
              preview={photoPreview}
              existing={existing}
              existingPhoto={existingPhoto}
              confirmed={photoConfirmed}
              onConfirm={(value) => { setPhotoConfirmed(value); setError(''); }}
              onChoose={chooseFile}
              onCoverMore={() => photo && setEditing({ file: photo, reopening: true })}
              onRemove={removePhoto}
            />
          )}
          {step === 1 && <DetailsStep form={form} onChange={update} onFieldChange={updateField} />}
          {step === 2 && <StoryStep form={form} onChange={update} onFieldChange={updateField} />}
          {step === 3 && <PreviewStep bill={previewBill} onEdit={setStep} />}
          {step === 4 && <PublishStep bill={previewBill} newPhoto={Boolean(photo)} form={form} onChange={update} error={error} onEdit={setStep} />}

          {error && <p className="form-error form-error-box" role="alert">{error}</p>}
          <div className="create-step-actions">
            {step > 0 && <button type="button" className="button-secondary" onClick={() => (setError(''), setStep((current) => current - 1))}>{tx({ ar: 'السابق', en: 'Back' })}</button>}
            {step < 4 ? (
              <button type="button" className="button-primary" onClick={nextStep}>{tx({ ar: 'متابعة', en: 'Continue' })}</button>
            ) : (
              <button type="button" className="button-copper" onClick={publish} disabled={pending}>
                {pending ? tx({ ar: 'جارٍ الإرسال…', en: 'Sending…' }) : publishesNow ? tx({ ar: 'انشر الآن', en: 'Publish now' }) : tx({ ar: 'احفظ التعديلات', en: 'Save changes' })}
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

      <PhotoEditor file={editing?.file ?? null} reopening={editing?.reopening} onClose={() => setEditing(null)} onDone={acceptCovered} />
    </div>
  );
}

function ProofStep({ preview, existing, existingPhoto, confirmed, onConfirm, onChoose, onCoverMore, onRemove }) {
  const { tx } = useI18n();
  const fileInput = useRef(null);
  const cameraInput = useRef(null);
  const [dragging, setDragging] = useState(false);
  const pick = (event) => {
    onChoose(event.target.files?.[0] ?? null);
    event.target.value = '';
  };
  const shown = preview ?? existingPhoto;

  return (
    <div className="proof-step">
      <input ref={fileInput} className="sr-only" type="file" accept="image/jpeg,image/png" onChange={pick} tabIndex={-1} />
      <input ref={cameraInput} className="sr-only" type="file" accept="image/jpeg,image/png" capture="environment" onChange={pick} tabIndex={-1} />
      {shown ? (
        <div className="proof-result">
          <figure>
            <img src={shown} alt={tx({ ar: 'صورة الفاتورة بعد التغطية', en: 'The bill photo after covering' })} />
            <figcaption>
              {preview
                ? tx({ ar: 'هذه الصورة كما ستُرفع وكما سيراها الزوار تماماً.', en: 'This is exactly the photo that will be uploaded and that visitors will see.' })
                : tx({ ar: 'الصورة المنشورة حالياً.', en: 'The photo published now.' })}
            </figcaption>
          </figure>
          <div className="proof-selected-actions">
            {preview && <button type="button" className="button-secondary button-small" onClick={onCoverMore}><PaintBrushIcon size={18} aria-hidden="true" /> {tx({ ar: 'غطِّ المزيد', en: 'Cover more' })}</button>}
            <button type="button" className="button-secondary button-small" onClick={() => fileInput.current?.click()}><CloudArrowUpIcon size={18} aria-hidden="true" /> {preview ? tx({ ar: 'صورة أخرى', en: 'Another photo' }) : tx({ ar: 'استبدل الصورة', en: 'Replace the photo' })}</button>
            {preview && <button type="button" className="proof-remove" onClick={onRemove}>{tx({ ar: 'إزالة', en: 'Remove' })}</button>}
          </div>
          {preview && (
            <label className={`proof-confirm${confirmed ? ' is-confirmed' : ''}`}>
              <input type="checkbox" checked={confirmed} onChange={(event) => onConfirm(event.target.checked)} />
              <span>
                {tx({
                  ar: 'راجعت الصورة كاملة: لا يظهر فيها اسم كامل ولا رقم وطني ولا عنوان ولا رقم هاتف ولا رمز QR ولا توقيع. تظهر فقط الجهة ورقم الفاتورة والمبلغ.',
                  en: 'I checked the whole photo: no full name, national ID, address, phone number, QR code or signature is visible. Only the biller, bill number and amount remain.',
                })}
              </span>
            </label>
          )}
        </div>
      ) : (
        <>
          {existing && (
            <p className="proof-legacy-note">
              {tx({ ar: 'لا تظهر لهذه الفاتورة صورة بعد. أضف صورة مع تغطية بياناتك لتظهر للزوار.', en: 'This bill has no photo yet. Add one with your details covered so visitors can see it.' })}
            </p>
          )}
          <div
            className={`proof-dropzone${dragging ? ' is-dragging' : ''}`}
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => { event.preventDefault(); setDragging(false); onChoose(event.dataTransfer.files?.[0]); }}
          >
            <span className="proof-upload-icon"><CloudArrowUpIcon size={40} aria-hidden="true" /></span>
            <strong>{dragging ? tx({ ar: 'أفلت الصورة هنا', en: 'Drop the photo here' }) : tx({ ar: 'اسحب صورة الفاتورة إلى هنا', en: 'Drag the bill photo here' })}</strong>
            <span>{tx({ ar: 'صورة JPEG أو PNG · حتى 15 ميغابايت · ملفات PDF غير مقبولة حالياً', en: 'JPEG or PNG photo · up to 15 MB · PDFs aren’t accepted yet' })}</span>
            <div className="proof-selected-actions">
              <button type="button" className="button-primary" onClick={() => fileInput.current?.click()}><CloudArrowUpIcon size={20} aria-hidden="true" /> {tx({ ar: 'اختر صورة', en: 'Choose a photo' })}</button>
              <button type="button" className="button-secondary" onClick={() => cameraInput.current?.click()}><CameraIcon size={20} aria-hidden="true" /> {tx({ ar: 'صوّر الفاتورة', en: 'Take a photo' })}</button>
            </div>
          </div>
        </>
      )}
      <div className="proof-safety-note">
        <h2><ShieldCheckIcon size={20} aria-hidden="true" /> {tx({ ar: 'ستغطي هذه المعلومات قبل الرفع', en: 'You’ll cover these before uploading' })}</h2>
        <ul>{COVER_CHECKLIST.map((item) => <li key={item.en}>{tx(item)}</li>)}</ul>
        <p>{tx({ ar: 'تبقى صورتك الأصلية على جهازك، ولا يُرفع إلا النسخة المغطاة. التغطية مسؤوليتك، فراجع الصورة كاملة. إن فاتك شيء، يستطيع أي زائر الإبلاغ ويستطيع الفريق إزالة الفاتورة.', en: 'Your original photo stays on your device; only the covered copy is uploaded. Covering is up to you, so check the whole photo. If something is missed, any visitor can report it and the team can take the bill down.' })}</p>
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
        <small>
          {tx({
            ar: 'انسخه حرفياً من الفاتورة. هذا الرقم علني لأن الزائر يدفع به. بعض الجهات تستخدم رقم هاتفك رقماً للفاتورة، وعندها سيظهر للجميع.',
            en: 'Copy it exactly from the bill. This number is public because visitors pay with it. Some billers use your phone number as the bill number; if so, everyone will see it.',
          })}
        </small>
      </label>
      <label>
        <span className="form-label">{tx({ ar: 'المبلغ المستحق', en: 'Amount due' })}</span>
        <div className="amount-input">
          <input className="form-control num" name="amount" type="text" value={form.amount} onChange={onChange} placeholder="42.80" inputMode="decimal" dir="ltr" autoComplete="off" required />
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
      <span className="create-privacy-hint"><ShieldCheckIcon size={18} aria-hidden="true" /> {tx({ ar: 'شارك ما تراه مناسباً فقط. لا تكتب اسمك الكامل أو رقم هاتفك أو رقمك الوطني أو عنوانك.', en: 'Share only what you’re comfortable with. Don’t write your full name, phone number, national ID or address.' })}</span>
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

function PublishStep({ bill, newPhoto, form, onChange, error, onEdit }) {
  const { tx } = useI18n();
  return (
    <div className="publish-confirmation">
      <dl className="publish-summary">
        {[
          [{ ar: 'نوع الفاتورة', en: 'Type' }, tx(getCategory(bill.category).label), 1],
          [{ ar: 'الجهة المصدرة', en: 'Biller' }, bill.biller_name, 1],
          [{ ar: 'رقم الفاتورة', en: 'Bill number' }, bill.reference, 1],
          [{ ar: 'المبلغ', en: 'Amount' }, `${formatAmount(bill.amount_fils)} ${tx(CURRENCY)}`, 1],
          [{ ar: 'النبذة', en: 'Short line' }, bill.bio, 2],
          [{ ar: 'الصورة', en: 'Photo' }, newPhoto ? tx({ ar: 'صورة جديدة مغطّاة', en: 'New covered photo' }) : tx({ ar: 'الصورة الحالية', en: 'Current photo' }), 0],
        ].map(([label, value, editStep]) => (
          <div key={label.en}>
            <dt>{tx(label)}</dt>
            <dd>{value}<button type="button" onClick={() => onEdit(editStep)}>{tx({ ar: 'تعديل', en: 'Edit' })}</button></dd>
          </div>
        ))}
      </dl>
      <div className="publish-facts">
        <div><GlobeIcon size={22} aria-hidden="true" /><span><strong>{tx({ ar: 'علنية فور النشر', en: 'Public as soon as you publish' })}</strong><small>{tx({ ar: 'يرى الزوار الصورة المغطاة والتفاصيل والقصة. لا توجد مراجعة قبل الظهور.', en: 'Visitors see the covered photo, the details and the story. There’s no review before it appears.' })}</small></span></div>
        <div><ShieldCheckIcon size={22} aria-hidden="true" /><span><strong>{tx({ ar: 'لا أموال تمر عبر أبشر', en: 'No money passes through Absher' })}</strong><small>{tx({ ar: 'السداد مباشرة لدى الجهة المصدرة.', en: 'Payment goes straight to the biller.' })}</small></span></div>
        <div><EyeSlashIcon size={22} aria-hidden="true" /><span><strong>{tx({ ar: 'القرار بيدك', en: 'You stay in control' })}</strong><small>{tx({ ar: 'علّمها مسدّدة أو أخفِها متى شئت من فواتيري. يستطيع الزوار الإبلاغ عنها، ويستطيع الفريق إزالتها.', en: 'Mark it paid or take it down any time from My bills. Visitors can report it, and the team can remove it.' })}</small></span></div>
      </div>
      <label className={`publish-agreement${error && !form.agreed ? ' has-error' : ''}`}>
        <input type="checkbox" name="agreed" checked={form.agreed} onChange={onChange} />
        <span>
          {tx({ ar: 'أوافق على', en: 'I accept the' })} <Link to="/how#privacy" target="_blank">{tx({ ar: 'شروط النشر والخصوصية', en: 'posting and privacy rules' })}</Link>
          {tx({ ar: '، وأؤكد أن الفاتورة حقيقية وتخصني أو تخص أسرتي، وأنني غطّيت بياناتي الشخصية.', en: ', confirm the bill is real and belongs to me or my family, and that I covered my personal details.' })}
        </span>
      </label>
    </div>
  );
}

function Success({ bill, edited }) {
  const { tx } = useI18n();
  const live = bill.status === 'open';
  return (
    <div className="create-success">
      <header className="create-success-header">
        <Link to="/" aria-label={tx({ ar: 'أبشر، الرئيسية', en: 'Absher, home' })}><img src={import.meta.env.BASE_URL + 'brand/absher-teal-logo.png'} alt={tx({ ar: 'أبشر', en: 'Absher' })} /></Link>
      </header>
      <main className="create-success-body" id="main">
        <span className="stamp-mark" aria-hidden="true"><span>{tx({ ar: 'أبشر', en: 'Absher' })}</span></span>
        <h1 className="page-title">
          {edited && !live ? tx({ ar: 'حفظنا التعديلات.', en: 'Changes saved.' }) : edited ? tx({ ar: 'حفظنا التعديلات، والفاتورة منشورة.', en: 'Changes saved, and the bill is live.' }) : tx({ ar: 'نُشرت فاتورتك، أبشر.', en: 'Your bill is live.' })}
        </h1>
        <p className="page-copy">
          {live
            ? tx({ ar: 'تظهر الآن في الاكتشاف. يمكنك تعليمها مسدّدة أو إخفاؤها من فواتيري متى شئت.', en: 'It now appears in Discover. You can mark it paid or take it down from My bills at any time.' })
            : tx({ ar: 'الفاتورة غير ظاهرة للزوار حالياً. يمكنك نشرها من فواتيري.', en: 'The bill isn’t visible to visitors right now. You can publish it from My bills.' })}
        </p>
        <div className="success-actions">
          {live && <Link to={`/bill/${bill.id}`} className="button-primary"><ArrowSquareOutIcon size={18} aria-hidden="true" /> {tx({ ar: 'شاهد فاتورتك', en: 'See your bill' })}</Link>}
          <Link to="/me" className={live ? 'button-secondary' : 'button-primary'}>{tx({ ar: 'فواتيري', en: 'My bills' })}</Link>
          {!edited && <Link to="/bills/new" className="button-quiet" reloadDocument>{tx({ ar: 'أضف فاتورة أخرى', en: 'Add another bill' })}</Link>}
        </div>
      </main>
    </div>
  );
}
