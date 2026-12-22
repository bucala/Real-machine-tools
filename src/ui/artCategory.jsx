// Ilustrácia kategórie moderných strojov (banner v hlavnom menu a hlavička ich menu).
import { INTEGREX_COLORS, IntegrexMachine } from './artModern';
import { K, paint, Svg, Glass, Screen, Keys, Vents, Spindle } from './artParts';

// Spoločná ilustrácia kategórie: sústruženie s frézovaním, vysokorýchlostné frézovanie a hĺbiaca elektroerózia.
// Všeobecné stroje bez značiek, farby ladia s kartami: oranžová, karmínová, žlto-modrá s medenou elektródou.
export function PrecisionArt() {
  const extra = {
    ...INTEGREX_COLORS,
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
        <IntegrexMachine p={p} />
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
