// Spoločné diely farebných kresieb moderných strojov: prechody, sklá, displeje, klávesnice, vreteno, kolískový stôl.
export const K = '#14181c'; // čierne detaily
const LINE = '#5f6b77';

// prechody spoločné pre všetky kresby; id majú predponu, aby sa kresby na jednej stránke nemiešali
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
export const paint = (id, extra) =>
  Object.fromEntries(Object.keys({ ...GRADIENTS, ...extra }).map((k) => [k, `url(#${id}-${k})`]));

export function Svg({ id, extra, width = 320, children }) {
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
export const Floor = ({ x, w }) => (
  <>
    <ellipse cx={x + w / 2} cy="167" rx={w / 2 + 12} ry="6" fill="#0a0d10" fillOpacity=".45" stroke="none" />
    <path d={`M${x - 14} 167h${w + 28}`} stroke="#6f7b88" />
  </>
);
// okno: rám, sklo a šikmé odlesky
export const Glass = ({ p, x, y, w, h, r = 3, fill, frame = K }) => (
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
export const Screen = ({ p, x, y, w, h, bar = '#2a5ea8' }) => (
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
export const Keys = ({ x, y, w, n = 2, c = '#c5ced6' }) => (
  <path
    d={Array.from({ length: n }, (_, i) => `M${x} ${y + i * 4}h${w}`).join('')}
    stroke={c}
    strokeWidth="2"
    strokeDasharray="2.4 2"
    strokeLinecap="butt"
  />
);
export const Beacon = ({ x, y }) => (
  <g stroke="none">
    <rect x={x - 1} y={y + 13} width="2" height="8" fill="#98a3ad" />
    <rect x={x - 2.5} y={y} width="5" height="4.5" rx="1" fill="#e2303a" />
    <rect x={x - 2.5} y={y + 4.5} width="5" height="4.5" fill="#f0ab24" />
    <rect x={x - 2.5} y={y + 9} width="5" height="4.5" fill="#35b45c" />
  </g>
);
export const Vents = ({ x, y, w = 16, n = 4, c = '#77828d' }) => (
  <path d={Array.from({ length: n }, (_, i) => `M${x} ${y + i * 3.6}h${w}`).join('')} stroke={c} strokeWidth="1.4" />
);
// vreteno: teleso, nos, upínač a nástroj; y je spodok telesa
export const Spindle = ({ p, x, y, s = 1, tool = '#f2d489' }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-9 0H9l-2 6H-7z" fill={p.mv} />
    <path d="M-5 6H5l-1.5 7h-7z" fill={p.k} />
    <path d="M-1.5 13h3v8L0 23l-1.5-2z" fill={tool} stroke="none" />
  </g>
);
// kolískový stôl 5-osového stroja s obrobkom; x je stred, y horná hrana stola
export const Trunnion = ({ p, x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-34-4h9v10q4 14 25 14T25 6V-4h9V9Q28 30 0 30T-34 9z" fill={p.g} />
    <circle cx="-29.5" cy="0" r="6.5" fill={p.mv} />
    <circle cx="29.5" cy="0" r="6.5" fill={p.mv} />
    <path d="M-20 0h40v5h-40z" fill={p.m} />
    <path d="M-14 2.5h.01M-7 2.5h.01M7 2.5h.01M14 2.5h.01" stroke={K} strokeWidth="1.6" />
    <path d="M-9-8H9v8H-9zM-6-13H5v5H-6z" fill="#b9d3e2" stroke="#6d8798" />
  </g>
);
