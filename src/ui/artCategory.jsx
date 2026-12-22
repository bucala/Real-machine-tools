// Ilustrácia kategórie moderných strojov (banner v hlavnom menu a hlavička ich menu).
const K = '#14181c',
  LINE = '#5f6b77';

// prechody [smer, farby]; id majú predponu, aby nekolidovali s inými kresbami na stránke
const GRADIENTS = {
  w: ['v', '#ffffff', '#eef2f5', '#cbd3da'], // biely lak
  side: ['h', '#c3ccd4', '#a3aeb8', '#87929d'], // bočná stena v tieni
  g: ['v', '#d3dae0', '#aeb8c1', '#8d98a3'], // sivý plech
  m: ['v', '#7b8691', '#e9eef2', '#6b7681'], // kov, vodorovný valec
  mv: ['h', '#77828d', '#f1f4f6', '#6b7681'], // kov, zvislý valec
  k: ['v', '#434c56', '#232a31', '#12161a'], // čierne diely
  in: ['v', '#1c242b', '#3a4650', '#66727d'], // vnútro kabíny
  glass: ['d', '#7f97a6', '#3d4f5c', '#1d272f'], // sklo
  lcd: ['d', '#ffffff', '#dbe7ee', '#a5bccb'], // displej
};
const DIR = { v: { x1: 0, y1: 0, x2: 0, y2: 1 }, h: { x1: 0, y1: 0, x2: 1, y2: 0 }, d: { x1: 0, y1: 0, x2: 1, y2: 1 } };
const paint = (id, extra) =>
  Object.fromEntries(Object.keys({ ...GRADIENTS, ...extra }).map((k) => [k, `url(#${id}-${k})`]));

function Svg({ id, extra, width = 320, children }) {
  return (
    <svg
      viewBox={`0 0 ${width} 180`}
      fill="none"
      stroke={LINE}
      strokeWidth="1.1"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <defs>
        {Object.entries({ ...GRADIENTS, ...extra }).map(([k, [dir, a, b, c]]) => (
          <linearGradient key={k} id={`${id}-${k}`} {...DIR[dir]}>
            <stop offset="0" stopColor={a} />
            <stop offset=".5" stopColor={b} />
            <stop offset="1" stopColor={c} />
          </linearGradient>
        ))}
      </defs>
      {children}
    </svg>
  );
}
// okno: rám, sklo a šikmé odlesky
const Glass = ({ p, x, y, w, h, r = 3, fill, frame = K }) => (
  <>
    <rect x={x} y={y} width={w} height={h} rx={r} fill={fill || p.glass} stroke={frame} strokeWidth="1.8" />
    <path
      d={`M${x + w * 0.2} ${y + h - 3}L${x + w * 0.62} ${y + 3}h${w * 0.16}L${x + w * 0.36} ${y + h - 3}z`}
      fill="#fff"
      fillOpacity=".2"
      stroke="none"
    />
  </>
);
// displej s hlavičkou, riadkami programu a náhľadom
const Screen = ({ p, x, y, w, h, bar = '#2a5ea8' }) => (
  <g stroke="none">
    <rect x={x} y={y} width={w} height={h} rx="1.5" fill={K} />
    <rect x={x + 2} y={y + 2} width={w - 4} height={h - 4} fill={p.lcd} />
    <rect x={x + 2} y={y + 2} width={w - 4} height={h * 0.16} fill={bar} />
    <path
      d={`M${x + 5} ${y + h * 0.42}h${w * 0.32}M${x + 5} ${y + h * 0.58}h${w * 0.24}M${x + 5} ${y + h * 0.74}h${w * 0.3}`}
      stroke="#7a8b99"
      strokeWidth="1.2"
    />
    <rect x={x + w * 0.55} y={y + h * 0.36} width={w * 0.32} height={h * 0.42} rx="1" fill={bar} fillOpacity=".35" />
  </g>
);
const Keys = ({ x, y, w, n = 2, c = '#c5ced6' }) => (
  <path
    d={Array.from({ length: n }, (_, i) => `M${x} ${y + i * 4}h${w}`).join('')}
    stroke={c}
    strokeWidth="2"
    strokeDasharray="2.4 2"
    strokeLinecap="butt"
  />
);
const Beacon = ({ x, y }) => (
  <g stroke="none">
    <rect x={x - 1} y={y + 13} width="2" height="8" fill="#98a3ad" />
    <rect x={x - 2.5} y={y} width="5" height="4.5" rx="1" fill="#e2303a" />
    <rect x={x - 2.5} y={y + 4.5} width="5" height="4.5" fill="#f0ab24" />
    <rect x={x - 2.5} y={y + 9} width="5" height="4.5" fill="#35b45c" />
  </g>
);
const Vents = ({ x, y, w = 16, n = 4, c = '#77828d' }) => (
  <path d={Array.from({ length: n }, (_, i) => `M${x} ${y + i * 3.6}h${w}`).join('')} stroke={c} strokeWidth="1.4" />
);
// vreteno: teleso, nos, upínač a nástroj; y je spodok telesa
const Spindle = ({ p, x, y, s = 1, tool = '#f2d489' }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-9 0H9l-2 6H-7z" fill={p.mv} />
    <path d="M-5 6H5l-1.5 7h-7z" fill={p.k} />
    <path d="M-1.5 13h3v8L0 23l-1.5-2z" fill={tool} stroke="none" />
  </g>
);

// Spoločná ilustrácia kategórie: sústruženie s frézovaním, vysokorýchlostné frézovanie a hĺbiaca elektroerózia.
// Všeobecné stroje bez značiek, farby ladia s kartami: oranžová, karmínová, žlto-modrá s medenou elektródou.
export function PrecisionArt() {
  const or = '#f0601f';
  const extra = {
    door: ['v', '#ff8d42', '#d9430f', '#17191c'],
    fold: ['v', '#dce2e7', '#b3bdc6', '#8f9aa5'],
    wine: ['v', '#d8325a', '#a80f35', '#6d0820'],
    wineh: ['h', '#c41c46', '#a80f35', '#7a0a26'],
    oil: ['v', '#7fc4ea', '#3f8dc0', '#1f5880'],
    cu: ['h', '#8f4a1d', '#f0a56b', '#8a4519'],
    yel: ['v', '#fff06a', '#f1d922', '#c9ae0c'],
  };
  const p = paint('kategoria', extra);
  return (
    <Svg id="kategoria" extra={extra} width={562}>
      <ellipse cx="281" cy="167" rx="273" ry="6" fill="#0a0d10" fillOpacity=".4" stroke="none" />
      <path d="M6 167h550" stroke="#6f7b88" />
      {/* sústružnícko-frézovacie centrum */}
      <g transform="translate(-8 33.4) scale(.8)">
        <Beacon x={34} y={5} />
        <path d="M120 22h26v14h-26z" fill={p.w} />
        <path d="M146 26q14 0 14 10" stroke={K} strokeWidth="3" />
        <path d="M20 40q0-10 10-10h30v110H20z" fill={p.w} />
        <path d="M26 31.5q10-2 32-1.5" stroke={or} strokeWidth="2" />
        <path d="M26 62h22" stroke={or} strokeWidth="3" />
        <path d="M26 68h12" stroke="#97a2ad" strokeWidth="1.5" />
        <Vents x={27} y={114} w={10} n={5} c={K} />
        <path d="M80 34h126v106H80z" fill={p.in} />
        <path d="M80 34h126v12H80z" fill={p.k} />
        <path d="M84 48h118v4H84z" fill={p.w} />
        <path d="M84 52h118v58H84z" fill={p.fold} />
        <path
          d={`M${Array.from({ length: 11 }, (_, i) => `${94 + i * 10} 52v58`).join('M')}`}
          stroke="#7d8893"
          strokeOpacity=".7"
        />
        <path d="M80 122l8-12h112l6 12v18H80z" fill={p.g} />
        <path d="M84 124h118" stroke="#59646f" strokeWidth="3" strokeDasharray="2 1.5" strokeLinecap="butt" />
        <path d="M80 72h22l6 8v30H80z" fill={p.w} />
        <path d="M126 34h20v36h-20z" fill={p.w} />
        <path d="M146 46h6v58h-6z" fill={p.k} />
        <circle cx="136" cy="72" r="11" fill={p.w} />
        <circle cx="136" cy="72" r="5.5" fill={p.k} />
        <path d="M131 82h10v5h-10z" fill={p.mv} />
        <path d="M134.5 87h3v6h-3z" fill="#f2d489" stroke="none" />
        <path d="m128 85-5 7M144 85l3 7" stroke="#4aa3ff" strokeWidth="1.6" />
        <path d="M100 86h9v24h-9z" fill={p.m} />
        <path d="M109 88h5v6h-5zM109 102h5v6h-5z" fill={p.k} />
        <path d="M109 94h50v8h-50z" fill={p.m} />
        <path d="M122 94v8M140 94v8" stroke="#8a95a0" />
        <path d="M178 80h22v30h-22z" fill={p.w} />
        <path d="M170 86h8v24h-8z" fill={p.m} />
        <path d="M54 40q0-12 12-12h18v112H54zM200 28h30v112h-30z" fill={p.door} stroke="#3a1c0f" />
        <path d="M58 40q0-8 9-8h14" stroke="#ffc79a" strokeOpacity=".8" />
        <Glass p={p} x={62} y={74} w={13} h={42} r={1.5} frame="#e9edf0" />
        <Glass p={p} x={209} y={74} w={13} h={42} r={1.5} frame="#e9edf0" />
        <path d="M81 78v26M203.5 78v26" stroke="#e9edf0" strokeWidth="1.8" />
        <path d="M230 28h60q6 0 6 6v106h-66z" fill={p.w} />
        <path d="M230 28h60q5 0 6 5h-66z" fill="#fff" />
        <path d="M238 50h42v48h-42z" fill={K} />
        <path d="M241 53h36v42h-36z" fill={p.glass} stroke="none" />
        <circle cx="259" cy="74" r="14" stroke="#dfe5ea" strokeWidth="5" strokeDasharray="4 1.9" strokeLinecap="butt" />
        <circle cx="259" cy="74" r="8" fill={p.k} />
        <circle cx="259" cy="74" r="3" fill={p.mv} />
        <path d="M250 43h18" stroke="#97a2ad" strokeWidth="1.6" />
        <Vents x={238} y={120} w={12} n={5} c={K} />
        <path d="M278 104h11v14h-11z" fill={p.k} />
        <path d="M281 108h.01M286 108h.01M281 113h.01M286 113h.01" stroke="#35b45c" strokeWidth="2.2" />
        <path d="M296 88h10v5h-10z" fill={p.w} />
        <path d="M20 138h276v27H20z" fill={p.k} />
        <path d="M62 148h120" stroke="#59646f" strokeWidth="2" />
        <path d="M230 138v27" stroke="#e9edf0" />
        <path d="M187 148h4v16h-4zM181 163h16v4h-16z" fill={p.k} />
        <rect x="174" y="78" width="30" height="72" rx="2" fill={p.k} stroke="#87929d" />
        <path d="M177 82h24v13h-24z" fill="#16324a" stroke="none" />
        <circle cx="182" cy="88" r="3" stroke="#35d07a" strokeWidth="1.6" />
        <path d="M188 92v-3m3 3v-6m3 6v-4m3 4v-7" stroke="#6fc1ff" strokeWidth="1.8" strokeLinecap="butt" />
        <path d="M177 96.5h24" stroke={or} strokeWidth="2" />
        <path d="M177 99h24v21h-24z" fill={p.lcd} stroke="none" />
        <path d="M181 104h9M181 108h13M181 112h7" stroke="#7a8b99" />
        <path d="M190 111h8v6h-8z" fill={or} fillOpacity=".8" stroke="none" />
        <Keys x={178} y={126} w={14} n={3} />
        <circle cx="198" cy="127" r="3" fill="#e2303a" stroke="none" />
        <path d="M180 143h.01M186 143h.01M192 143h.01" stroke="#35b45c" strokeWidth="3.5" />
        <circle cx="198.5" cy="142.5" r="3" stroke={or} fill={K} />
      </g>
      <g transform="translate(78)">
        {/* vysokorýchlostná fréza */}
        <path d="M176 32 194 10h104v132H176z" fill={p.w} />
        <path d="M176 32 194 10v132h-18z" fill={p.g} />
        <path d="M208 17h18v11h-18zM268 17h18v11h-18z" stroke="#97a2ad" />
        <path d="M212 21h10M212 24h10M272 21h10M272 24h10" stroke="#97a2ad" />
        <path d="M194 36h104v106H194z" fill={p.w} />
        <path d="M206 42h64v94h-64z" fill={p.in} />
        <path d="M206 42h64l-10 10h-44zM206 136l10-9h44l10 9z" fill="#dfe6eb" fillOpacity=".5" stroke="none" />
        <path d="M212 54h50v9h-50z" fill={p.m} />
        <path d="M224 46h28v32h-28z" fill={p.w} />
        <path d="M230 52h16" stroke="#a80f35" strokeWidth="2" />
        <path d="M230 58v16M246 58v16" stroke="#a9b4be" />
        <Spindle p={p} x={238} y={78} />
        <path d="M212 118h52v7h-52z" fill={p.m} />
        <path d="M218 121.5h.01M228 121.5h.01M238 121.5h.01M248 121.5h.01M258 121.5h.01" stroke={K} strokeWidth="1.8" />
        <path d="M222 125h32v9h-32z" fill={p.g} />
        <path d="M222 110h32v8h-32z" fill="#b9d3e2" stroke="#6d8798" />
        <path d="M228 110q10-9 20 0z" fill="#dceaf2" stroke="#6d8798" />
        <path d="m235 102-7-3M241 102l7-3M234 105l-8 1" stroke="#ffe27a" strokeWidth="1.4" />
        <Glass p={p} x={197} y={54} w={7} h={64} r={2} />
        <path d="M266 34h34q4 0 4 4v104h-38z" fill={p.wineh} stroke="#5d0a1e" />
        <Glass p={p} x={274} y={56} w={22} h={62} frame="#5d0a1e" />
        <path d="M270 74v32" stroke={K} strokeWidth="2.4" />
        <path d="M170 140h140v24q0 3-3 3H173q-3 0-3-3z" fill={p.wine} stroke="#5d0a1e" />
        <path d="M194 140v27" stroke="#6d0820" />
        <Vents x={284} y={151} w={18} n={3} c="#5d0a1e" />
        <path d="M212 154h28" stroke="#f0c9d3" strokeWidth="1.6" />
        <path d="M304 84h8" stroke={K} strokeWidth="4" />
        <path d="M308 66h26v36h-26z" fill={p.wine} stroke="#5d0a1e" />
        <Screen p={p} x={310} y={69} w={22} h={19} bar="#2a4fae" />
        <Keys x={312} y={92} w={18} />
        <path d="M306 102h30l3 7h-36z" fill={p.wineh} stroke="#5d0a1e" />
        {/* hĺbiaca elektroerózia */}
        <path d="M350 160h112v7H350z" fill={p.k} />
        <path d="m428 48 24 26v30h-24z" fill={p.side} />
        <path d="M426 66q16-8 24 10" stroke={K} strokeWidth="3" />
        <path d="M430 76h32v84h-32z" fill={p.w} />
        <path d="M434 82h24v70h-24z" stroke="#a5b0ba" />
        <Vents x={438} y={132} w={16} n={5} />
        <path d="M390 6h30v62h-30z" fill={p.w} />
        <path d="m420 6 12 4v60l-12-2z" fill={p.side} />
        <path d="M390 6h30v6l-30 8z" fill={p.yel} stroke="none" />
        <path d="m390 24 30-8v7l-30 8z" fill="#2459b5" stroke="none" />
        <path d="m390 34 30-8v5l-30 8z" fill={p.yel} stroke="none" />
        <path d="M390 6h30v62h-30z" />
        <path d="M352 82h14v34h-14zM366 86h64v28h-64z" fill={p.w} />
        <path d="M367 87h63v27h-63z" fill={p.in} />
        <path d="M392 68h32v16h-32z" fill={p.k} />
        <path d="M394 72h28M394 76h28M394 80h28" stroke="#59646f" />
        <path d="M399 84h18v5h-18z" fill={p.mv} />
        <path d="M401 89h14v13h-14z" fill={p.cu} stroke="#7a3c14" />
        <path d="M380 104h48v8h-48z" fill={p.m} />
        <path d="M367 98h63v16h-63z" fill={p.oil} fillOpacity=".6" stroke="none" />
        <path d="M367 98q7-2.5 14 0t14 0 14 0 21 0" stroke="#c8ecff" />
        <path d="m402 102-4 4m8-4-1 4m6-4 1 4m3-4 4 4" stroke="#ffe27a" strokeWidth="1.8" />
        <path d="M352 114h78v46h-78z" fill={p.w} />
        <path d="M362 122h58v30h-58z" stroke="#b2bcc5" />
        <path d="M366 127h12v3h-12z" fill="#2459b5" stroke="none" />
        <path d="M452 126h8v36h-8z" fill={p.w} />
        <path d="M444 162h24v5h-24z" fill={p.k} />
        <path d="M440 84h34v32h-34z" fill={p.k} />
        <Screen p={p} x={442} y={86} w={30} h={27} bar="#2459b5" />
        <path d="M438 117h38l2 9h-42z" fill={p.w} />
        <Keys x={441} y={120} w={24} c="#3b444d" />
        <circle cx="471" cy="121" r="2" fill="#e2303a" stroke="none" />
      </g>
    </Svg>
  );
}
