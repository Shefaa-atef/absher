import { useEffect, useRef, useState } from 'react'
import { RotateCw, ZoomIn } from 'lucide-react'
import { Button, Modal } from './ui'

const FW = 320
const FH = 400

/** Lightweight crop: pan by dragging, zoom with the slider, rotate in 90° steps. Outputs 4:5 JPEG. */
export function CropModal({ src, onClose, onApply }: { src: string | null; onClose: () => void; onApply: (dataUrl: string) => void }) {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [zoom, setZoom] = useState(1)
  const [rot, setRot] = useState(0)
  const [off, setOff] = useState({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)

  useEffect(() => {
    if (!src) return
    const i = new Image()
    i.onload = () => setImg(i)
    i.src = src
    setZoom(1)
    setRot(0)
    setOff({ x: 0, y: 0 })
  }, [src])

  const rotated = rot % 180 !== 0
  const iw = img ? (rotated ? img.naturalHeight : img.naturalWidth) : 1
  const ih = img ? (rotated ? img.naturalWidth : img.naturalHeight) : 1
  const base = Math.max(FW / iw, FH / ih)
  const sc = base * zoom

  const apply = () => {
    if (!img) return
    const k = 2.5
    const c = document.createElement('canvas')
    c.width = FW * k
    c.height = FH * k
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.translate((FW / 2 + off.x) * k, (FH / 2 + off.y) * k)
    ctx.rotate((rot * Math.PI) / 180)
    const w = img.naturalWidth * sc * k
    const h = img.naturalHeight * sc * k
    ctx.drawImage(img, -w / 2, -h / 2, w, h)
    onApply(c.toDataURL('image/jpeg', 0.86))
  }

  return (
    <Modal open={!!src} onClose={onClose} label="قص الصورة" className="sm:max-w-[440px]">
      <div className="px-5 pb-6 pt-7 sm:px-7">
        <h3 className="text-lg font-semibold">اضبط صورة الفاتورة</h3>
        <p className="mt-1 text-sm text-muted">اسحب الصورة لتحريكها، واستخدم التكبير لإبراز الفاتورة.</p>
        <div
          className="relative mx-auto mt-5 cursor-grab touch-none overflow-hidden rounded-2xl bg-[#efebe4] active:cursor-grabbing"
          style={{ width: FW, height: FH, maxWidth: '100%' }}
          onPointerDown={(e) => {
            ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
            drag.current = { x: e.clientX, y: e.clientY, ox: off.x, oy: off.y }
          }}
          onPointerMove={(e) => {
            if (!drag.current) return
            setOff({ x: drag.current.ox + e.clientX - drag.current.x, y: drag.current.oy + e.clientY - drag.current.y })
          }}
          onPointerUp={() => (drag.current = null)}
        >
          {img && (
            <img
              src={src!}
              alt=""
              draggable={false}
              className="pointer-events-none absolute left-1/2 top-1/2 max-w-none select-none"
              style={{
                width: img.naturalWidth * sc,
                height: img.naturalHeight * sc,
                transform: `translate(-50%, -50%) translate(${off.x}px, ${off.y}px) rotate(${rot}deg)`,
              }}
            />
          )}
          <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-black/10" />
          <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
            {Array.from({ length: 9 }).map((_, i) => <span key={i} className="border border-white/25" />)}
          </div>
        </div>
        <div className="mt-5 flex items-center gap-3">
          <ZoomIn className="size-[18px] text-muted" strokeWidth={1.75} />
          <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(+e.target.value)} className="flex-1 accent-[#325d79]" aria-label="تكبير" />
          <button onClick={() => setRot((r) => (r + 90) % 360)} aria-label="تدوير" className="grid size-10 place-items-center rounded-xl border border-line hover:bg-cream">
            <RotateCw className="size-[18px]" strokeWidth={1.75} />
          </button>
        </div>
        <div className="mt-6 flex gap-2.5">
          <Button className="flex-1" onClick={apply}>تطبيق</Button>
          <Button variant="secondary" onClick={onClose}>إلغاء</Button>
        </div>
      </div>
    </Modal>
  )
}
