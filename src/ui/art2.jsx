// Ilustrácie kariet menu pre nové klasické stroje (rovnaký štýl ako art.jsx: 320 × 180, currentColor).
const Svg = ({ children }) => (
  <svg
    viewBox="0 0 320 180"
    fill="currentColor"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
    <path d="M20 160h280" fill="none" />
  </svg>
);

// univerzálna konzolová frézka: stojan, previsnuté rameno s podperou, tŕň s kotúčovou frézou, konzola so stolom
export function FguArt() {
  return (
    <Svg>
      <g fillOpacity=".16">
        <rect x="40" y="40" width="56" height="120" rx="4" />
        <rect x="40" y="26" width="200" height="16" rx="3" />
        <rect x="96" y="104" width="120" height="44" rx="3" />
        <rect x="84" y="94" width="160" height="10" rx="2" />
      </g>
      <rect x="214" y="42" width="14" height="34" fillOpacity=".3" />
      <path d="M96 70h132" fill="none" strokeWidth="4" />
      <circle cx="160" cy="70" r="16" fillOpacity=".35" />
      <rect x="140" y="80" width="40" height="14" fillOpacity=".5" />
      <circle cx="232" cy="99" r="7" fill="none" />
    </Svg>
  );
}

// nástrojárska frézka: stojan s natáčacou zvislou hlavou a uhlovým stolom na čele
export function FnkArt() {
  return (
    <Svg>
      <g fillOpacity=".16">
        <rect x="60" y="48" width="70" height="112" rx="4" />
        <rect x="56" y="30" width="150" height="20" rx="3" />
        <rect x="130" y="96" width="110" height="12" rx="2" />
        <rect x="140" y="108" width="50" height="40" rx="3" />
      </g>
      <g transform="rotate(-20 200 52)">
        <rect x="188" y="50" width="26" height="40" rx="3" fillOpacity=".3" />
        <path d="M201 90v14" fill="none" strokeWidth="4" />
      </g>
      <rect x="150" y="80" width="40" height="16" fillOpacity=".5" />
      <circle cx="200" cy="52" r="10" fill="none" />
    </Svg>
  );
}

// karuselový sústruh: veľká upínacia doska, dva stojany s priečnikom a suportmi
export function KaruselArt() {
  return (
    <Svg>
      <g fillOpacity=".16">
        <rect x="40" y="30" width="26" height="130" rx="3" />
        <rect x="254" y="30" width="26" height="130" rx="3" />
        <rect x="40" y="22" width="240" height="12" rx="2" />
        <rect x="66" y="66" width="188" height="16" rx="2" />
        <rect x="60" y="140" width="200" height="20" rx="3" />
      </g>
      <ellipse cx="160" cy="134" rx="96" ry="12" fillOpacity=".35" />
      <rect x="110" y="110" width="100" height="22" rx="3" fillOpacity=".5" />
      <path d="M120 82v26M200 82v18" fill="none" strokeWidth="5" />
    </Svg>
  );
}

// hrotový sústruh SV 18: vreteník, lôžko, suport, koník
export function SvArt() {
  return (
    <Svg>
      <g fillOpacity=".16">
        <rect x="30" y="56" width="66" height="70" rx="4" />
        <rect x="30" y="126" width="260" height="16" rx="2" />
        <rect x="34" y="142" width="40" height="18" />
        <rect x="246" y="142" width="40" height="18" />
        <rect x="236" y="84" width="40" height="42" rx="3" />
      </g>
      <rect x="96" y="80" width="12" height="28" fillOpacity=".4" />
      <path d="M108 94h120" fill="none" strokeWidth="6" />
      <rect x="150" y="100" width="40" height="26" rx="2" fillOpacity=".4" />
      <path d="M170 100l8-10" fill="none" strokeWidth="3" />
    </Svg>
  );
}

// nástrojárska brúska: kotúčová brúska na stĺpe, stôl s držiakom nástroja
export function ToolGrinderArt() {
  return (
    <Svg>
      <g fillOpacity=".16">
        <rect x="70" y="110" width="180" height="50" rx="4" />
        <rect x="140" y="40" width="40" height="70" rx="3" />
        <rect x="60" y="100" width="200" height="10" rx="2" />
      </g>
      <circle cx="160" cy="64" r="22" fillOpacity=".25" />
      <path d="M200 84l30 14" fill="none" strokeWidth="5" />
      <rect x="226" y="88" width="20" height="12" rx="2" fillOpacity=".5" />
    </Svg>
  );
}

// bezhrotová brúska: dva kotúče (brúsny a podávací) a podpera obrobku medzi nimi
export function CenterlessArt() {
  return (
    <Svg>
      <g fillOpacity=".16">
        <rect x="40" y="110" width="240" height="50" rx="4" />
        <rect x="56" y="40" width="80" height="70" rx="4" />
        <rect x="186" y="56" width="78" height="54" rx="4" />
      </g>
      <circle cx="104" cy="78" r="32" fillOpacity=".3" />
      <circle cx="222" cy="84" r="22" fillOpacity=".3" />
      <rect x="152" y="96" width="16" height="16" fillOpacity=".5" />
      <circle cx="160" cy="88" r="8" />
    </Svg>
  );
}

// zvislá obrážačka HOV 25: oblúkový stojan, smykadlo vpredu, krížový stôl s otočným stolom a obrobkom
export function HovArt() {
  return (
    <Svg>
      <g fillOpacity=".16">
        <path d="M60 160V48q0-26 30-26h60q24 0 24 22v34H110v82z" />
        <rect x="150" y="18" width="26" height="70" rx="3" />
        <rect x="120" y="128" width="170" height="32" rx="3" />
        <rect x="292" y="96" width="20" height="40" rx="2" />
      </g>
      <path d="M163 88v22" fill="none" strokeWidth="6" />
      <rect x="148" y="112" width="34" height="14" rx="2" fillOpacity=".55" />
      <ellipse cx="200" cy="128" rx="62" ry="9" fill="none" />
      <circle cx="96" cy="62" r="14" fill="none" />
      <path d="M96 62l9-6" fill="none" />
      <circle cx="128" cy="146" r="9" fill="none" />
    </Svg>
  );
}

// brúska nožov BBT 350: stredné teleso na stojane, dva kryty kotúčov, naklápacie stoly nad vaňami
export function BenchGrinderArt() {
  return (
    <Svg>
      <g fillOpacity=".16">
        <rect x="135" y="96" width="50" height="64" rx="3" />
        <rect x="132" y="36" width="56" height="60" rx="6" />
        <rect x="96" y="34" width="36" height="56" rx="10" />
        <rect x="188" y="34" width="36" height="56" rx="10" />
        <path d="M40 92h92v14H40zM188 92h92v14H188z" />
      </g>
      <path d="M44 76l70 8M276 76l-70 8" fill="none" strokeWidth="5" />
      <path d="M132 40v48M188 40v48" fill="none" strokeDasharray="4 3" />
      <circle cx="160" cy="58" r="7" fill="none" />
      <path d="M145 112h30v28h-30z" fill="none" />
    </Svg>
  );
}

// vodorovná pásová píla: podstavec, zverák, sklopné rameno s pásom
export function HBandSawArt() {
  return (
    <Svg>
      <g fillOpacity=".16">
        <rect x="50" y="110" width="220" height="50" rx="3" />
        <rect x="60" y="56" width="200" height="30" rx="14" />
      </g>
      <path d="M80 86l160 0" fill="none" strokeWidth="2" strokeDasharray="5 3" />
      <rect x="120" y="94" width="18" height="16" fillOpacity=".5" />
      <rect x="182" y="94" width="18" height="16" fillOpacity=".5" />
      <path d="M40 102h240" fill="none" strokeWidth="5" />
      <path d="M260 70l18 30" fill="none" strokeWidth="4" />
    </Svg>
  );
}

// ohýbačka rúr: ohýbací segment, prídržka a ohnutá rúra
export function PipeBenderArt() {
  return (
    <Svg>
      <g fillOpacity=".16">
        <rect x="70" y="120" width="180" height="40" rx="3" />
      </g>
      <circle cx="170" cy="90" r="34" fillOpacity=".25" />
      <path d="M40 56h130a34 34 0 0 1 34 34v60" fill="none" strokeWidth="9" strokeOpacity=".45" />
      <rect x="98" y="48" width="40" height="16" rx="2" fillOpacity=".5" />
      <path d="M170 90l70-46" fill="none" strokeWidth="6" />
    </Svg>
  );
}

// kovací buchar: dva stojany s baranom nad nákovou a výhňa
export function HammerArt() {
  return (
    <Svg>
      <g fillOpacity=".16">
        <rect x="100" y="20" width="120" height="40" rx="4" />
        <rect x="104" y="60" width="22" height="100" />
        <rect x="194" y="60" width="22" height="100" />
        <rect x="132" y="128" width="56" height="32" />
      </g>
      <rect x="138" y="70" width="44" height="30" rx="2" fillOpacity=".45" />
      <rect x="140" y="116" width="40" height="12" fill="#ff8a1f" fillOpacity=".7" stroke="none" />
      <rect x="250" y="120" width="44" height="40" rx="3" fillOpacity=".2" />
      <path d="M258 120c6-14 22-14 28 0" fill="#ff8a1f" fillOpacity=".5" stroke="none" />
    </Svg>
  );
}

// vláknový laser: kabína s oknami, červený stĺp, panel na ramene
export function LaserArt() {
  return (
    <Svg>
      <g fillOpacity=".16">
        <rect x="74" y="48" width="196" height="104" rx="7" />
      </g>
      <rect x="74" y="98" width="196" height="54" fillOpacity=".5" />
      <rect x="74" y="44" width="40" height="108" rx="6" fill="#d2232e" fillOpacity=".85" stroke="none" />
      <path d="M82 54h16M82 60h16" stroke="#f2b705" strokeWidth="4" />
      <rect x="124" y="58" width="58" height="24" rx="6" fill="#26402c" fillOpacity=".7" />
      <rect x="194" y="58" width="58" height="24" rx="6" fill="#26402c" fillOpacity=".7" />
      <path d="M188 50v46" strokeWidth="1.5" />
      <path d="M238 96l22-20v20z" fill="#111" stroke="none" />
      <path d="M114 100h132" stroke="#d2232e" strokeWidth="4" />
      <path d="M140 112h80" strokeWidth="3" />
      <path d="M42 160V104M30 104h34" fill="none" strokeWidth="3" />
      <rect x="28" y="56" width="30" height="44" rx="5" fillOpacity=".35" />
    </Svg>
  );
}

// súradnicový merací stroj ZEISS PRISMO: podstavec s granitom, zúžený ľavý stĺp, nosník s mechmi, vozík s krytom osi Z,
// pinola so snímačom nad obrobkom, pravá skriňa a ovládací panel s joystickmi
export function CmmArt() {
  return (
    <Svg>
      <rect x="60" y="112" width="190" height="40" rx="4" fillOpacity=".14" />
      <rect x="66" y="152" width="178" height="8" fillOpacity=".7" stroke="none" />
      <rect x="62" y="104" width="160" height="10" fill="#2b2e31" fillOpacity=".8" stroke="none" />
      <rect x="222" y="82" width="34" height="70" rx="3" fillOpacity=".14" />
      <path d="M70 104l12-74h14l-8 74z" fillOpacity=".75" />
      <path d="M226 82V30h24v52" fillOpacity=".14" />
      <rect x="74" y="26" width="178" height="14" fill="#111" fillOpacity=".85" stroke="none" />
      <path
        d="M86 28v10M94 28v10M102 28v10M110 28v10M118 28v10M174 28v10M182 28v10M190 28v10M198 28v10M206 28v10"
        stroke="#555"
        strokeWidth="1"
      />
      <rect x="132" y="8" width="36" height="40" rx="3" fillOpacity=".14" />
      <rect x="143" y="18" width="14" height="10" fill="#141f94" stroke="none" />
      <path d="M150 48v28" strokeWidth="6" />
      <rect x="144" y="74" width="12" height="16" rx="3" fill="#b9bec3" />
      <path d="M150 90v8" strokeWidth="1.5" />
      <circle cx="150" cy="99" r="2.5" fill="#c2122a" stroke="none" />
      <rect x="128" y="99" width="44" height="6" rx="1" fill="#9aa0a6" stroke="none" />
      <rect x="132" y="116" width="46" height="8" rx="2" fillOpacity=".4" />
      <path d="M140 116v-6M170 116v-6" strokeWidth="3" />
    </Svg>
  );
}

// multifunkčný stroj MAZAK INTEGREX: biela kapotáž na tmavom sokli, posuvné dvere s oknami, oranžový pás,
// frézovacia hlava s osou B nad hriadeľom medzi dvoma vretenami, panel SmoothAi a signálny stĺpik
export function IntegrexArt() {
  return (
    <Svg>
      <rect x="20" y="40" width="250" height="110" rx="6" fillOpacity=".12" />
      <rect x="20" y="148" width="250" height="12" fill="#232527" fillOpacity=".85" stroke="none" />
      <rect x="20" y="40" width="250" height="6" fill="#e8501b" stroke="none" />
      <rect x="36" y="58" width="190" height="78" rx="4" fill="#9fb4c4" fillOpacity=".25" />
      <rect x="44" y="96" width="14" height="30" rx="2" fillOpacity=".6" />
      <rect x="58" y="104" width="128" height="14" rx="2" fill="#bfc4c8" />
      <rect x="186" y="96" width="14" height="30" rx="2" fillOpacity=".6" />
      <rect x="112" y="56" width="24" height="30" rx="3" fillOpacity=".5" />
      <path d="M124 86v14" strokeWidth="4" />
      <rect x="232" y="58" width="30" height="78" rx="3" fillOpacity=".2" />
      <rect x="208" y="70" width="18" height="26" rx="2" fill="#1b1d20" stroke="none" />
      <rect x="210" y="72" width="14" height="16" fill="#e8501b" fillOpacity=".7" stroke="none" />
      <path d="M30 40V22" strokeWidth="3" />
      <circle cx="30" cy="20" r="3" fill="#c2122a" stroke="none" />
      <circle cx="30" cy="27" r="3" fill="#e3a21a" stroke="none" />
      <circle cx="30" cy="34" r="3" fill="#2fa34f" stroke="none" />
    </Svg>
  );
}

export function WireEdmArt() {
  return (
    <Svg>
      <rect x="40" y="70" width="190" height="82" rx="5" fillOpacity=".12" />
      <rect x="40" y="148" width="190" height="10" fill="#1b1d20" fillOpacity=".85" stroke="none" />
      <path d="M100 158v-18a35 35 0 0 1 70 0v18" fill="#1b1d20" fillOpacity=".6" stroke="none" />
      <rect x="40" y="22" width="190" height="26" rx="4" fillOpacity=".12" />
      <rect x="54" y="28" width="34" height="14" fill="#f3c300" stroke="none" />
      <rect x="40" y="48" width="190" height="7" fill="#1b1d20" stroke="none" />
      <rect x="62" y="90" width="146" height="40" rx="3" fill="#1f5fbf" fillOpacity=".2" stroke="#1f5fbf" />
      <rect x="110" y="56" width="18" height="34" rx="2" fillOpacity=".5" />
      <path d="M119 90v34" stroke="#d8b04a" strokeWidth="2" />
      <rect x="96" y="118" width="46" height="10" fill="#9ea4aa" stroke="none" />
      <path d="M230 40c18 0 22 14 22 30v18" strokeWidth="4" />
      <rect x="240" y="86" width="26" height="36" rx="3" fill="#1b1d20" fillOpacity=".85" />
      <rect x="244" y="90" width="18" height="26" fill="#eef1f4" stroke="none" />
      <path d="M220 22V8" strokeWidth="2" />
      <circle cx="220" cy="7" r="3" fill="#2fa34f" stroke="none" />
    </Svg>
  );
}
