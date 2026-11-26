import { useEffect, useRef, useState } from 'react';
import { ArrowClockwiseIcon, MagnifyingGlassPlusIcon } from '@phosphor-icons/react';
import { useI18n } from '../../../i18n/I18nProvider.jsx';
import Modal from '../../../components/ui/Modal.jsx';

const FRAME_W = 320;
const FRAME_H = 400;

// Light crop for the bill photo: drag to move, slider to zoom, 90° rotation. Outputs a 4:5 JPEG blob.
export default function CropModal({ src, onClose, onApply }) {
  const { tx } = useI18n();
  const [image, setImage] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef(null);

  useEffect(() => {
    if (!src) return;
    const img = new Image();
    img.onload = () => setImage(img);
    img.src = src;
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  }, [src]);

  const sideways = rotation % 180 !== 0;
  const width = image ? (sideways ? image.naturalHeight : image.naturalWidth) : 1;
  const height = image ? (sideways ? image.naturalWidth : image.naturalHeight) : 1;
  const scale = Math.max(FRAME_W / width, FRAME_H / height) * zoom;

  function apply() {
    if (!image) return;
    const k = 2.5;
    const canvas = document.createElement('canvas');
    canvas.width = FRAME_W * k;
    canvas.height = FRAME_H * k;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.translate((FRAME_W / 2 + offset.x) * k, (FRAME_H / 2 + offset.y) * k);
    ctx.rotate((rotation * Math.PI) / 180);
    const w = image.naturalWidth * scale * k;
    const h = image.naturalHeight * scale * k;
    ctx.drawImage(image, -w / 2, -h / 2, w, h);
    canvas.toBlob((blob) => blob && onApply(blob), 'image/jpeg', 0.86);
  }

  const nudge = (dx, dy) => setOffset((current) => ({ x: current.x + dx, y: current.y + dy }));

  return (
    <Modal open={Boolean(src)} onClose={onClose} label={tx({ ar: 'اضبط صورة الفاتورة', en: 'Adjust the photo' })} className="crop-sheet">
      <div className="sheet-body">
        <h2 className="sheet-title">{tx({ ar: 'اضبط صورة الفاتورة', en: 'Adjust the photo' })}</h2>
        <p className="sheet-lede">{tx({ ar: 'اسحب الصورة لتحريكها، وكبّرها حتى يظهر المبلغ ورقم الفاتورة بوضوح.', en: 'Drag to move the photo and zoom until the amount and bill number are clear.' })}</p>
        <div
          className="crop-frame"
          tabIndex={0}
          aria-label={tx({ ar: 'منطقة القص. استخدم الأسهم لتحريك الصورة.', en: 'Crop area. Use the arrow keys to move the photo.' })}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y };
          }}
          onPointerMove={(event) => {
            if (!drag.current) return;
            setOffset({ x: drag.current.ox + event.clientX - drag.current.x, y: drag.current.oy + event.clientY - drag.current.y });
          }}
          onPointerUp={() => { drag.current = null; }}
          onKeyDown={(event) => {
            const step = event.shiftKey ? 24 : 8;
            if (event.key === 'ArrowLeft') nudge(-step, 0);
            else if (event.key === 'ArrowRight') nudge(step, 0);
            else if (event.key === 'ArrowUp') nudge(0, -step);
            else if (event.key === 'ArrowDown') nudge(0, step);
            else return;
            event.preventDefault();
          }}
        >
          {image && (
            <img
              src={src}
              alt=""
              draggable="false"
              style={{
                width: image.naturalWidth * scale,
                height: image.naturalHeight * scale,
                transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) rotate(${rotation}deg)`,
              }}
            />
          )}
          <span className="crop-grid" aria-hidden="true" />
        </div>
        <div className="crop-controls">
          <MagnifyingGlassPlusIcon size={20} aria-hidden="true" />
          <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(event) => setZoom(Number(event.target.value))} aria-label={tx({ ar: 'تكبير', en: 'Zoom' })} />
          <button type="button" className="icon-button" onClick={() => setRotation((value) => (value + 90) % 360)} aria-label={tx({ ar: 'تدوير 90 درجة', en: 'Rotate 90 degrees' })}>
            <ArrowClockwiseIcon size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="sheet-actions">
          <button type="button" className="button-primary" onClick={apply} disabled={!image}>{tx({ ar: 'استخدم هذه الصورة', en: 'Use this photo' })}</button>
          <button type="button" className="button-quiet" onClick={onClose}>{tx({ ar: 'إلغاء', en: 'Cancel' })}</button>
        </div>
      </div>
    </Modal>
  );
}
