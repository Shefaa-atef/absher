import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowClockwiseIcon, ArrowCounterClockwiseIcon, PlusIcon, TrashIcon } from '@phosphor-icons/react';
import Modal from '../../components/ui/Modal.jsx';
import { useI18n } from '../../i18n/I18nProvider.jsx';
import { boxFromPoints, clampBox, fitWithin, isUsableBox, rotateBoxClockwise, rotatedSize } from './geometry.js';
import { decodePhoto, exportCovered, paintCovered } from './photoPipeline.js';

const PREVIEW_MAX = 1200;
const STEP = 0.01;

export const COVER_CHECKLIST = [
  { ar: 'الاسم الكامل', en: 'Full name' },
  { ar: 'الرقم الوطني', en: 'National ID' },
  { ar: 'العنوان ورقم العقار', en: 'Address and property number' },
  { ar: 'رقم الهاتف', en: 'Phone number' },
  { ar: 'رموز QR والباركود', en: 'QR codes and barcodes' },
  { ar: 'التوقيع', en: 'Signature' },
];

// Cover personal details on a bill photo: drag over each detail to paint a solid block into the
// photo. Rotation turns the covers with it. "Done" exports a new JPEG with the blocks flattened in
// (see photoPipeline.js); the original never leaves this component.
export default function PhotoEditor({ file, reopening = false, onClose, onDone }) {
  const { tx, txError } = useI18n();
  const canvasRef = useRef(null);
  const dragStart = useRef(null);
  const [photo, setPhoto] = useState(null);
  const [problem, setProblem] = useState(null);
  const [rotation, setRotation] = useState(0);
  const [boxes, setBoxes] = useState([]);
  const [selected, setSelected] = useState(-1);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);

  // Modal re-runs its focus handling when onClose changes, so keep one stable function.
  const latest = useRef({ onClose, busy });
  latest.current = { onClose, busy };
  const close = useCallback(() => {
    if (!latest.current.busy) latest.current.onClose();
  }, []);

  useEffect(() => {
    if (!file) return undefined;
    let active = true;
    let decoded = null;
    setPhoto(null);
    setProblem(null);
    setRotation(0);
    setBoxes([]);
    setSelected(-1);
    decodePhoto(file, { reopening })
      .then((result) => {
        if (active) {
          decoded = result;
          setPhoto(result);
        } else {
          result.release();
        }
      })
      .catch((error) => active && setProblem(error));
    return () => {
      active = false;
      decoded?.release();
    };
  }, [file, reopening]);

  useEffect(() => {
    if (!photo || !canvasRef.current) return;
    const turned = rotatedSize(photo.width, photo.height, rotation);
    paintCovered(canvasRef.current, photo, {
      rotation,
      boxes: draft ? [...boxes, draft] : boxes,
      ...fitWithin(turned.width, turned.height, PREVIEW_MAX),
      outline: boxes[selected] ?? null,
    });
  }, [photo, rotation, boxes, draft, selected]);

  const pointFrom = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height };
  };

  const boxAt = (point) => {
    for (let index = boxes.length - 1; index >= 0; index -= 1) {
      const box = boxes[index];
      if (point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h) return index;
    }
    return -1;
  };

  function onPointerDown(event) {
    if (!photo) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = pointFrom(event);
  }

  function onPointerMove(event) {
    if (!dragStart.current) return;
    setDraft(boxFromPoints(dragStart.current, pointFrom(event)));
  }

  function onPointerUp(event) {
    if (!dragStart.current) return;
    const box = boxFromPoints(dragStart.current, pointFrom(event));
    if (isUsableBox(box)) {
      setBoxes((current) => [...current, box]);
      setSelected(boxes.length);
    } else {
      setSelected(boxAt(dragStart.current));
    }
    dragStart.current = null;
    setDraft(null);
  }

  // Keyboard: arrows move the selected cover, Shift + arrows resize it, Delete removes it.
  function onKeyDown(event) {
    if (selected < 0) return;
    const moves = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] };
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      removeSelected();
      return;
    }
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    const [dx, dy] = move;
    setBoxes((current) => current.map((box, index) => {
      if (index !== selected) return box;
      return clampBox(event.shiftKey ? { ...box, w: box.w + dx, h: box.h + dy } : { ...box, x: box.x + dx, y: box.y + dy });
    }));
  }

  function addCover() {
    setBoxes((current) => [...current, { x: 0.35, y: 0.45, w: 0.3, h: 0.08 }]);
    setSelected(boxes.length);
    canvasRef.current?.focus();
  }

  function removeSelected() {
    setBoxes((current) => current.filter((_, index) => index !== selected));
    setSelected(-1);
  }

  function rotate() {
    setRotation((value) => (value + 90) % 360);
    setBoxes((current) => current.map(rotateBoxClockwise));
  }

  async function finish() {
    setBusy(true);
    setProblem(null);
    try {
      onDone(await exportCovered(photo, { rotation, boxes }));
    } catch (error) {
      setProblem(error);
    } finally {
      setBusy(false);
    }
  }

  const label = tx({ ar: 'غطِّ بياناتك الشخصية', en: 'Cover your personal details' });
  return (
    <Modal open={Boolean(file)} onClose={close} label={label} className="photo-editor-sheet">
      <div className="sheet-body photo-editor">
        <h2 className="sheet-title">{label}</h2>
        <p className="sheet-lede">
          {tx({
            ar: 'اسحب فوق كل معلومة شخصية لتغطيتها بمربع أسود. يصبح المربع جزءاً من الصورة، ولا يُرفع ما تحته أبداً.',
            en: 'Drag over each personal detail to cover it with a black block. The block becomes part of the photo; what’s under it is never uploaded.',
          })}
        </p>
        <ul className="photo-editor-checklist" aria-label={tx({ ar: 'ما يجب تغطيته', en: 'What to cover' })}>
          {COVER_CHECKLIST.map((item) => <li key={item.en}>{tx(item)}</li>)}
        </ul>

        <div className="photo-editor-stage">
          {photo ? (
            <canvas
              ref={canvasRef}
              className="photo-editor-canvas"
              tabIndex={0}
              role="img"
              aria-label={tx(
                { ar: 'صورة الفاتورة مع {n} تغطية. اسحب لإضافة تغطية، وعند تحديد واحدة استخدم الأسهم لتحريكها وShift مع الأسهم لتغيير حجمها.', en: 'Bill photo with {n} covers. Drag to add a cover; with one selected, use the arrow keys to move it and Shift + arrows to resize it.' },
                { n: boxes.length },
              )}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={() => { dragStart.current = null; setDraft(null); }}
              onKeyDown={onKeyDown}
            />
          ) : !problem ? (
            <div className="page-loading" aria-busy="true"><span className="loading-mark" />{tx({ ar: 'جارٍ فتح الصورة…', en: 'Opening the photo…' })}</div>
          ) : null}
        </div>

        {photo && (
          <div className="photo-editor-tools">
            <button type="button" className="button-secondary button-small" onClick={addCover}><PlusIcon size={18} aria-hidden="true" /> {tx({ ar: 'أضف تغطية', en: 'Add a cover' })}</button>
            <button type="button" className="button-secondary button-small" onClick={removeSelected} disabled={selected < 0}><TrashIcon size={18} aria-hidden="true" /> {tx({ ar: 'احذف المحددة', en: 'Delete selected' })}</button>
            <button type="button" className="button-quiet" onClick={() => { setBoxes((current) => current.slice(0, -1)); setSelected(-1); }} disabled={!boxes.length}><ArrowCounterClockwiseIcon size={18} aria-hidden="true" /> {tx({ ar: 'تراجع', en: 'Undo' })}</button>
            <button type="button" className="icon-button" onClick={rotate} aria-label={tx({ ar: 'تدوير 90 درجة', en: 'Rotate 90 degrees' })}><ArrowClockwiseIcon size={20} aria-hidden="true" /></button>
            <span className="photo-editor-count" aria-live="polite">{tx({ ar: '{n} تغطية', en: '{n} covers' }, { n: boxes.length })}</span>
          </div>
        )}

        {photo && !boxes.length && (
          <p className="photo-editor-hint">{tx({ ar: 'لم تغطِّ شيئاً بعد. معظم الفواتير تحمل اسماً أو عنواناً أو رمزاً.', en: 'Nothing is covered yet. Most bills show a name, an address or a code.' })}</p>
        )}
        {problem && <p className="form-error form-error-box" role="alert">{txError(problem, { ar: 'تعذّر تجهيز الصورة.', en: 'Couldn’t prepare the photo.' })}</p>}

        <div className="sheet-actions">
          <button type="button" className="button-primary" onClick={finish} disabled={!photo || busy} data-autofocus>
            {busy ? tx({ ar: 'جارٍ التجهيز…', en: 'Preparing…' }) : tx({ ar: 'تم، اعرض النتيجة', en: 'Done, show the result' })}
          </button>
          <button type="button" className="button-quiet" onClick={close} disabled={busy}>{tx({ ar: 'إلغاء', en: 'Cancel' })}</button>
        </div>
      </div>
    </Modal>
  );
}
