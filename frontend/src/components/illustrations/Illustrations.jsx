// Vector illustrations for the marketing pages. Flat fills from the palette, petrol outlines,
// receipt-slip motifs. Animations live in CSS and only run once the drawing is in view
// (.is-inview, see useInView), and never with reduced motion. Drawings with a reading direction
// are mirrored in English; their text is counter-flipped so it stays readable.
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n/I18nProvider.jsx';

const C = {
  ink: '#0f3a4d',
  copper: '#a0562a',
  copperSoft: '#e3a77c',
  slip: '#fcfcfa',
  sand: '#efe2cc',
  sandDeep: '#dcc3a0',
  sage: '#d6e5dc',
  sageDeep: '#5e9479',
  mist: '#d8e7ed',
  mistDeep: '#9fc3d2',
  rule: '#b9c6c6',
};

export function useInView(options = { threshold: 0.35 }) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || inView) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setInView(true);
        observer.disconnect();
      }
    }, options);
    observer.observe(node);
    return () => observer.disconnect();
  }, [inView]); // eslint-disable-line react-hooks/exhaustive-deps
  return [ref, inView];
}

// Receipt outline with torn (zigzag) top and bottom edges.
function slipPath(x, y, w, h, tooth = 5) {
  const teeth = Math.max(2, Math.round(w / (tooth * 2.2)));
  const step = w / teeth;
  let d = `M${x} ${y + tooth}`;
  for (let i = 0; i < teeth; i += 1) d += ` L${x + step * i + step / 2} ${y} L${x + step * (i + 1)} ${y + tooth}`;
  d += ` L${x + w} ${y + h - tooth}`;
  for (let i = teeth; i > 0; i -= 1) d += ` L${x + step * i - step / 2} ${y + h} L${x + step * (i - 1)} ${y + h - tooth}`;
  return `${d} Z`;
}

const stroke = { stroke: C.ink, strokeWidth: 1.6, strokeLinejoin: 'round', strokeLinecap: 'round' };

// Mirror a drawing of width `w` for left-to-right reading; Upright keeps text inside it readable.
const mirror = (ltr, w) => (ltr ? `matrix(-1 0 0 1 ${w} 0)` : undefined);
const upright = (ltr, x) => (ltr ? `matrix(-1 0 0 1 ${2 * x} 0)` : undefined);

function UtilityStatement({ transform }) {
  return (
    <g transform={transform}>
      <rect x="4" y="4" width="64" height="82" rx="3" fill={C.ink} opacity=".14" />
      <path d="M0 0h51l13 13v69H0z" fill={C.slip} {...stroke} />
      <path d="M51 0v13h13" fill={C.mist} {...stroke} />
      <path d="M13 7l-5 8h5l-4 8" fill="none" stroke={C.copper} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M21 11h24m-24 6h16M8 27h48" stroke={C.ink} strokeWidth="1.2" />
      <rect x="8" y="32" width="48" height="25" fill={C.mist} stroke={C.rule} />
      <path d="M8 39h48m-48 6h48m-48 6h48m-16-19v25" stroke={C.rule} strokeWidth=".8" />
      <path d="M12 36h17m15 0h8m-40 6h20m12 0h8m-40 6h14m18 0h8m-40 6h20m12 0h8" stroke={C.ink} strokeWidth=".8" opacity=".65" />
      <path d="M8 63h48m-48 5h20m-20 5h20m12-5h16m-16 5h16" stroke={C.ink} strokeWidth="1.2" />
    </g>
  );
}

/* ---------- Journey spots ---------- */

function DeckSpot() {
  return (
    <svg viewBox="0 0 200 140" aria-hidden="true">
      <rect x="19" y="17" width="162" height="106" rx="47" fill={C.mist} />
      <ellipse cx="101" cy="122" rx="46" ry="6" fill={C.ink} opacity=".12" />
      <g transform="rotate(-10 100 72)"><path d={slipPath(64, 22, 72, 100)} fill={C.mistDeep} {...stroke} /></g>
      <g transform="rotate(6 100 72)"><path d={slipPath(64, 22, 72, 100)} fill={C.sand} {...stroke} /></g>
      <g className="ill-bob">
        <path d={slipPath(64, 20, 72, 102)} fill={C.slip} {...stroke} />
        <rect x="74" y="36" width="30" height="4" rx="2" fill={C.ink} />
        <rect x="74" y="48" width="52" height="3" rx="1.5" fill={C.rule} />
        <rect x="74" y="57" width="44" height="3" rx="1.5" fill={C.rule} />
        <path d="M74 65h52m-40-17v17m23-17v17" fill="none" stroke={C.rule} strokeWidth=".8" />
        <line x1="74" y1="74" x2="126" y2="74" stroke={C.ink} strokeWidth="1.6" />
        <rect x="74" y="82" width="52" height="13" rx="2" fill={C.mist} />
        <text x="80" y="92" fontFamily="Handjet, monospace" fontSize="11" fill={C.ink} direction="ltr">42.80</text>
        <path d="M75 105v6m4-6v6m6-6v6m3-6v6m5-6v6m6-6v6m3-6v6m5-6v6m4-6v6m6-6v6m4-6v6" stroke={C.ink} />
      </g>
      <path d="M38 53h15m-22 10h21m-13 10h12" stroke={C.mistDeep} strokeWidth="2" strokeLinecap="round" />
      <path className="ill-dash" d="M144 46 C 168 40, 178 58, 170 80" fill="none" stroke={C.copper} strokeWidth="2.2" strokeDasharray="4 5" strokeLinecap="round" />
      <path d="M163 74 L170 82 L177 73" fill="none" stroke={C.copper} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function StorySpot() {
  return (
    <svg viewBox="0 0 200 140" aria-hidden="true">
      <rect x="19" y="17" width="162" height="106" rx="47" fill={C.sage} />
      <g transform="rotate(-8 74 67)">
        <rect x="39" y="26" width="76" height="92" rx="5" fill={C.ink} opacity=".12" />
        <rect x="36" y="22" width="76" height="92" rx="5" fill={C.slip} {...stroke} />
        <rect x="43" y="29" width="62" height="28" rx="2" fill={C.mist} />
        <path d="M57 34h27l7 7v11H57z M84 34v7h7 M62 44h16m-16 4h22" fill="none" stroke={C.ink} strokeWidth="1" strokeLinejoin="round" />
        <path d="M45 67h44m-44 7h37m-37 7h32m-32 17h22" stroke={C.rule} strokeWidth="1.6" strokeLinecap="round" />
      </g>
      <rect x="72" y="52" width="94" height="71" rx="5" fill={C.ink} opacity=".13" />
      <rect x="68" y="47" width="94" height="71" rx="5" fill={C.slip} {...stroke} />
      <path d="M74 47h82a6 6 0 0 1 6 6v4H68v-4a6 6 0 0 1 6-6z" fill={C.sageDeep} />
      <path d="M80 69h20m-20 6h13" stroke={C.ink} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M80 85h68m-68 7h61m-61 7h68m-68 7h41" stroke={C.rule} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M142 67h8v7h-8zm-5 0h-8v7h8z" fill={C.copper} opacity=".7" />
    </svg>
  );
}

function CopySpot() {
  return (
    <svg viewBox="0 0 200 140" aria-hidden="true">
      <rect x="19" y="17" width="162" height="106" rx="47" fill={C.sand} />
      <rect x="30" y="54" width="122" height="44" rx="6" fill={C.ink} opacity=".12" />
      <rect x="26" y="50" width="122" height="44" rx="6" fill={C.slip} {...stroke} />
      <circle cx="26" cy="72" r="6" fill={C.sand} stroke={C.ink} strokeWidth="1.6" />
      <circle cx="148" cy="72" r="6" fill={C.sand} stroke={C.ink} strokeWidth="1.6" />
      <path d="M40 61h18m-18 25h93" stroke={C.rule} strokeWidth="1" strokeDasharray="2 2" />
      <text x="87" y="80" textAnchor="middle" fontFamily="Handjet, monospace" fontSize="22" fill={C.ink} direction="ltr">1234 5678</text>
      <g className="ill-pop">
        <rect x="150" y="38" width="20" height="24" rx="4" fill={C.slip} {...stroke} />
        <rect x="158" y="46" width="20" height="24" rx="4" fill={C.copper} stroke={C.ink} strokeWidth="1.6" />
        <path d="M163 58 l3 3 l6 -7" fill="none" stroke={C.slip} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path d="M34 71v-4h7m92 0h7v4m-106 9v4h7m92 0h7v-4" fill="none" stroke={C.copper} strokeWidth="1" opacity=".75" />
    </svg>
  );
}

function PaySpot({ ltr }) {
  return (
    <svg viewBox="0 0 200 140" aria-hidden="true">
      <rect x="19" y="17" width="162" height="106" rx="47" fill={C.mist} />
      <g transform={mirror(ltr, 200)}>
        <rect x="112" y="22" width="56" height="100" rx="10" fill={C.ink} />
        <rect x="117" y="31" width="46" height="80" rx="4" fill={C.slip} />
        <path d="M135 27h10m-16 79h22" stroke={C.rule} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M122 38h36m-36 39h36" stroke={C.rule} strokeWidth=".8" />
        <circle cx="140" cy="60" r="12" fill={C.sage} stroke={C.sageDeep} strokeWidth="1.6" />
        <path d="M134 60 l4 4 l8 -9" fill="none" stroke={C.sageDeep} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="124" y="82" width="32" height="3" rx="1.5" fill={C.rule} />
        <rect x="128" y="90" width="24" height="3" rx="1.5" fill={C.rule} />
        <path className="ill-dash" d="M106 72 L72 72" stroke={C.copper} strokeWidth="2.2" strokeDasharray="4 5" strokeLinecap="round" />
        <g transform="rotate(-11 91 56)">
          <path d={slipPath(82, 45, 18, 23, 2)} fill={C.sand} stroke={C.ink} strokeWidth="1.2" />
          <path d="M86 52h10m-10 4h7m-7 4h9" stroke={C.copper} strokeWidth="1.2" strokeLinecap="round" />
        </g>
        <path d="M78 66 L71 72 L78 78" fill="none" stroke={C.copper} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <UtilityStatement transform="translate(27 49) scale(.63)" />
      </g>
    </svg>
  );
}

function UploadSpot() {
  return (
    <svg viewBox="0 0 200 140" aria-hidden="true">
      <rect x="30" y="16" width="140" height="112" rx="56" fill={C.sand} />
      <rect x="72" y="18" width="56" height="104" rx="10" fill={C.ink} />
      <rect x="77" y="28" width="46" height="84" rx="4" fill={C.mist} />
      <g className="ill-bob">
        <path d={slipPath(86, 40, 28, 56, 3)} fill={C.slip} stroke={C.ink} strokeWidth="1.2" />
        <rect x="91" y="50" width="14" height="3" rx="1.5" fill={C.ink} />
        <rect x="91" y="58" width="18" height="2" rx="1" fill={C.rule} />
        <rect x="91" y="76" width="16" height="5" rx="1" fill={C.ink} />
      </g>
      {[[80, 34, 1, 1], [120, 34, -1, 1], [80, 106, 1, -1], [120, 106, -1, -1]].map(([x, y, sx, sy]) => (
        <path key={`${x}-${y}`} d={`M${x} ${y + sy * 8} L${x} ${y} L${x + sx * 8} ${y}`} fill="none" stroke={C.copper} strokeWidth="2" strokeLinecap="round" />
      ))}
      <circle cx="152" cy="40" r="15" fill={C.copper} />
      <path className="ill-pop" d="M152 47 L152 33 M146 39 L152 33 L158 39" fill="none" stroke={C.slip} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function FormSpot() {
  return (
    <svg viewBox="0 0 200 140" aria-hidden="true">
      <circle cx="100" cy="72" r="58" fill={C.sage} />
      <rect x="46" y="26" width="108" height="92" rx="8" fill={C.slip} {...stroke} />
      {[38, 62, 86].map((y, index) => (
        <g key={y}>
          <rect x="56" y={y} width="34" height="3" rx="1.5" fill={C.rule} />
          <rect x="56" y={y + 7} width="88" height="12" rx="3" fill={index === 1 ? C.mist : C.slip} stroke={index === 1 ? C.ink : C.rule} strokeWidth="1.4" />
        </g>
      ))}
      <text x="62" y="78" fontFamily="Handjet, monospace" fontSize="11" fill={C.ink} direction="ltr">42.80</text>
      <rect className="ill-blink" x="88" y="70" width="1.6" height="10" fill={C.copper} />
    </svg>
  );
}

function ReviewSpot({ label }) {
  return (
    <svg viewBox="0 0 200 140" aria-hidden="true">
      <rect x="22" y="14" width="156" height="116" rx="58" fill={C.mist} />
      <rect x="62" y="22" width="76" height="100" rx="6" fill={C.slip} {...stroke} />
      <rect x="84" y="16" width="32" height="12" rx="4" fill={C.ink} />
      {[44, 60, 76].map((y) => (
        <g key={y}>
          <path d={`M72 ${y} l3 3 l6 -7`} fill="none" stroke={C.sageDeep} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="88" y={y - 3} width="38" height="3" rx="1.5" fill={C.rule} />
        </g>
      ))}
      <g className="ill-stamp" transform="rotate(-12 116 100)">
        <rect x="88" y="88" width="62" height="26" rx="4" fill="none" stroke={C.copper} strokeWidth="2.4" />
        <text x="119" y="106" textAnchor="middle" fontFamily="Reem Kufi, sans-serif" fontWeight="700" fontSize="12" fill={C.copper}>{label}</text>
      </g>
    </svg>
  );
}

export function JourneySpot({ kind }) {
  const { isRtl, tx } = useI18n();
  switch (kind) {
    case 'deck': return <DeckSpot />;
    case 'story': return <StorySpot />;
    case 'copy': return <CopySpot />;
    case 'pay': return <PaySpot ltr={!isRtl} />;
    case 'upload': return <UploadSpot />;
    case 'form': return <FormSpot />;
    case 'review': return <ReviewSpot label={tx({ ar: 'منشورة', en: 'Published' })} />;
    default: return null;
  }
}

/* ---------- Money flow (Home: where the money goes) ---------- */

export function MoneyFlow() {
  const { isRtl, tx } = useI18n();
  const ltr = !isRtl;
  const [ref, inView] = useInView();
  return (
    <figure ref={ref} className={`money-flow${inView ? ' is-inview' : ''}`}>
      <svg viewBox="0 0 640 300" role="img" aria-labelledby="money-flow-title">
        <title id="money-flow-title">
          {tx({ ar: 'المال يذهب منك إلى الجهة المصدرة عبر تطبيق البنك، وأبشر يعطيك معلومات الفاتورة فقط.', en: 'Money goes from you to the biller through your bank app. Absher only gives you the bill details.' })}
        </title>
        <g transform={mirror(ltr, 640)}>
          <rect x="505" y="115" width="81" height="132" rx="13" fill={C.ink} opacity=".14" />
          <rect x="500" y="110" width="81" height="132" rx="13" fill={C.ink} />
          <rect x="506" y="117" width="69" height="117" rx="8" fill={C.slip} />
          <path d="M532 122h17m-17 106h17" stroke={C.rule} strokeWidth="1.7" strokeLinecap="round" />
          <rect x="512" y="131" width="57" height="32" rx="3" fill={C.mist} />
          <path d="M524 137h24l7 7v13h-31z M548 137v7h7 M529 147h19m-19 5h14" fill="none" stroke={C.ink} strokeWidth="1" strokeLinejoin="round" />
          <path d="M514 172h41m-41 7h29m-29 36h38" stroke={C.rule} strokeWidth="1.4" strokeLinecap="round" />
          <rect x="458" y="184" width="110" height="27" rx="4" fill={C.ink} opacity=".14" />
          <rect x="455" y="181" width="110" height="27" rx="4" fill={C.slip} stroke={C.ink} strokeWidth="1.25" />
          <g transform={upright(ltr, 510)} textAnchor="middle" fill={C.ink}>
            <text x="496" y="199" fontFamily="Readex Pro, sans-serif" fontSize="12" fontWeight="600" direction="ltr">••• 4729</text>
            <rect x="530" y="190" width="10" height="10" rx="1.5" fill="none" stroke={C.ink} strokeWidth="1.4" />
            <path d="M533 188h9v9" fill="none" stroke={C.ink} strokeWidth="1.4" strokeLinecap="round" />
          </g>

          <rect x="268" y="131" width="116" height="112" rx="9" fill={C.ink} opacity=".13" />
          <rect x="262" y="126" width="116" height="112" rx="8" fill={C.slip} {...stroke} />
          <path d="M263 148v-14a7 7 0 0 1 7-7h100a7 7 0 0 1 7 7v14z" fill={C.ink} />
          <g transform={upright(ltr, 320)} textAnchor="middle">
            <text x="320" y="142" fontFamily="Readex Pro, sans-serif" fontSize="10" fill={C.slip}>{tx({ ar: 'دفع فاتورة', en: 'Bill payment' })}</text>
            <text x="320" y="186" fontFamily="Readex Pro, sans-serif" fontSize="16" fontWeight="700" fill={C.ink} direction="ltr">{tx({ ar: '42.80 د.أ', en: '42.80 JOD' })}</text>
            <rect x="274" y="200" width="92" height="24" rx="4" fill={C.sage} stroke={C.sageDeep} />
            <text x="320" y="216" fontFamily="Readex Pro, sans-serif" fontSize="10" fontWeight="600" fill={C.ink}>{tx({ ar: 'تأكيد الدفع', en: 'Confirm payment' })}</text>
          </g>
          <path d="M274 160h22m44 0h26m-92 32h92" stroke={C.rule} strokeWidth="1.4" strokeLinecap="round" />

          <UtilityStatement transform="translate(48 113) rotate(-6 32 41) scale(1.3)" />
          <g transform="translate(89 157) rotate(8 27 40)">
            <path d={slipPath(4, 4, 53, 75, 3)} fill={C.ink} opacity=".15" />
            <path d={slipPath(0, 0, 53, 75, 3)} fill={C.slip} {...stroke} />
            <circle cx="26.5" cy="23" r="10" fill={C.sage} stroke={C.sageDeep} />
            <path d="M22 23l3 3 6-7" fill="none" stroke={C.sageDeep} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M9 40h35m-35 13h35m-35 9h24" stroke={C.rule} strokeWidth="1.2" />
            <path d="M10 46h11m10 0h12" stroke={C.ink} strokeWidth="1.2" />
          </g>

          <path d="M453 194H421l-12-10h-25" fill="none" stroke={C.ink} strokeWidth="1.6" strokeDasharray="4 5" strokeLinecap="round" />
          <path d="M256 184 L150 184" fill="none" stroke={C.ink} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M392 176 L382 184 L392 192 M164 176 L152 184 L164 192" fill="none" stroke={C.ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <g className="money-coin">
            <circle r="11" fill={C.copper} stroke={C.ink} strokeWidth="1.6" />
            <circle r="6" fill="none" stroke={C.copperSoft} strokeWidth="1.6" />
          </g>
        </g>
      </svg>
      <figcaption className="money-flow-labels">
        <span><b>{tx({ ar: 'أنت', en: 'You' })}</b>{tx({ ar: 'تنسخ رقم الفاتورة من أبشر', en: 'copy the bill number from Absher' })}</span>
        <span><b>{tx({ ar: 'قناة الدفع', en: 'Payment channel' })}</b>{tx({ ar: 'تطبيق البنك أو المحفظة أو إي فواتيركم', en: 'your bank, wallet or eFAWATEERcom' })}</span>
        <span><b>{tx({ ar: 'الجهة المصدرة', en: 'The biller' })}</b>{tx({ ar: 'تستلم المبلغ مباشرة على الفاتورة', en: 'receives the payment against the bill' })}</span>
      </figcaption>
    </figure>
  );
}

/* ---------- Reports: a reported bill moves to the end ---------- */

export function ReportsQueue() {
  const { isRtl, tx } = useI18n();
  const ltr = !isRtl;
  const [ref, inView] = useInView();
  return (
    <svg
      ref={ref}
      className={`reports-queue${inView ? ' is-inview' : ''}`}
      viewBox="0 0 320 250"
      role="img"
      aria-label={tx({ ar: 'الفاتورة المُبلغ عنها تنتقل من أول القائمة إلى آخرها، ولا تُحذف.', en: 'A reported bill moves from the top of the list to the end. It isn’t deleted.' })}
    >
      <g transform={mirror(ltr, 320)}>
        <rect className="rq-ghost" x="76" y="-22" width="200" height="38" rx="6" fill="none" stroke={C.copper} strokeWidth="1.6" strokeDasharray="5 5" opacity="0" />
        {[26, 74, 122].map((y, index) => (
          <g key={y} className="rq-row">
            <path d={slipPath(76, y, 200, 38, 4)} fill={C.slip} {...stroke} />
            <g transform={upright(ltr, 262)}>
              <text x="262" y={y + 25} textAnchor={ltr ? 'start' : 'end'} direction="ltr" fontFamily="Handjet, monospace" fontSize="17" fill={C.rule}>{`0${index + 1}`}</text>
            </g>
            <rect x="140" y={y + 13} width="84" height="5" rx="2.5" fill={C.ink} />
            <rect x="160" y={y + 23} width="64" height="3" rx="1.5" fill={C.rule} />
            <rect x="92" y={y + 14} width="34" height="10" rx="2" fill={C.mistDeep} />
          </g>
        ))}
        <g className="rq-flagged">
          <path d={slipPath(76, 186, 200, 38, 4)} fill={C.sand} {...stroke} />
          <rect x="140" y="199" width="84" height="5" rx="2.5" fill={C.ink} opacity="0.55" />
          <rect x="160" y="209" width="64" height="3" rx="1.5" fill={C.sandDeep} />
          <path d="M220 212l12 9" stroke={C.ink} strokeWidth="4" strokeLinecap="round" />
          <circle cx="211" cy="205" r="11" fill={C.mist} fillOpacity="0.66" {...stroke} />
          <path d="M206 201h10m-10 5h8" stroke={C.copper} strokeWidth="1.4" strokeLinecap="round" />
          <g transform="translate(98 196)">
            <line x1="0" y1="0" x2="0" y2="20" stroke={C.ink} strokeWidth="2" strokeLinecap="round" />
            <path className="rq-flag" d="M0 1 L16 5 L0 11 Z" fill={C.copper} />
          </g>
        </g>
        <path className="ill-dash" d="M282 18 C 318 60, 318 168, 284 204" fill="none" stroke={C.copper} strokeWidth="2.2" strokeDasharray="5 6" strokeLinecap="round" />
        <path d="M292 200 L283 206 L287 195" fill="none" stroke={C.copper} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/* ---------- Privacy: what to cover before uploading ---------- */

const PRIVACY_ROWS = [
  { label: { ar: 'الجهة المصدرة', en: 'Biller' }, keep: true },
  { label: { ar: 'الاسم الكامل', en: 'Full name' }, keep: false },
  { label: { ar: 'الرقم الوطني', en: 'National ID' }, keep: false },
  { label: { ar: 'رقم الفاتورة', en: 'Bill number' }, keep: true },
  { label: { ar: 'العنوان والهاتف', en: 'Address, phone' }, keep: false },
  { label: { ar: 'المبلغ المستحق', en: 'Amount due' }, keep: true },
];

export function PrivacyDoc() {
  const { isRtl, tx } = useI18n();
  const ltr = !isRtl;
  const [ref, inView] = useInView();
  return (
    <svg
      ref={ref}
      className={`privacy-doc${inView ? ' is-inview' : ''}`}
      viewBox="0 0 300 360"
      role="img"
      aria-label={tx({ ar: 'فاتورة غُطّي فيها الاسم والرقم الوطني والعنوان، وبقيت الجهة ورقم الفاتورة والمبلغ ظاهرة.', en: 'A bill with the name, national ID and address covered, and the biller, bill number and amount left visible.' })}
    >
      <g transform={mirror(ltr, 300)}>
        <path d={slipPath(20, 10, 260, 340, 6)} fill={C.slip} {...stroke} />
        <rect x="150" y="34" width="106" height="8" rx="4" fill={C.ink} />
        <rect x="186" y="48" width="70" height="4" rx="2" fill={C.rule} />
        <line x1="44" y1="68" x2="256" y2="68" stroke={C.rule} strokeWidth="1.4" strokeDasharray="3 4" />
        {PRIVACY_ROWS.map((row, index) => {
          const y = 84 + index * 40;
          return (
            <g key={row.label.en}>
              {row.keep && <rect x="36" y={y - 4} width="228" height="32" rx="6" fill={C.sage} />}
              <g transform={upright(ltr, 252)}>
                <text x="252" y={y + 16} textAnchor="start" direction={ltr ? 'ltr' : 'rtl'} fontFamily="Readex Pro, sans-serif" fontSize="12" fontWeight="600" fill={C.ink}>{tx(row.label)}</text>
              </g>
              <rect x="52" y={y + 8} width="96" height="8" rx="2" fill={row.keep ? C.ink : C.rule} />
              {row.keep ? (
                <path d="M40 90 l4 4 l7 -8" transform={`translate(0 ${y - 78})`} fill="none" stroke={C.sageDeep} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              ) : (
                <rect className="redact" style={{ animationDelay: `${0.25 + index * 0.18}s` }} x="44" y={y + 2} width="112" height="20" rx="3" fill={C.ink} />
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/* ---------- Bill owner: photographing a bill ---------- */

export function OwnerPhone() {
  return (
    <svg className="owner-phone" viewBox="0 0 260 300" aria-hidden="true">
      <circle cx="130" cy="156" r="118" fill="#173f53" />
      <ellipse cx="133" cy="277" rx="73" ry="9" fill="#08212c" opacity=".38" />
      <path d="M64 75v21m0 8v16m132-40v35" stroke={C.mistDeep} strokeWidth="2" strokeLinecap="round" />
      <rect x="66" y="22" width="128" height="256" rx="20" fill="#08212c" stroke={C.mistDeep} strokeWidth="1.6" />
      <path d="M120 32h20" stroke={C.mistDeep} strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="149" cy="32" r="1.7" fill={C.mistDeep} />
      <rect x="76" y="40" width="108" height="196" rx="8" fill={C.mist} />
      <path d="M77 84l104 105v37H77z" fill={C.ink} opacity=".08" />
      <path d="M84 109h92m-92 57h92m-61-114v172m31-172v172" stroke={C.ink} strokeWidth=".8" opacity=".13" />
      <path d="M170 46h7v4h-7zm7 1h1v2h-1M83 49h2m2 0h2m2 0h2" fill="none" stroke={C.ink} strokeWidth=".8" />
      <g className="ill-bob">
        <path d={slipPath(96, 66, 68, 130, 4)} fill={C.slip} stroke={C.ink} strokeWidth="1.4" />
        <rect x="106" y="82" width="30" height="5" rx="2.5" fill={C.ink} />
        <rect x="106" y="96" width="48" height="3" rx="1.5" fill={C.rule} />
        <rect x="106" y="105" width="40" height="3" rx="1.5" fill={C.rule} />
        <path d="M106 114h48m-48 5h48m-48 5h48m-14-10v10" stroke={C.rule} strokeWidth="1" />
        <rect x="106" y="130" width="48" height="10" rx="2" fill={C.ink} />
        <path d="M109 145h24m-24 5h31" stroke={C.rule} strokeWidth="1" />
        <rect x="106" y="156" width="48" height="18" rx="2" fill={C.sand} />
        <path d="M106 180h48m-48 5h24m14 0h10" stroke={C.rule} strokeWidth=".9" />
        <path d="M110 160v10m3-10v10m4-10v10m5-10v10m3-10v10m5-10v10m3-10v10m4-10v10m5-10v10m3-10v10m5-10v10" stroke={C.ink} strokeWidth="1.3" />
      </g>
      {[[84, 52, 1, 1], [176, 52, -1, 1], [84, 224, 1, -1], [176, 224, -1, -1]].map(([x, y, sx, sy]) => (
        <path key={`${x}-${y}`} d={`M${x} ${y + sy * 16} L${x} ${y} L${x + sx * 16} ${y}`} fill="none" stroke={C.copperSoft} strokeWidth="3" strokeLinecap="round" />
      ))}
      <rect x="87" y="250" width="13" height="12" rx="2" fill={C.mistDeep} opacity=".6" />
      <circle cx="130" cy="256" r="12" fill="none" stroke={C.slip} strokeWidth="1.5" />
      <circle cx="130" cy="256" r="8.5" fill={C.slip} />
      <path d="M158 254a6 6 0 1 1 1 6m-1-6v4h4" fill="none" stroke={C.mistDeep} strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
