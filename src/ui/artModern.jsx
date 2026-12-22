// Schematické kresby moderných strojov do kariet menu (320 × 180): farby, tvary a hlavné prvky podľa skutočného stroja.
// Kresby základných strojov (artClassic.jsx) sú v odtieňoch zelenej.
import { K, paint, Svg, Floor, Glass, Screen, Keys, Beacon, Vents, Spindle, Trunnion } from './artParts';

// biela kabína na čiernom sokli, červené zvislé pásy a madlá, kolískový stôl za dverami, šikmý ovládací pult
export function HermleArt() {
  const extra = { red: ['v', '#ff5a5f', '#e1252f', '#a5141d'] };
  const p = paint('hermle', extra);
  return (
    <Svg id="hermle" extra={extra}>
      <Floor x={46} w={226} />
      <path d="M216 56h44v96h-44z" fill={p.side} />
      <path d="M223 66h30v36h-30zM223 108h30v34h-30z" stroke="#7a8691" />
      <path d="M104 22h38V12h-38z" fill={p.g} />
      <path d="M96 4h54v11H96z" fill={p.w} />
      <path d="M150 12q14 0 14 18" stroke={K} strokeWidth="4" />
      <path d="m194 28 40 8v112l-40 9z" fill={p.side} />
      <path d="m202 62 16-14v44l-16 4z" fill={p.glass} stroke={K} />
      <path d="M194 97l40-3" stroke="#7a8691" />
      <path d="M52 148h142v18H52zM194 157l40-9v13l-40 5z" fill={p.k} />
      <path d="M48 32q0-6 6-6h140v122H48z" fill={p.w} />
      <path d="M80 36h78v104H80z" fill={p.in} />
      <path d="M80 36h78l-14 12H94zM80 140l14-10h50l14 10z" fill="#8c98a3" fillOpacity=".5" stroke="none" />
      <path d="M104 36h30v32h-30z" fill={p.w} />
      <path d="M109 40v24M129 40v24" stroke="#a9b4be" />
      <Spindle p={p} x={119} y={68} s={0.95} />
      <Trunnion p={p} x={119} y={108} s={0.88} />
      <path d="M62 30h24v112l-7 9H62zM152 30h26v121h-18l-8-9z" fill={p.w} />
      <Glass p={p} x={66} y={56} w={14} h={64} />
      <Glass p={p} x={158} y={56} w={14} h={64} />
      <path d="M60 30h120" stroke={K} strokeWidth="2.5" />
      <path d="M87.5 86h3.5v28h-3.5zM147 86h3.5v28H147z" fill="#e1252f" stroke="none" />
      <path d="M182 26h7v50h-7zM182 98h7v50h-7z" fill={p.red} stroke="none" />
      <path d="M185.5 81v13" stroke="#97a2ad" strokeWidth="2" strokeDasharray="2 1.5" strokeLinecap="butt" />
      <path d="M57.5 39.5a4 4 0 1 0 0 6" stroke="#e1252f" strokeWidth="2.2" />
      <path d="M216 44a3.5 3.5 0 1 0 0 5M220 47h9" stroke="#e1252f" strokeWidth="1.8" />
      <Beacon x={206} y={9} />
      <path d="M246 130h9v32h-9z" fill={p.k} />
      <path d="M238 161h26v5h-26z" fill={p.k} />
      <path d="m228 80 42-6 5 32-42 7z" fill={p.k} stroke="#e1252f" strokeWidth="2.4" />
      <path d="m233 84 33-4.5 3.3 22-33 5z" fill={p.lcd} stroke="none" />
      <path d="m233 84 33-4.5.6 4-33 4.6z" fill="#35a35a" stroke="none" />
      <path d="m238 93 12-1.7M239 98l16-2.3M240 102l10-1.5" stroke="#7a8b99" strokeWidth="1.2" />
      <path d="m232 114 44-7 8 13-49 9z" fill={p.w} stroke="#e1252f" strokeWidth="2.2" />
      <path
        d="m238 117 36-5.5M239 121l38-6M241 125l38-6"
        stroke="#3b444d"
        strokeWidth="2"
        strokeDasharray="2.4 2"
        strokeLinecap="butt"
      />
      <circle cx="240" cy="125" r="2.2" fill="#e1252f" stroke="none" />
    </Svg>
  );
}

// vysoká biela kabína, karmínový sokel a rám presklených dverí, vynášač triesok a pult s červeným rámom
export function RoedersArt() {
  const extra = { red: ['v', '#d8325a', '#a80f35', '#6d0820'], redh: ['h', '#c41c46', '#a80f35', '#7a0a26'] };
  const p = paint('roeders', extra);
  return (
    <Svg id="roeders" extra={extra}>
      <Floor x={30} w={246} />
      <path d="M98 34 124 10h122v130H98z" fill={p.w} />
      <path d="M98 34 124 10v130H98z" fill={p.g} />
      <path d="M140 18h20v13h-20zM214 18h20v13h-20z" stroke="#97a2ad" />
      <path d="M142 20h.01M158 20h.01M142 29h.01M158 29h.01M216 20h.01M232 20h.01M216 29h.01M232 29h.01" stroke={K} />
      <path d="M128 40h116v100H128z" fill={p.w} />
      <path d="M148 46h64v88h-64z" fill={p.in} />
      <path d="M148 46h64l-10 10h-44zM148 134l10-9h44l10 9z" fill="#dfe6eb" fillOpacity=".55" stroke="none" />
      <path d="M160 46h36v24h-36z" fill={p.w} />
      <path d="M166 53h14" stroke="#a80f35" strokeWidth="2" />
      <path d="m160 58-10 14v-14zM196 58l12 16V58z" fill={p.k} />
      <path d="M152 61h6M152 65h4M199 62h7M201 66h5" stroke="#6b7681" />
      <Spindle p={p} x={178} y={70} s={0.95} />
      <Trunnion p={p} x={180} y={108} s={0.8} />
      <Glass p={p} x={133} y={54} w={11} h={66} r={2} />
      <path d="M146 86v14" stroke={K} strokeWidth="2.4" />
      <path d="M208 38h50q4 0 4 4v98h-54z" fill={p.redh} stroke="#5d0a1e" />
      <Glass p={p} x={217} y={62} w={36} h={60} frame="#5d0a1e" />
      <path d="M212.5 76v34" stroke={K} strokeWidth="2.6" />
      <path d="M124 134h88" stroke="#d8325a" strokeWidth="3" />
      <path d="M92 138h34l8 6h132v20q0 3-3 3H95q-3 0-3-3z" fill={p.red} stroke="#5d0a1e" />
      <path d="M126 138v29M134 144h132" stroke="#6d0820" />
      <Vents x={240} y={152} w={18} n={3} c="#5d0a1e" />
      <path d="M164 155h26" stroke="#f0c9d3" strokeWidth="1.6" />
      <path d="m64 122 14-62h22v14l-10 48z" fill={p.g} />
      <path d="m70 116 12-52M82 116l10-50" stroke="#8a95a0" />
      <path d="M28 122h56v32H28z" fill={p.w} />
      <path d="M28 122h56l-5 6H33zM32 138h48" fill={p.in} />
      <path d="M28 154h56v6H28z" fill={p.red} stroke="#5d0a1e" />
      <circle cx="37" cy="163.5" r="3" fill={K} />
      <circle cx="75" cy="163.5" r="3" fill={K} />
      <path d="M84 74q14-6 20 0" stroke={K} strokeWidth="3" />
      <path d="M52 70h46v32H52z" fill={p.red} stroke="#5d0a1e" />
      <Screen p={p} x={55} y={73} w={33} h={25} bar="#2a4fae" />
      <path d="M91 76h4M91 81h4M91 86h4" stroke="#f3d6de" strokeWidth="2" />
      <circle cx="93" cy="94" r="2" fill="#ffd23c" stroke="none" />
      <path d="M50 102h50l5 9H45z" fill={p.redh} stroke="#5d0a1e" />
      <Keys x={53} y={105} w={42} />
    </Svg>
  );
}

// tmavý spodok, biely panel s nápisom MCV 1000, dvojdielne červené dvere s čiernym oknom, kryt zásobníka s oblúkom,
// kryt stĺpa, dopravník triesok a pult iTNC 530 na stojane
export function McvArt() {
  const extra = {
    red: ['v', '#ff4a3e', '#dd2219', '#a11610'],
    dk: ['v', '#4b545c', '#2f363c', '#1b2024'],
  };
  const p = paint('mcv', extra);
  return (
    <Svg id="mcv" extra={extra}>
      <Floor x={34} w={246} />
      <path d="M118 58V12q0-3 3-3h36q3 0 3 3v46z" fill={p.w} />
      <path d="M160 58V12l12 6v40z" fill={p.side} />
      <path d="M123 14h.01M155 14h.01M123 48h.01M155 48h.01" stroke={K} strokeWidth="1.8" />
      <path d="M46 58V42q0-20 26-20t26 20v16z" fill={p.w} />
      <path d="M94 58V38q-1-11-9-14 21 0 21 20v14z" fill={p.dk} />
      <path d="M106 34h14v24h-14z" fill={p.dk} />
      <path d="M208 62h24v90h-24z" fill={p.dk} />
      <path d="M212 70h15v14h-15zM212 90h15v56h-15z" stroke="#6d7882" />
      <path d="M40 58h170v84H40z" fill={p.w} />
      <path d="M210 58l14 7v77h-14z" fill={p.side} />
      <path d="M44 150h178v12H44z" fill={p.k} />
      <path d="M38 134h174v18l-6 6H44l-6-6z" fill={p.dk} />
      <path d="M126 136v20" stroke="#6d7882" />
      <path d="M50 158v8M202 158v8" stroke="#98a3ad" strokeWidth="3" />
      <path d="M94 62h62v72H94z" fill={p.in} />
      <path d="M94 62h62l-9 8h-44zM94 134l9-7h44l9 7z" fill="#dfe6eb" fillOpacity=".4" stroke="none" />
      <path d="M117 62h28v20h-28z" fill={p.w} />
      <Spindle p={p} x={131} y={82} s={0.85} />
      <Trunnion p={p} x={131} y={114} s={0.7} />
      <path d="M156 60h54v74h-54z" fill={p.red} stroke="#7a0f0a" />
      <path d="M156 70h38q5 0 5 5v44q0 5-5 5h-26l-5-4h-7z" fill={K} />
      <Glass p={p} x={166} y={75} w={28} h={43} r={1.5} />
      <path d="M94 60h13v74H94z" fill={p.red} stroke="#7a0f0a" />
      <path d="M94 70h13v54H94z" fill={K} />
      <path d="M103 80v34" stroke="#d3dbe1" strokeWidth="2.6" />
      <path d="M36 54h58v80H36z" fill={p.w} />
      <path d="M41 60h30v10H41z" fill={p.m} />
      <path d="M46 65h20" stroke="#dd2219" strokeWidth="2.6" />
      <g stroke="none" fontFamily="Arial, sans-serif" fontWeight="900" fontStyle="italic">
        <text transform="translate(66 131) rotate(-90)" fontSize="22" fill="#434b52" textLength="50">
          MCV
        </text>
        <text transform="translate(84 116) rotate(-90)" fontSize="13" fill="#dd2219" textLength="34">
          1000
        </text>
      </g>
      <Beacon x={184} y={37} />
      <path d="m222 146 26-44h14v10l-24 42z" fill={p.dk} />
      <path d="M250 116h20v36h-20z" fill={p.g} />
      <path d="M254 156h.01M266 156h.01" stroke={K} strokeWidth="5" />
      <path d="M226 158h50v7h-50z" fill={p.k} />
      <path d="M262 126h9v34h-9z" fill={p.dk} />
      <path d="M280 118q12 10 4 28-3 10-10 14" stroke={K} strokeWidth="4" />
      <path d="m240 60 44-4 5 36-46 5z" fill={p.dk} />
      <path d="m244 64 36-3.4 3.4 26-36 4z" fill={p.g} />
      <path d="m247 67 28-2.6 2.6 19-28 3z" fill={p.lcd} stroke="none" />
      <path d="m249 71 11-1 1.6 13-11 1.2z" fill="#10151b" stroke="none" />
      <path d="m265 72 9-1M265.5 76l9-1M266 80l9-1" stroke="#1c3f9e" strokeWidth="1.4" />
      <path d="m243 97 46-5 7 24-50 7z" fill={p.dk} />
      <path d="m247 99 40-4.4 5 18-42 6z" fill={p.g} />
      <path
        d="m250 102 22-2.6M251 106l22-3M252 110l22-3M253 114l22-3"
        stroke="#f4f6f7"
        strokeWidth="2"
        strokeDasharray="2.2 1.6"
        strokeLinecap="butt"
      />
      <path d="m277 99 2.4 9" stroke="#e2622c" strokeWidth="2.6" strokeLinecap="butt" />
      <circle cx="284" cy="109" r="2.4" fill={K} stroke="none" />
      <circle cx="256" cy="116.5" r="2" fill="#e2303a" stroke="none" />
      <path d="m244 126 54-7.5" stroke="#cfd7de" strokeWidth="2.6" />
    </Svg>
  );
}

// svetlosivé telo s nádržou, biely stĺp so žlto-modrým štítkom, medená elektróda v dielektriku, počítačový pult
export function OscarArt() {
  const extra = {
    oil: ['v', '#7fc4ea', '#3f8dc0', '#1f5880'],
    cu: ['h', '#8f4a1d', '#f0a56b', '#8a4519'],
    yel: ['v', '#fff06a', '#f1d922', '#c9ae0c'],
  };
  const p = paint('oscar', extra);
  return (
    <Svg id="oscar" extra={extra}>
      <Floor x={44} w={246} />
      <path d="M46 160h206v7H46z" fill={p.k} />
      <path d="m152 50 34 30v30h-34z" fill={p.side} />
      <path d="M150 74q20-10 30 8" stroke={K} strokeWidth="3" />
      <path d="M176 70h54v90h-54z" fill={p.w} />
      <path d="m230 70 20 6v84h-20z" fill={p.side} />
      <path d="M176 70h54l20 6h-52z" fill="#eef2f5" />
      <path d="M182 78h20v76h-20zM204 78h20v76h-20z" stroke="#a5b0ba" />
      <path d="M200 108v10M206 108v10" stroke={K} strokeWidth="2" />
      <Vents x={185} y={136} w={14} n={5} />
      <Vents x={207} y={136} w={14} n={5} />
      <path d="M208 52h4v18h-4z" fill={p.mv} />
      <path d="M50 80h16v80H50zM66 86h104v26H66z" fill={p.w} />
      <path d="M68 88h100v24H68z" fill={p.in} />
      <path d="M108 6h32v66h-32z" fill={p.w} />
      <path d="m140 6 14 4v64l-14-2z" fill={p.side} />
      <path d="m108 6 32 0v6l-32 8z" fill={p.yel} stroke="none" />
      <path d="m108 23 32-8v5l-32 8z" fill="#aeb8c1" stroke="none" />
      <path d="m108 28 32-8v7l-32 8z" fill="#2459b5" stroke="none" />
      <path d="m108 35 32-8v9l-32 8z" fill={p.yel} stroke="none" />
      <path d="M112 38.5 126 35" stroke="#3a3a1a" strokeWidth="1.8" />
      <path d="M108 6h32v66h-32z" />
      <path d="M110 72h36v16h-36z" fill={p.k} />
      <path d="M112 76h32M112 80h32M112 84h32" stroke="#59646f" />
      <path d="M118 88h20v5h-20z" fill={p.mv} />
      <path d="M123 93h10v4h-10z" fill={p.k} />
      <path d="M120 97h16v10h-16z" fill={p.cu} stroke="#7a3c14" />
      <path d="M98 108h62v6H98z" fill={p.m} />
      <path d="M68 100h100v14H68z" fill={p.oil} fillOpacity=".62" stroke="none" />
      <path d="M68 100q8-2.5 16 0t16 0 16 0 16 0 16 0 20 0" stroke="#c8ecff" />
      <path d="m121 107-4 4m8-4-1 4m8-4 1 4m4-4 4 4" stroke="#ffe27a" strokeWidth="1.8" />
      <path d="M50 114h126v46H50z" fill={p.w} />
      <path d="M66 114v46M84 122h84v30H84z" stroke="#b2bcc5" />
      <path d="M54 88h9v5h-9z" fill="#aeb8c1" />
      <path d="M72 116h14v3H72z" fill="#d3242e" stroke="none" />
      <path d="M260 124h14v36h-14z" fill={p.w} />
      <path d="m252 158 30 0 8 9h-46z" fill={p.w} />
      <path d="m236 80 50-4v38l-50 2z" fill={p.k} />
      <path d="m240 84 42-3.5v29l-42 1.8z" fill={p.lcd} stroke="none" />
      <path d="m240 84 42-3.5v5L240 89z" fill="#6b8f3c" stroke="none" />
      <path
        d="M245 95h10M245 100h8M245 105h10M260 92h8v6h-8zM270 91h8v6h-8zM260 101h8v5h-8zM270 100h8v5h-8z"
        stroke="#7a8b99"
      />
      <path d="m234 117 54-2 6 10h-62z" fill={p.w} />
      <Keys x={240} y={119} w={34} c="#3b444d" />
      <circle cx="283" cy="120" r="2.2" fill="#d3242e" stroke="none" />
      <path d="M238 126q-2 12 6 16" stroke={K} strokeWidth="1.8" />
      <path d="M236 126h5v10h-5z" fill={p.k} />
    </Svg>
  );
}

// čierna zadná skriňa, biele stĺpy a dvere nádrže s modrým lemom, cievka drôtu v hlave, mosadzný drôt
export function WireEdmArt() {
  const blue = '#1f5fd0';
  const extra = { blue: ['v', '#4f8dff', blue, '#123c86'], brass: ['h', '#a87b1e', '#ffe08a', '#a07317'] };
  const p = paint('agie', extra);
  return (
    <Svg id="agie" extra={extra}>
      <Floor x={42} w={250} />
      <path d="M96 20h140v140H96z" fill={p.k} />
      <path d="m236 20 26 6v132l-26 4z" fill="#171c21" />
      <path d="M241 60h16M241 66h16M241 72h16M241 78h16M241 84h16M241 92h16v50h-16z" stroke="#4a555f" />
      <Beacon x={250} y={1} />
      <path d="M72 34h110v62H72z" fill={p.in} />
      <path d="M78 34v62M176 34v62" stroke="#59646f" />
      <path d="M84 8h82q4 0 4 4v26H84z" fill={p.w} />
      <path d="m170 12 18 4v20l-18 2z" fill={p.side} />
      <path d="M92 13h44v20H92z" fill="#1b2127" />
      <circle cx="106" cy="23" r="8.5" fill={p.brass} stroke="#6d4f10" />
      <circle cx="106" cy="23" r="4" fill={p.k} />
      <circle cx="126" cy="18" r="3.2" fill={p.mv} />
      <circle cx="126" cy="28" r="3.2" fill={p.mv} />
      <path d="m108 15 18 0M129 18v10M126 31v7" stroke="#ffe08a" />
      <path d="M144 14h18v11h-18z" fill="#f6c915" stroke="#a98807" />
      <path d="m154 15.5-4 4.5h4l-2 4" stroke={K} strokeWidth="1.5" />
      <path d="M84 36h86v3H84z" fill={p.blue} stroke="none" />
      <path d="M118 39h16v12h-16z" fill={p.w} />
      <path d="M121 51h10l-2.5 7h-5z" fill={p.mv} />
      <path d="M126 58v29" stroke="#ffd45c" strokeWidth="2" />
      <path d="M92 72h29v8H92zM131 72h30v8h-30z" fill={p.m} />
      <path d="M96 80h62v5H96z" fill={p.g} />
      <path d="M120 85h12v7h-12z" fill={p.mv} />
      <path d="M72 88h110v8H72z" fill="#58a9d6" fillOpacity=".45" stroke="none" />
      <path d="m123 70-5-4m11 4 5-4m-12 9-6 1m13-1 6 1" stroke="#fff3b0" />
      <path d="M50 38q0-8 8-8h14v84H50zM182 30h14q8 0 8 8v76h-22z" fill={p.w} />
      <circle cx="190" cy="46" r="4" fill="#fff" />
      <circle cx="199" cy="46" r="3" fill="#fff" />
      <path d="m190 46 2-2M199 46v-2" stroke="#d3242e" />
      <path d="M72 96h110v4H72z" fill={p.blue} stroke="none" />
      <path d="M58 100h140v30H58z" fill={p.w} />
      <path d="M74 104h106v18q0 4-4 4H78q-4 0-4-4z" fill={p.k} stroke={blue} strokeWidth="2.6" />
      <path
        d="M80 109h94M80 113h94M80 117h94M80 121h94"
        stroke="#8b97a2"
        strokeDasharray="1.5 2.5"
        strokeLinecap="butt"
      />
      <path d="m84 129 86 0-6 8H92z" fill={p.k} />
      <path d="M102 133h30" stroke="#c5ced6" strokeWidth="1.6" />
      <path d="M137 133h16" stroke="#5b95ff" strokeWidth="2" />
      <path d="M46 122q0-4 4-4h10v18h132v-18h12q4 0 4 4v44h-26l-10-14H80l-10 14H46z" fill={p.w} />
      <path d="M54 128v26M198 128v26" stroke="#a5b0ba" />
      <path d="M80 152h92l8 12H72z" fill={p.k} stroke="none" />
      <path d="M252 116h10v46h-10z" fill={p.w} />
      <path d="M242 160h32v6h-32z" fill={p.k} />
      <path d="M232 62h40v44h-40z" fill={p.k} />
      <Screen p={p} x={235} y={65} w={34} h={38} bar={blue} />
      <path d="M224 108h58l6 9h-66z" fill={p.k} />
      <Keys x={230} y={111} w={34} />
      <circle cx="273" cy="112" r="1.5" fill="#35b45c" stroke="none" />
      <circle cx="280" cy="113" r="2.4" fill="#e2303a" stroke="none" />
    </Svg>
  );
}

// biela kabína s červeným čelným stĺpom a pruhmi, zelené ochranné okná, čierny spodok, panel na ramene
export function LaserArt() {
  const extra = {
    red: ['v', '#ff5661', '#d91f31', '#94101d'],
    green: ['d', '#a5cdb0', '#4f7a5d', '#24402f'],
  };
  const p = paint('amada', extra);
  return (
    <Svg id="amada" extra={extra}>
      <Floor x={40} w={250} />
      <path d="M262 36h28v118h-28z" fill={p.k} />
      <path d="M72 126h200v36H72z" fill={p.k} />
      <path d="m228 26 46 6v96l-46 14z" fill={p.side} />
      <Glass p={p} x={238} y={52} w={24} h={28} r={2} fill={p.green} />
      <path d="M228 118v24l46-14v-16z" fill="#e9edf0" stroke="none" />
      <path d="m228 121 46-7M228 126.5l46-7.5M228 132l46-8M228 137.5l46-9" stroke="#d91f31" strokeWidth="2.4" />
      <path d="m230 116 0-28 16 25z" fill={K} stroke="none" />
      <path d="m254 42 8-1m-8 1-1 6m1-3 5-.5" stroke="#d91f31" strokeWidth="1.6" />
      <path d="M94 26h134v96H94z" fill={p.w} />
      <path d="M94 26h134v7H94z" fill="#fff" />
      <path d="M160 33v89" stroke="#7d8893" strokeWidth="2" />
      <Glass p={p} x={102} y={46} w={50} h={36} r={5} fill={p.green} />
      <Glass p={p} x={168} y={46} w={50} h={36} r={5} fill={p.green} />
      <path d="M108 72h38M174 72h38" stroke="#dff1e4" strokeOpacity=".6" />
      <path d="M131 82v-9l4-4 4 4v9" fill="#2a3a31" fillOpacity=".7" stroke="none" />
      <path d="m154 90 0 20M166 90v20" stroke={K} strokeWidth="3" />
      <path d="m208 122 20-28v28z" fill={K} stroke="none" />
      <path d="m196 104 6-10 6 10z" fill="#f6c915" stroke={K} />
      <path d="M202 98v3" stroke={K} strokeWidth="1.5" />
      <path d="M66 32q0-6 6-6h22v112H66z" fill={p.red} stroke="#7a0f1b" />
      <path d="M72 37h15M72 41h15" stroke="#ffd23c" strokeWidth="2.6" strokeLinecap="butt" />
      <circle cx="74" cy="52" r="2.5" fill="#fff" stroke="none" />
      <path d="M79 52h9M72 60h15" stroke="#fff" strokeWidth="2" />
      <path d="M90 120h140v11H90z" fill={p.red} stroke="#7a0f1b" />
      <path d="M100 118h120" stroke="#aeb8c1" strokeWidth="3" strokeDasharray="5 3" strokeLinecap="butt" />
      <path d="M104 141h72M108 141v-4M172 141v-4" stroke="#7d8893" strokeWidth="2.4" />
      <path d="M190 134h30v28h-30z" fill="#20262c" />
      <path d="M196 139h13v5h-13z" fill="#f6c915" stroke="none" />
      <path d="M196 148h9v4h-9z" fill="#e9edf0" stroke="none" />
      <path d="M66 96H50v-6" stroke="#2b333b" strokeWidth="6" />
      <path d="M60 86h9v22h-9z" fill={p.k} />
      <rect x="28" y="28" width="32" height="64" rx="4" fill={p.k} />
      <Screen p={p} x={32} y={34} w={24} h={26} bar="#d91f31" />
      <path d="M32 65h24v21H32z" fill="#dfe5ea" />
      <Keys x={35} y={70} w={12} n={3} c="#3b444d" />
      <circle cx="51" cy="71" r="3" fill="#e2303a" stroke="none" />
      <circle cx="51" cy="80" r="2" fill="#35b45c" stroke="none" />
      <path d="M190 163q-20 0-28 1" stroke={K} strokeWidth="2" />
      <path d="M134 158h26v8h-26z" fill={p.red} stroke="#7a0f1b" />
      <path d="M138 155h18v4h-18z" fill={p.k} />
    </Svg>
  );
}

// biely podstavec s čiernou žulovou doskou, čierny ľavý stĺp a priečka, biela pinola so znakom, rubínová guľôčka
export function CmmArt() {
  const extra = {
    blue: ['v', '#3f55e6', '#1a2ba8', '#0f1a70'],
    granite: ['v', '#5a636c', '#2c3238', '#15191d'],
  };
  const p = paint('zeiss', extra);
  return (
    <Svg id="zeiss" extra={extra}>
      <Floor x={58} w={234} />
      <path d="M76 160h8v6h-8zM204 160h8v6h-8zM234 160h8v6h-8z" fill={p.mv} />
      <path d="M68 154h180v7H68z" fill={p.k} />
      <path d="m76 94 5-60h13l-5 60z" fill={p.k} />
      <path d="m72 94 4-60h5l-5 60z" fill={p.w} />
      <path d="M76 26h160v18H76z" fill={p.k} />
      <path
        d={`M${Array.from({ length: 34 }, (_, i) => `${82 + i * 4} 30v11`).join('M')}`}
        stroke="#59646f"
        strokeWidth="1.3"
      />
      <path d="M74 23h164v4H74z" fill={p.w} />
      <path d="M60 100h152v14H60z" fill={p.granite} />
      <path d="m60 100 14-8h140v8z" fill="#59636d" />
      <path d="M80 96h.01M96 96h.01M112 96h.01M176 96h.01M192 96h.01M206 96h.01" stroke="#c5ced6" strokeWidth="1.8" />
      <path d="M124 94h36v-10h-12v-8h-14v8h-10z" fill={p.m} />
      <circle cx="141" cy="85" r="3.5" fill="#39434c" />
      <path d="M190 95v-9" stroke="#c5ced6" strokeWidth="1.8" />
      <circle cx="190" cy="84" r="3" fill={p.lcd} />
      <path d="M126 2h30v56h-30z" fill={p.w} />
      <path d="m156 2 8 3v52l-8 1z" fill={p.side} />
      <Vents x={131} y={8} w={8} n={4} />
      <path d="M134 32h13v13h-13z" fill={p.blue} stroke="none" />
      <path d="M137 35.5h7l-7 6h7" stroke="#fff" strokeWidth="1.5" />
      <path d="M131 52h.01M151 52h.01" stroke={K} strokeWidth="2" />
      <path d="M136 58h11v8h-11z" fill={p.mv} />
      <path d="M137.5 66h8v5h-8z" fill={p.k} />
      <path d="M141.5 71v3" stroke="#eef2f5" strokeWidth="1.6" />
      <circle cx="141.5" cy="74.5" r="2.3" fill="#f0203f" stroke="#ff93a3" strokeWidth=".8" />
      <path d="M212 27h22v64h-22z" fill={p.w} />
      <path d="m234 27 8 3v61h-8z" fill={p.side} />
      <path d="M223 42v30" stroke="#97a2ad" strokeWidth="2.4" strokeDasharray="4 2" strokeLinecap="butt" />
      <path d="M64 114h148v40H64z" fill={p.w} />
      <path d="M72 128h40v20H72zM118 128h40v20h-40z" stroke="#b2bcc5" />
      <path d="m170 118 32 0 3 9h-38z" fill={p.k} />
      <path d="M176 122h.01M194 122h.01" stroke="#c5ced6" strokeWidth="3.5" />
      <path d="M182 122h7" stroke="#35b45c" strokeWidth="2" />
      <path d="M206 90h36v64h-36z" fill={p.w} />
      <path d="m242 90 10 3v58l-10 3z" fill={p.side} />
      <path d="M206 86h36l10 6h-46z" fill={p.k} />
      <path d="M212 100h11v11h-11z" fill={p.blue} stroke="none" />
      <path d="M214.5 103h6l-6 5h6" stroke="#fff" strokeWidth="1.3" />
      <path d="M66 150h7v4h-7z" fill="#f6c915" stroke="none" />
      <path d="M258 126h40v4h-40z" fill={p.w} />
      <path d="M260 130h4v36h-4zM290 130h5v36h-5z" fill={p.g} />
      <path d="M267 140h9v26h-9z" fill={p.k} />
      <path d="M279 138h10v28h-10z" fill={p.w} />
      <path d="M277 126v-6m-6 6h12" stroke={K} strokeWidth="2" />
      <Screen p={p} x={262} y={98} w={32} h={22} bar="#1a2ba8" />
    </Svg>
  );
}

// biele skrine po stranách, dvere s prechodom z oranžovej do čiernej, dve vretená s hlavou B, zásobník nástrojov
export const INTEGREX_COLORS = {
  door: ['v', '#ff8d42', '#d9430f', '#17191c'],
  fold: ['v', '#dce2e7', '#b3bdc6', '#8f9aa5'],
};
export function IntegrexMachine({ p }) {
  const or = '#f0601f';
  return (
    <>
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
    </>
  );
}
export function IntegrexArt() {
  return (
    <Svg id="integrex" extra={INTEGREX_COLORS}>
      <Floor x={18} w={284} />
      <IntegrexMachine p={paint('integrex', INTEGREX_COLORS)} />
    </Svg>
  );
}

// biele bočnice, čierne horné čelo s červenooranžovým znakom, sivý baran s nástrojmi, plech a dva pulty
export function BystronicArt() {
  const or = '#f54c33';
  const extra = {
    or: ['v', '#ff8468', or, '#b52a14'],
    ram: ['v', '#7c8792', '#4c555f', '#363e46'],
    sheet: ['v', '#ffffff', '#cfd8df', '#9aa6b1'],
  };
  const p = paint('bystronic', extra);
  return (
    <Svg id="bystronic" extra={extra}>
      <Floor x={26} w={270} />
      <path d="m236 18 38 6v132l-38 9z" fill={p.side} />
      <path d="M252 21v141" stroke={or} strokeWidth="2.2" />
      <path d="m252 78 22-1" stroke="#7a8691" />
      <path d="M52 84h154v26H52z" fill="#dfe5ea" />
      <path d="M44 16h170v42q0 6-6 6H50q-6 0-6-6z" fill={p.k} />
      <path d="M66 24h12v17H66z" fill={p.or} stroke="none" />
      <path d="M72 58h14" stroke="#97a2ad" strokeWidth="1.5" />
      <path d="M50 64h158v6H50z" fill={p.m} />
      <path d="M50 70h158v26H50z" fill={p.ram} />
      <path d="M50 71.5h158M50 95.5h158" stroke={or} strokeWidth="2.2" />
      <path d="M58 97h142v5H58z" fill={p.m} />
      <path
        d="M60 102h20l-6 9h-8zM84 102h24l-8 9h-8zM112 102h32l-12 9h-8zM148 102h24l-8 9h-8zM176 102h20l-6 9h-8z"
        fill={p.g}
      />
      <path d="M50 118h158v44H50z" fill={p.ram} />
      <path d="M56 113h146v6H56z" fill={p.m} />
      <path d="M50 122h158" stroke={or} strokeWidth="2" />
      <path d="M62 132h.01M94 132h.01M164 132h.01M196 132h.01" stroke="#c5ced6" strokeWidth="2.4" />
      <path d="m76 107 52 7 52-7v3l-52 7-52-7z" fill={p.sheet} />
      <path d="M72 126h14l-3 30H72zM170 126h14v30h-11z" fill={p.k} />
      <path d="M64 120h34v5H64zM158 120h34v5h-34z" fill={p.g} />
      <path d="M26 22q0-4 4-4h20l6 6v46H26zM236 18h-28l-6 6v46h34z" fill={p.w} />
      <path d="M26 70h24v44H26zM208 70h28v44h-28z" fill={p.w} />
      <Glass p={p} x={30} y={74} w={16} h={36} r={2} frame="#8a95a0" />
      <Glass p={p} x={212} y={74} w={20} h={36} r={2} frame="#8a95a0" />
      <path d="M48.5 84v12M210 84v12" stroke={K} strokeWidth="2" />
      <path d="M26 114h26v10H26z" fill={p.k} />
      <path d="M26 124h26v38H26zM206 114h30v51h-30z" fill={p.w} />
      <path d="M26 160h182v5H26z" fill={p.k} />
      <path d="m120 164 6-30h9l-3 30z" fill={p.or} stroke="#8f2110" />
      <path d="m117 164 5-28 4-1-4 29z" fill={p.w} />
      <path d="m118 124 20 4-3 12-20-4z" fill={p.w} />
      <path d="M121 128h.01M126 129h.01M131 130h.01" stroke="#6b7681" strokeWidth="2.2" />
      <circle cx="124" cy="134" r="2" fill={or} stroke="none" />
      <path d="M110 162h28v5h-28z" fill={p.k} />
      <path d="m270 126 14 0-4 38h-12z" fill={p.or} stroke="#8f2110" />
      <path d="m266 126 7 0-2 38h-7z" fill={p.k} />
      <path d="M254 163h40v4h-40z" fill={p.k} />
      <path d="M252 122h38l5 5h-46z" fill={p.k} />
      <path d="m244 80 52-6 3 38-50 6z" fill={p.w} />
      <path d="m247 83 46-5.3 2.5 32-44 5.3z" fill={p.lcd} stroke={K} />
      <path d="m247 83 46-5.3.4 5-46 5.3z" fill="#3b444d" stroke="none" />
      <path d="m249 83.5 8-1" stroke={or} strokeWidth="3" />
      <path d="m255 103 10-9 15-1-9 10z" fill="#8fb2c8" stroke="#5c7f95" />
      <path d="M284 91h6M284 96h6M285 101h6" stroke="#7a8b99" />
    </Svg>
  );
}

// červený otočný stôl s ventilom, stĺp s mechmi, výložník s horákom, rozvádzač, panel HMI-T21 a závesy
export function CladdingArt() {
  const extra = {
    red: ['v', '#f0372c', '#cf1b12', '#8f100a'],
    anth: ['v', '#4c555e', '#2b3138', '#171b1f'],
    curt: ['v', '#e2281d', '#c01a12', '#7d0f0a'],
  };
  const p = paint('clad', extra);
  const Oval = ({ x, y, r = 9 }) => (
    <>
      <ellipse cx={x} cy={y} rx={r} ry={r * 0.36} fill="#f1f3f4" />
      <path d={`M${x - r * 0.55} ${y}h${r * 1.1}`} stroke="#c4161c" strokeWidth="1.4" />
    </>
  );
  return (
    <Svg id="clad" extra={extra}>
      <path d="M14 58h58v92H14zM250 62h56v90h-56z" fill={p.curt} stroke="none" />
      <path
        d="M24 60v88M38 60v88M53 60v88M264 64v86M279 64v86M293 64v86"
        stroke="#7b0f0a"
        strokeOpacity=".7"
        strokeWidth="1.6"
      />
      <path d="M12 54h62v5H12zM12 148h62v4H12zM248 58h60v5h-60zM248 151h60v4h-60z" fill={p.anth} />
      <path d="M12 54h4v104h-4zM70 54h4v98h-4zM248 58h4v102h-4zM304 58h4v100h-4z" fill={p.anth} />
      <Floor x={56} w={222} />
      <path d="M58 150h214v12H58z" fill={p.anth} />
      <path d="M112 158h40v9h-40z" fill={p.red} />
      <path d="M160 4h15v150h-15z" fill={p.k} />
      <path
        d={`M${Array.from({ length: 24 }, (_, i) => `162 ${12 + i * 3.6}h11`).join('M')}`}
        stroke="#5b656e"
        strokeWidth="1"
      />
      <path d="M157 88h21l4 4v58h-29V92z" fill={p.anth} />
      <path d="M153 88h29v4h-29z" fill={p.g} />
      <path d="M94 34h112l6 5v10H94z" fill={p.red} />
      <path d="m158 49h18v11h-13z" fill={p.red} />
      <circle cx="167" cy="33" r="6" fill={p.m} />
      <path d="M173 30h13v6h-13z" fill={p.k} />
      <path d="M178 50c0 16 10 16 10 1" stroke="#0d0f11" strokeWidth="4" />
      <Oval x={198} y={43} r={9} />
      <path d="M103 24h18v10h-18z" fill={p.red} />
      <path d="M84 12h12v52H84z" fill={p.red} />
      <path d="M86 6h8v26h-8z" fill={p.k} />
      <path d="M86 40h9v5h-9zM86 54h9v5h-9z" fill={p.m} />
      <path d="M89 36h3v62h-3z" fill={p.m} />
      <path d="M91 34c12 4 8 30 18 40" stroke="#0d0f11" strokeWidth="2" />
      <path d="M80 40l-9 12 10 10" stroke="#e6eaed" strokeWidth="5" />
      <circle cx="71" cy="52" r="4" fill={p.red} />
      <path d="m79 60 9 5-8 7-5-6z" fill={p.red} />
      <circle cx="90.5" cy="99" r="8" fill="#9fc6ff" fillOpacity=".35" stroke="none" />
      <circle cx="90.5" cy="99" r="3" fill="#f3f9ff" stroke="none" />
      <path d="M78 98h9v26h-9zM94 98h9v26h-9z" fill={p.m} />
      <path d="M74 95h13v5H74zM94 95h13v5H94zM74 122h33v5H74z" fill={p.mv} />
      <path d="M103 104h7v14h-7z" fill={p.mv} />
      <path d="M87 112h7v10h-7z" fill="#1a1d20" stroke="none" />
      <path d="M87 101v20M94 101v20" stroke="#f0a92c" strokeWidth="2" />
      <path d="M64 127h54v4H64z" fill={p.m} />
      <path d="M60 131h62v9H60z" fill={p.red} />
      <path d="M66 140h50v12H66z" fill={p.red} />
      <Oval x={91} y={146} r={8} />
      <path d="M194 74h50v76h-50z" fill={p.anth} />
      <path d="M219 76v58M194 136h50" stroke="#11151a" strokeWidth="1.4" />
      <Vents x={199} y={81} w={8} n={3} />
      <Vents x={231} y={81} w={8} n={3} />
      <Vents x={199} y={124} w={8} n={3} />
      <Vents x={231} y={124} w={8} n={3} />
      <path d="m207 99 6 11h-12z" fill="#f1e6b8" stroke={K} strokeWidth="1" />
      <Oval x={226} y={143} r={9} />
      <Beacon x={236} y={56} />
      <path d="M36 116h13l-7 50H26z" fill={p.k} />
      <path d="M22 164h26v4H22z" fill={p.anth} />
      <path d="M22 84h42v36H22z" fill={p.w} />
      <Screen p={p} x={25} y={87} w={36} h={23} bar="#d3180f" />
      <path d="M30 115h.01M35 115h.01M40 115h.01" stroke="#2f6fc0" strokeWidth="3" />
      <path d="M56 115h.01" stroke="#e0281e" strokeWidth="4.5" />
      <path d="M19 82v40M67 82v40" stroke="#c9d0d6" strokeWidth="2.6" />
    </Svg>
  );
}

// oranžový robot s hlavou FSW nad stolom, polykarbonátové oplotenie, rolovacie dvere, skriňa KR C5 a panel HMI
export function FswArt() {
  const extra = {
    or: ['v', '#ff8a3c', '#f26a14', '#b04506'],
    orh: ['h', '#ff9448', '#ee6410', '#a94105'],
    anth: ['v', '#56616b', '#323b43', '#1a1f24'],
    pane: ['v', '#dcecf5', '#a9c4d2', '#7f9dad'],
  };
  const p = paint('fsw', extra);
  return (
    <Svg id="fsw" extra={extra}>
      <Floor x={14} w={294} />
      <path d="M22 30h196v128H22z" fill={p.pane} fillOpacity=".34" stroke="none" />
      <path d="M22 24h196v8H22z" fill={p.anth} />
      <path d="M20 24h6v138h-6zM84 32h4v126h-4zM150 32h4v126h-4zM214 24h6v138h-6z" fill={p.anth} />
      <path d="M22 122h196v3H22zM22 156h196v5H22z" fill={p.anth} />
      <path d="M32 38l28 78M44 38l28 78M164 38l28 78M176 38l28 78" stroke="#fff" strokeOpacity=".35" strokeWidth="3" />
      <path d="M96 146h42l5 14H91z" fill={p.k} />
      <path d="M100 128h34l4 18H96z" fill={p.or} />
      <path d="M103 112h30v17h-30z" fill={p.orh} />
      <path d="m106 114 12-56 18 4-8 54z" fill={p.orh} />
      <circle cx="118" cy="113" r="13" fill={p.or} />
      <circle cx="118" cy="113" r="6.5" fill={p.k} />
      <path d="m110 52 12-13 62 8 3 15-60 7-14-3z" fill={p.or} />
      <path d="M104 44h16v20h-16z" fill={p.k} />
      <circle cx="126" cy="57" r="11" fill={p.or} />
      <circle cx="126" cy="57" r="5" fill={p.k} />
      <path d="M118 40c18-13 46-12 62 4" stroke="#0d0f11" strokeWidth="4" />
      <path d="M181 47h15l5 6v9l-5 6h-15z" fill={p.orh} />
      <path d="M182 68h18v7h-18z" fill={p.k} />
      <path d="M179 75h24v22h-24z" fill={p.m} />
      <path d="M179 82h24M179 90h24" stroke="#3c4348" strokeWidth="1.2" />
      <path d="M184 97h14l-2 7h-10z" fill={p.k} />
      <path d="M187 104h8v7h-8zM189 111h4v4h-4z" fill={p.mv} />
      <path d="M203 78h7v13h-7z" fill={p.g} />
      <path d="m206 92 -10 23" stroke="#ff2a2a" strokeWidth="1.1" />
      <path d="M156 116h58v5h-58z" fill={p.m} />
      <path d="M164 113h40v4h-40z" fill={p.mv} />
      <path d="M159 109h7v8h-7zM207 109h7v8h-7z" fill={p.anth} />
      <path d="M152 121h66v7h-66z" fill={p.k} />
      <path d="M160 128h50v30h-50z" fill={p.anth} />
      <path d="M190.5 113h13" stroke="#ff9a3a" strokeWidth="2.4" />
      <path d="M226 62h54v98h-54z" fill={p.anth} />
      <path d="M253 64v94" stroke="#11151a" strokeWidth="1.4" />
      <path d="M226 62h54v7h-54z" fill={p.or} />
      <Vents x={231} y={136} w={16} n={4} />
      <Vents x={259} y={136} w={16} n={4} />
      <circle cx="243" cy="92" r="6" fill="#f2c200" />
      <path d="M243 88v8" stroke="#c4161c" strokeWidth="3" />
      <Beacon x={206} y={6} />
      <path d="M288 104h5v58h-5z" fill={p.k} />
      <path d="M280 160h22v4h-22z" fill={p.anth} />
      <path d="M268 78h42v32h-42z" fill={p.k} />
      <Screen p={p} x={271} y={81} w={36} h={22} bar="#596066" />
      <path d="M274 106.500h.01M280 106.500h.01M286 106.500h.01" stroke="#7fb6ff" strokeWidth="3" />
      <path d="M302 106.500h.01" stroke="#e0281e" strokeWidth="4.500" />
    </Svg>
  );
}
