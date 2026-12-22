// Schematické kresby moderných strojov do kariet menu (320 × 180): farby a hlavné prvky podľa skutočného stroja.
// Kresby základných strojov (art.jsx, art2.jsx) sú v odtieňoch zelenej cez currentColor.
const W = '#e8ecf0', // biely lak
  G = '#bcc5ce', // tieňovaná biela, sivý plech
  M = '#8d98a4', // kov
  K = '#1b1f24', // čierne diely
  GLASS = '#33414d',
  LINE = '#6f7b88';

const Svg = ({ children }) => (
  <svg viewBox="0 0 320 180" fill="none" stroke={LINE} strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 166h284" />
    {children}
  </svg>
);

// biela kabína na čiernom sokli, červené zvislé pásy a madlá, kolískový stôl za dverami, šikmý ovládací pult
export function HermleArt() {
  const red = '#e1252f';
  return (
    <Svg>
      <path d="M122 36V14h46v22z" fill={G} />
      <path d="M204 34h40v116h-40z" fill={G} />
      <path d="M56 34h148v116H56z" fill={W} />
      <path d="M62 150h176v16H62z" fill={K} />
      <path d="M86 46h84v98H86z" fill={GLASS} />
      <path d="M118 46h20v30h-20z" fill={W} />
      <path d="M123 76h10l-2 12h-6z" fill={M} />
      <path d="M128 88v9" stroke={W} strokeWidth="3" />
      <path d="M94 120c6 16 62 16 68 0v12H94z" fill={M} />
      <path d="M110 112h36v9h-36z" fill={G} />
      <path d="M86 46h20v98H86zM150 46h20v98h-20z" fill={W} />
      <path d="M90 60h12v56H90zM154 60h12v56h-12z" fill={GLASS} stroke="none" />
      <path d="M108 82v26m40-26v26" stroke={red} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M184 34v116" stroke={red} strokeWidth="6" />
      <path d="M76 58a6 6 0 1 0 0 9" stroke={red} strokeWidth="3" />
      <path d="M212 48h24M212 100h24" />
      <path d="M262 132v32m-14 1h28" stroke={M} strokeWidth="5" />
      <path d="m240 88 44-6 4 34-44 6z" fill={K} stroke={red} strokeWidth="2.5" />
      <path d="m246 93 33-4 2 20-33 4z" fill="#dfe9ef" stroke="none" />
      <path d="m242 123 46-6 6 10-48 8z" fill={K} stroke={red} />
    </Svg>
  );
}

// vysoká biela kabína, karmínový sokel a rám presklených dverí, vynášač triesok a pult s červeným rámom
export function RoedersArt() {
  const red = '#a51536';
  return (
    <Svg>
      <path d="M96 40 128 14h120v128H96z" fill={W} />
      <path d="M128 14v26H96" fill={G} />
      <path d="M140 22h20v10h-20zM206 22h20v10h-20z" fill={G} />
      <path d="M112 50h86v92h-86z" fill={GLASS} />
      <path d="M144 50h24v30h-24z" fill={W} />
      <path d="M150 80h12l-3 14h-6z" fill={M} />
      <path d="M156 94v9" stroke={W} strokeWidth="3" />
      <path d="M126 122c4 18 56 18 60 0v14h-60z" fill={M} />
      <path d="M138 114h36v9h-36z" fill={G} />
      <path d="M198 40h50v108h-50z" fill={red} stroke={red} />
      <path d="M206 50h34v86h-34z" fill={GLASS} stroke="none" />
      <path d="M212 56 232 76M212 70l12 12" stroke="#5f7280" />
      <path d="M90 142h166v24H90z" fill={red} stroke={red} />
      <path d="M34 124h54v26H34zM66 124l18-52h12v52z" fill={G} />
      <path d="M34 150h54v8H34z" fill={red} stroke="none" />
      <path d="M50 116v8" stroke={M} strokeWidth="4" />
      <path d="M32 82h38v34H32z" fill={red} stroke={red} />
      <path d="M37 87h28v19H37z" fill="#dfe9ef" stroke="none" />
      <path d="M37 111h28" stroke={W} strokeWidth="2" strokeDasharray="3 2" />
    </Svg>
  );
}

// svetlosivé telo s nádržou, biely stĺp so žlto-modrým štítkom, medená elektróda v dielektriku, počítačový pult
export function OscarArt() {
  return (
    <Svg>
      <path d="M176 60h60v104h-60z" fill={G} />
      <path d="M186 72h40M186 80h40M186 88h40" stroke={M} />
      <path d="M116 12h42l22 46v44h-64z" fill={W} />
      <path d="M117 18h36v8h-36z" fill="#efe33d" stroke="none" />
      <path d="M117 26h36v8h-36z" fill="#2854a0" stroke="none" />
      <path d="M117 34h36v5h-36z" fill="#efe33d" stroke="none" />
      <path d="M52 92h134v72H52z" fill={W} />
      <path d="M66 84h104v44H66z" fill={GLASS} />
      <path d="M67 104h102v23H67z" fill="#3f86b5" fillOpacity=".55" stroke="none" />
      <path d="M118 50h30v36h-30z" fill={K} />
      <path d="M128 86h10v12h-10z" fill={M} />
      <path d="M122 98h22v14h-22z" fill="#c9783c" stroke="#9c5522" />
      <path d="M100 116h66v9h-66z" fill={M} />
      <path d="m126 112 3 4m6-4-2 4m7-4 2 4" stroke="#ffd45c" strokeWidth="2" />
      <path d="M62 140h114M62 152h114" stroke={G} />
      <path d="M262 122v36" stroke={W} strokeWidth="12" />
      <path d="M244 158h36v7h-36z" fill={W} />
      <path d="M236 74h52v38h-52z" fill={K} />
      <path d="M241 79h42v28h-42z" fill="#e6eef3" stroke="none" />
      <path d="M241 79h42v5h-42z" fill="#2854a0" stroke="none" />
      <path d="M232 114h60l4 9h-68z" fill={G} />
    </Svg>
  );
}

// čierna zadná skriňa, biele stĺpy a dvere nádrže s modrým lemom, žltý znak na hlave, mosadzný drôt
export function WireEdmArt() {
  const blue = '#1f5fbf';
  return (
    <Svg>
      <path d="M92 24h162v122H92z" fill={K} />
      <path d="M212 36h32M212 43h32M212 50h32M212 57h32" stroke="#48525d" />
      <path d="M50 40h20v66H50zM190 40h20v66h-20z" fill={W} />
      <path d="M70 48h120v58H70z" fill={GLASS} />
      <path d="M96 14h72v34H96z" fill={W} />
      <path d="M103 21h22v13h-22z" fill="#f3c300" stroke="none" />
      <circle cx="150" cy="30" r="8" fill={K} />
      <circle cx="150" cy="30" r="3" fill="#d8b04a" stroke="none" />
      <path d="M122 48h18v18h-18z" fill={M} />
      <path d="M131 66v32" stroke="#e2b84e" strokeWidth="2.5" />
      <path d="M92 86h78v8H92z" fill={M} />
      <path d="M74 98h112" stroke={blue} strokeWidth="3" />
      <path d="M50 104h160v24H50z" fill={W} />
      <path d="M66 108h128v16H66z" fill="#27313b" stroke={blue} strokeWidth="2.5" />
      <path d="M42 128h176v36h-30l-10-14H82l-10 14H42z" fill={W} />
      <path d="M82 150h96l10 14H72z" fill={K} stroke="none" />
      <path d="M264 128v32m-16 5h32" stroke={M} strokeWidth="4" />
      <path d="M246 76h36v52h-36z" fill={K} />
      <path d="M251 81h26v34h-26z" fill="#dfe9ef" stroke="none" />
      <path d="M251 81h26v7h-26z" fill={blue} stroke="none" />
      <path d="M238 24V10" stroke={M} strokeWidth="3" />
      <path d="M238 12V6" stroke="#2fa34f" strokeWidth="6" />
    </Svg>
  );
}

// biela kabína s červeným čelným stĺpom a pruhmi, zelené ochranné okná, čierny spodok, panel na ramene
export function LaserArt() {
  const red = '#d2232e';
  return (
    <Svg>
      <path d="M262 46h26v112h-26z" fill={K} />
      <path d="M78 34h184v92H78z" fill={W} />
      <path d="M78 126h184v36H78z" fill={K} />
      <path d="M78 34h30v128H78z" fill={red} stroke={red} />
      <path d="M84 46h16" stroke="#f2c230" strokeWidth="5" />
      <path d="M84 55h16" stroke={W} strokeWidth="3" />
      <path d="M118 50h54v34h-54zM182 50h54v34h-54z" fill="#3c5a45" stroke={M} strokeWidth="2.5" />
      <path d="m126 74 16-16m4 20 12-12M190 74l16-16m4 20 12-12" stroke="#6f927a" />
      <path d="M177 34v92" />
      <path d="M168 94v18m18-18v18" stroke={K} strokeWidth="3" strokeLinecap="round" />
      <path d="M108 120h154" stroke={red} strokeWidth="6" />
      <path d="m238 116 24-26v26z" fill={K} stroke="none" />
      <path d="M204 134h58M200 141h62M196 148h66" stroke={red} strokeWidth="3" />
      <path d="m246 104 6-10 6 10z" fill="#f2c230" stroke={K} strokeWidth="1" />
      <path d="M78 44H54" stroke={M} strokeWidth="5" />
      <path d="M28 38h34v66H28z" fill={K} />
      <path d="M33 44h24v24H33z" fill="#8fc0dd" stroke="none" />
      <path d="M34 76h22M34 83h22" stroke={M} strokeWidth="3" strokeDasharray="3 2" />
      <circle cx="51" cy="95" r="4" fill={red} stroke="none" />
      <path d="M120 162h22v5h-22z" fill={red} stroke="none" />
    </Svg>
  );
}

// biely podstavec s čiernou žulovou doskou, čierny ľavý stĺp a priečka, biela pinola so ZEISS modrou, rubínová guľôčka
export function CmmArt() {
  return (
    <Svg>
      <path d="M68 116h150v44H68z" fill={W} />
      <path d="M218 88h30v72h-30z" fill={W} />
      <path d="M74 160h168v6H74z" fill={K} />
      <path d="M62 102h160v14H62z" fill="#2c3238" />
      <path
        d="M76 109h4m14 0h4m14 0h4m14 0h4m14 0h4m14 0h4m14 0h4"
        stroke="#7f8b97"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="m72 102 6-66h14l-4 66z" fill={K} />
      <path d="M224 88V36h20v52z" fill={W} />
      <path d="M74 34h172v16H74z" fill={K} />
      <path d="M84 36v12m6-12v12m6-12v12m6-12v12m6-12v12m6-12v12m72-12v12m6-12v12m6-12v12m6-12v12" stroke="#4c5661" />
      <path d="M134 8h32v54h-32z" fill={W} />
      <path d="M142 16h16v14h-16z" fill="#1a2ba8" stroke="none" />
      <path d="M145 19h10l-9 8h10" stroke={W} />
      <path d="M145 62h10v14h-10z" fill={G} />
      <path d="M150 76v12" stroke={M} strokeWidth="2.5" />
      <circle cx="150" cy="90" r="3.5" fill="#d3142f" stroke="none" />
      <path d="M112 102V92h22v-6h32v16z" fill={M} />
      <path d="M84 128h22v8H84z" fill="#1a2ba8" stroke="none" />
      <path d="M272 134v28" stroke={W} strokeWidth="9" />
      <path d="m256 122 34-6 2 12-34 6z" fill={G} />
      <path d="M266 119v-8m14 6v-8" stroke={K} strokeWidth="4" strokeLinecap="round" />
      <path d="M260 162h24v4h-24z" fill={K} />
    </Svg>
  );
}

// biele skrine po stranách, dvere s prechodom z oranžovej do čiernej, dve vretená s hlavou B, zásobník nástrojov
export function IntegrexArt() {
  const or = '#f0601f';
  return (
    <Svg>
      <defs>
        <linearGradient id="integrex-dvere" x1="0" y1="0" x2="0" y2="1">
          <stop offset=".25" stopColor={or} />
          <stop offset=".85" stopColor={K} />
        </linearGradient>
      </defs>
      <path d="M22 42h38v94H22z" fill={W} />
      <path d="M80 38h122v98H80z" fill="#9aa5af" />
      <path d="M96 38v66m18-66v66m18-66v66m18-66v66m18-66v66m18-66v66" stroke="#808c97" />
      <path d="M80 38h122v7H80z" fill={W} />
      <path d="M130 45h22v24h-22z" fill={W} />
      <circle cx="141" cy="74" r="9" fill={G} />
      <path d="M141 83v10" stroke={K} strokeWidth="3" />
      <path d="M88 88h18v28H88zM178 88h18v28h-18z" fill={M} />
      <path d="M106 96h52v12h-52z" fill="#dfe5ea" />
      <path d="M80 122h122v14H80z" fill={G} />
      <path d="M52 34h32v102H52zM200 34h32v102h-32z" fill="url(#integrex-dvere)" />
      <path d="M62 66h10v44H62zM212 66h10v44h-10z" fill="#d9e1e7" />
      <path d="M232 38h62v98h-62z" fill={W} />
      <path d="M242 52h42v44h-42z" fill={K} />
      <circle cx="263" cy="74" r="16" stroke={M} strokeWidth="5" strokeDasharray="4 3" />
      <circle cx="263" cy="74" r="4" fill={M} stroke="none" />
      <path d="M244 108h38M244 116h38" stroke={G} strokeWidth="2.5" />
      <path d="M22 136h272v30H22z" fill={K} />
      <path d="M22 137h272" stroke={W} />
      <path d="M176 84h24v66h-24z" fill="#0f1215" stroke={M} />
      <path d="M179 89h18v24h-18z" fill={or} stroke="none" />
      <path d="M179 89h18v6h-18z" fill="#8fc0dd" stroke="none" />
      <path d="M180 120h16M180 126h16M180 132h16" stroke={M} strokeWidth="2.5" strokeDasharray="3 2" />
      <circle cx="193" cy="142" r="3.5" fill="#d3142f" stroke="none" />
      <path d="M34 42V24" stroke={M} strokeWidth="3" />
      <path d="M34 14v5" stroke="#d3142f" strokeWidth="6" />
      <path d="M34 20v5" stroke="#e3a21a" strokeWidth="6" />
      <path d="M34 26v5" stroke="#2fa34f" strokeWidth="6" />
    </Svg>
  );
}

// biele bočnice, čierne horné čelo s červenooranžovým znakom, sivý baran s nástrojmi, plech a dva pulty
export function BystronicArt() {
  const or = '#f54c33';
  return (
    <Svg>
      <path d="M246 24h28v132h-28z" fill={G} />
      <path d="M30 24h216v132H30z" fill={W} />
      <path d="M58 24h160v42H58z" fill={K} />
      <path d="M70 32h14v18H70z" fill={or} stroke="none" />
      <path d="M58 66h160v28H58z" fill="#656e77" />
      <path d="M58 72h160" stroke={or} strokeWidth="3.5" />
      <path d="M64 94h148v7l-4 6H68l-4-6z" fill={G} />
      <path d="M58 107h160v12H58z" fill={GLASS} />
      <path d="M64 119h148v-5H64zM58 119h160v37H58z" fill="#59626b" />
      <path d="m84 113 54 5 54-5" stroke="#dfe5ea" strokeWidth="3.5" />
      <path d="M84 132v24m108-24v24" stroke={K} strokeWidth="9" />
      <path d="M76 130h26v5H76zM174 130h26v5h-26z" fill={G} />
      <path d="M40 40v100M236 40v100" stroke={or} strokeWidth="2.5" />
      <path d="M36 156h232v10H36z" fill={K} />
      <path d="M124 166l5-24" stroke={or} strokeWidth="5" />
      <path d="m119 128 20 4-3 12-20-4z" fill={G} />
      <path d="M284 128v34m-14 3h28" stroke={or} strokeWidth="5" />
      <path d="m258 90 44-5 3 36-44 5z" fill={K} />
      <path d="m263 95 34-4 2 25-34 4z" fill="#e6eef3" stroke="none" />
      <path d="m270 110 10-11 11 9" stroke={or} strokeWidth="2.5" />
    </Svg>
  );
}
