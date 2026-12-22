// Schematické kresby základných strojov do kariet menu (320 × 180) v odtieňoch jednej farby (currentColor).
// Plochy majú tri tóny (triedy t1 – t3 v app.css) a sú nepriehľadné, takže bližší diel zakryje vzdialenejší;
// trieda d = tenké čiary detailov. Podlaha je vo výške 160.
const Svg = ({ children }) => (
  <svg
    className="art-classic"
    viewBox="0 0 320 180"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinejoin="round"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M20 160h280" />
    {children}
  </svg>
);
// ručné koleso s ramenami a rukoväťou
const Wheel = ({ x, y, r = 9 }) => (
  <>
    <circle className="t1" cx={x} cy={y} r={r} />
    <path className="d" d={`M${x} ${y}v${-r}M${x} ${y}l${r * 0.87} ${r * 0.5}M${x} ${y}l${-r * 0.87} ${r * 0.5}`} />
    <circle className="t4" cx={x} cy={y} r={r * 0.24} />
    <circle className="t4" cx={x + r * 0.62} cy={y - r * 0.62} r="1.6" />
  </>
);
// páka s guľou
const Lever = ({ x, y, dx, dy }) => (
  <>
    <path d={`M${x} ${y}l${dx} ${dy}`} />
    <circle className="t4" cx={x + dx} cy={y + dy} r="2.6" />
    <circle className="t2" cx={x} cy={y} r="3" />
  </>
);
// ovládací panel: displej a rad tlačidiel
const Panel = ({ x, y, w = 20, h = 28 }) => (
  <>
    <rect className="t2" x={x} y={y} width={w} height={h} rx="2" />
    <rect className="t3 d1" x={x + 4} y={y + 4} width={w - 8} height={h * 0.28} rx="1" />
    <path
      d={`M${x + 6} ${y + h * 0.58}h.01M${x + w - 6} ${y + h * 0.58}h.01M${x + 6} ${y + h * 0.8}h.01M${x + w - 6} ${y + h * 0.8}h.01`}
      strokeWidth="3.4"
    />
  </>
);
// lampa na ramene
const Lamp = ({ x, y, dir = 1 }) => (
  <>
    <path className="d" d={`M${x} ${y}v-18l${dir * 16} -4`} />
    <path className="t3 d1" d={`M${x + dir * 12} ${y - 24}l${dir * 8} 2 ${dir * 3} 9h${-dir * 14}z`} />
  </>
);
// digitálne odmeriavanie
const Dro = ({ x, y }) => (
  <>
    <rect className="t2" x={x} y={y} width="30" height="13" rx="2" />
    <path className="d" d={`M${x + 5} ${y + 4.5}h16M${x + 5} ${y + 8.5}h20`} />
  </>
);
// vetracie štrbiny
const Vents = ({ x, y, w = 18, n = 4 }) => (
  <path className="d" d={Array.from({ length: n }, (_, i) => `M${x} ${y + i * 5}h${w}`).join('')} />
);

export function LatheArt() {
  return (
    <Svg>
      <Lamp x={60} y={38} />
      <path className="d" d="M196 96V32" />
      <Dro x={181} y={20} />
      <path className="t1" d="M34 112h50v48H34zM236 112h48v48h-48z" />
      <path className="t1" d="M84 132h152v8H84z" />
      <path className="t1" d="M28 97h266v15H28z" />
      <path className="d" d="M98 102h196M84 118h152M84 123h152" />
      <path className="t1" d="M28 40h70v57H28z" />
      <path className="t1" d="M28 97h70v24H28z" />
      <path className="d" d="M34 45h26v14H34zM34 50h26M34 54h26M43 45v14M51 45v14" />
      <Lever x={74} y={56} dx={9} dy={-6} />
      <Lever x={44} y={76} dx={-7} dy={8} />
      <Lever x={64} y={76} dx={7} dy={8} />
      <path d="M42 108h.01M54 108h.01M66 108h.01" strokeWidth="5" />
      <Vents x={48} y={134} w={22} />
      <path className="t2" d="M98 46h15v46H98z" />
      <path className="t3" d="M113 51h7v9h-7zM113 78h7v9h-7z" />
      <path className="t3" d="M113 62h92v14h-92z" />
      <path className="d" d="M150 62v14" />
      <path className="t1" d="M222 56h38v41h-38z" />
      <path className="t2" d="M214 63h8v12h-8z" />
      <path className="t4" d="m205 69 9-4v8z" />
      <path className="d" d="M228 88h26M240 56v-8" />
      <Lever x={234} y={64} dx={5} dy={-14} />
      <Wheel x={270} y={69} r={10} />
      <path className="t1" d="M130 97h58v33h-58z" />
      <path className="t2" d="M138 88h44v9h-44z" />
      <path className="t3" d="M150 74h22v14h-22z" />
      <path className="t4" d="M156 76h-4l-7-1 4 5h7z" />
      <path className="d" d="M156 74v-5M166 74v-5" />
      <Wheel x={146} y={114} r={9} />
      <Lever x={172} y={112} dx={8} dy={8} />
    </Svg>
  );
}

export function MillArt() {
  return (
    <Svg>
      <path className="d" d="M128 34V22" />
      <Dro x={113} y={9} />
      <path className="t1" d="M100 149h128v11H100z" />
      <path className="t1" d="M108 40q0-8 8-8h38v117h-46z" />
      <Panel x={114} y={48} w={22} h={34} />
      <Vents x={116} y={122} w={18} />
      <path className="t1" d="M150 34q0-10 10-10h34q12 0 12 12v24h-56z" />
      <path className="d" d="M150 46h56M158 30h22" />
      <Lever x={196} y={52} dx={14} dy={8} />
      <path className="t2" d="M174 60h22v8h-22z" />
      <path className="t3" d="M179 68h12v6h-12z" />
      <path className="t4" d="M182 74h6v9h-6z" />

      <path d="M185 140v9" strokeWidth="5" />
      <path className="t1" d="M150 110h68v30h-68z" />
      <path className="t1" d="M146 102h78v8h-78z" />
      <path className="t2" d="M62 92h236v10H62z" />
      <path className="d" d="M66 96.500h228" />
      <path className="t2" d="M160 84h50v8h-50z" />
      <path className="t3" d="M164 77h8v7h-8zM200 77h8v7h-8zM172 80h28v4h-28z" />
      <Wheel x={54} y={97} r={9} />
      <Wheel x={306} y={97} r={9} />
      <Wheel x={202} y={125} r={9} />
      <path className="d" d="M156 116h24v18h-24zM162 122h.01M168 122h.01M174 122h.01" />
      <Lever x={168} y={129} dx={-10} dy={10} />
    </Svg>
  );
}

export function SvArt() {
  return (
    <Svg>
      <Lamp x={52} y={50} />
      <path className="t1" d="M30 124h60v36H30zM232 124h54v36h-54z" />
      <path className="t1" d="M90 142h142v8H90z" />
      <path className="t1" d="M30 108h260v16H30z" />
      <path className="d" d="M98 113h192M90 129h142M90 134h142" />
      <path className="t1" d="M30 58q0-8 8-8h50q8 0 8 8v50H30z" />
      <path className="t2" d="M30 108h66v18H30z" />
      <circle className="t2" cx="46" cy="70" r="8" />
      <circle className="t2" cx="68" cy="70" r="8" />
      <path className="d" d="m46 70 4-5M68 70v-6M38 88h30v13H38zM38 94h30M48 88v13M58 88v13" />
      <Lever x={82} y={90} dx={6} dy={-10} />
      <path d="M42 117h.01M56 117h.01M70 117h.01M84 117h.01" strokeWidth="5" />
      <Vents x={42} y={136} w={34} />
      <Vents x={244} y={136} w={30} />
      <path className="t2" d="M96 58h14v44H96z" />
      <path className="t3" d="M110 63h6v9h-6zM110 88h6v9h-6z" />
      <path className="t3" d="M110 75h108v10H110z" />
      <path className="t1" d="M234 66h38v42h-38z" />
      <path className="t2" d="M227 74h7v12h-7z" />
      <path className="t4" d="m218 80 9-4v8z" />
      <Lever x={246} y={74} dx={4} dy={-14} />
      <path className="d" d="M240 98h26" />
      <Wheel x={282} y={80} r={9} />
      <path className="t1" d="M142 108h54v30h-54z" />
      <path className="t2" d="M150 100h40v8h-40z" />
      <path className="t3" d="M160 87h20v13h-20z" />
      <path className="t4" d="M165 89h-5l-6-1 4 5h7z" />
      <path className="d" d="M165 87v-5M175 87v-5" />
      <Wheel x={156} y={123} r={9} />
      <Lever x={182} y={122} dx={8} dy={7} />
    </Svg>
  );
}

export function KaruselArt() {
  return (
    <Svg>
      <path className="t1" d="M44 32h26v116H44zM250 32h26v116h-26z" />
      <path className="t1" d="M40 18h240v15H40z" />
      <path className="d" d="M50 42v98M64 42v98M256 42v98M270 42v98M52 25h216" />
      <path className="t2" d="M106 38h20v24h-20zM194 38h20v24h-20z" />
      <path className="t1" d="M58 60h204v19H58z" />
      <path className="d" d="M62 66h196M62 73h196" />
      <path className="t2" d="M98 55h36v30H98zM186 55h36v30h-36z" />
      <Wheel x={116} y={70} r={8} />
      <Wheel x={204} y={70} r={8} />
      <path className="t3" d="M110 85h12v14h-12zM198 85h12v10h-12z" />
      <path className="t4" d="M113 99h6l-1 9h-4zM201 95h6l-1 9h-4z" />
      <path className="t3" d="M106 110h108v20H106z" />
      <path className="d" d="M106 116h108" />
      <path className="t2" d="M92 119h14v11H92zM214 119h14v11h-14z" />
      <path className="t2" d="M70 130h180v13H70z" />
      <path className="d" d="M84 130v13M104 130v13M126 130v13M148 130v13M172 130v13M194 130v13M216 130v13M236 130v13" />
      <path className="t1" d="M48 143h224v17H48z" />
      <path className="d" d="M60 152h200" />
      <path className="d" d="M276 74h12v6" />
      <Panel x={279} y={80} w={19} h={30} />
    </Svg>
  );
}

// kotúčová fréza na tŕni medzi stojanom a podperou, otočný stôl na konzole
export function FguArt() {
  return (
    <Svg>
      <path className="t1" d="M38 149h190v11H38z" />
      <path className="t1" d="M46 44h56v105H46z" />
      <path className="t1" d="M38 26h204v18H38z" />
      <path className="d" d="M44 31h192M44 39h192" />
      <Panel x={54} y={54} w={22} h={34} />
      <Lever x={88} y={82} dx={8} dy={-9} />
      <Vents x={56} y={118} w={26} />
      <path className="t2" d="M102 56h9v26h-9z" />
      <path className="t3" d="M111 64h110v9H111z" />
      <path className="d" d="M122 64v9M134 64v9M184 64v9M196 64v9M208 64v9" />
      <path className="t2" d="M212 44h20v34q-10 8-20 0z" />
      <circle className="t3" cx="222" cy="68" r="5" />
      <circle className="t2" cx="160" cy="68" r="18" />
      <circle cx="160" cy="68" r="20" strokeWidth="4" strokeDasharray="4 4.4" strokeLinecap="butt" />
      <circle className="t4" cx="160" cy="68" r="4" />
      <path d="M156 143v6" strokeWidth="6" />
      <path className="t1" d="M102 114h104v29H102z" />
      <path className="t1" d="M112 106h92v8h-92z" />
      <path className="d" d="M124 110h.01M136 110h.01M148 110h.01M160 110h.01M172 110h.01M184 110h.01" />
      <path className="t2" d="M66 96h196v10H66z" />
      <path className="d" d="M70 100.500h188" />
      <path className="t3" d="M138 88h44v8h-44z" />
      <Wheel x={271} y={101} r={9} />
      <Wheel x={190} y={129} r={9} />
      <Lever x={124} y={128} dx={-9} dy={9} />
    </Svg>
  );
}

// zvislá hlava natočená podľa uhlovej stupnice
export function FnkArt() {
  return (
    <Svg>
      <path className="t1" d="M52 149h180v11H52z" />
      <path className="t1" d="M60 48h72v101H60z" />
      <path className="t1" d="M52 28h150v20H52z" />
      <path className="d" d="M58 34h132M58 42h132" />
      <Panel x={70} y={60} w={22} h={34} />
      <Vents x={72} y={116} w={26} />
      <Lever x={114} y={72} dx={9} dy={-9} />
      <g transform="rotate(-20 200 46)">
        <path className="t2" d="M190 6h20v22h-20z" />
        <path className="d" d="M194 6v22M200 6v22M206 6v22" />
        <path className="t1" d="M184 26h32v42h-32z" />
        <path className="t2" d="M191 68h18v9h-18z" />
        <path className="t3" d="M195 77h10v7h-10z" />
        <path className="t4" d="M197.5 84h5v11h-5z" />
        <Lever x={208} y={58} dx={13} dy={6} />
      </g>
      <circle className="t2" cx="200" cy="46" r="13" />
      <path
        className="d"
        d="M200 36v3M207 38.500l-1.800 2.400M193 38.500l1.800 2.400M210 46h-3M190 46h3M200 46l-3.5 9"
      />
      <path d="M166 143v6" strokeWidth="6" />
      <path className="t1" d="M132 112h62v31h-62z" />
      <path className="t2" d="M118 101h148v11H118z" />
      <path className="d" d="M122 106h140" />
      <path className="t2" d="M186 93h54v8h-54z" />
      <path className="t3" d="M190 86h9v7h-9zM227 86h9v7h-9zM199 89h28v4h-28z" />
      <Wheel x={275} y={107} r={9} />
      <Wheel x={178} y={128} r={9} />
      <path className="d" d="M140 120h20M140 126h20M140 132h20" />
    </Svg>
  );
}

export function DrillArt() {
  return (
    <Svg>
      <path className="t1" d="M100 148h118v12H100z" />
      <path className="d" d="M110 152h44M110 156h44" />
      <path className="t2" d="M166 50h13v98h-13z" />
      <path className="t2" d="M160 140h25v8h-25z" />
      <path className="t1" d="M210 26h32v30h-32z" />
      <path className="d" d="M218 26v30M225 26v30M232 26v30" />
      <path className="t1" d="M116 18h94q4 0 4 4v10h-98z" />
      <path className="t1" d="M116 32h92v34h-92z" />
      <path className="d" d="M124 25h60" />
      <Panel x={182} y={36} w={19} h={26} />
      <path className="d" d="M142 38h30v10h-30zM142 43h30M152 38v10M162 38v10" />
      <path className="t2" d="M126 66h18v13h-18z" />
      <path className="t3" d="M129 79h12v8h-12z" />
      <path className="t4" d="M133.5 87h3l-.5 10-1 3-1-3z" />
      <Lever x={122} y={50} dx={-24} dy={-14} />
      <Lever x={122} y={50} dx={-20} dy={18} />
      <Lever x={122} y={50} dx={10} dy={-20} />
      <circle className="t2" cx="122" cy="50" r="6" />
      <path className="t2" d="M158 106h28v18h-28z" />
      <path className="t1" d="M100 106h72v8h-72z" />
      <path className="t3" d="M116 100h38v6h-38z" />
      <path className="d" d="M108 110h40" />
      <Lever x={180} y={115} dx={16} dy={13} />
    </Svg>
  );
}

export function HobberArt() {
  return (
    <Svg>
      <path className="t1" d="M28 149h254v11H28z" />
      <path className="t1" d="M42 26h54v123H42z" />
      <path className="d" d="M88 34v108M82 34v108" />
      <Panel x={50} y={40} w={22} h={34} />
      <circle className="t2" cx="60" cy="104" r="11" />
      <circle className="t2" cx="66" cy="124" r="8" />
      <circle className="t4" cx="60" cy="104" r="2" />
      <circle className="t4" cx="66" cy="124" r="2" />
      <circle className="d" cx="60" cy="104" r="8" strokeDasharray="1 2.5" />
      <path className="t2" d="M92 64h36v52H92z" />
      <Wheel x={110} y={78} r={8} />
      <path className="t1" d="M120 84h12v32h-12z" />
      <rect className="t3" x="130" y="82" width="22" height="34" rx="5" />
      <path className="d" d="m131 90 20 6M131 97l20 6M131 104l20 6M134 111l12 4" />
      <path className="t2" d="M181 46h8v74h-8z" />
      <path className="t2" d="M157 88h56v20h-56z" />
      <path className="d" d="M162 88v20M168 88v20M174 88v20M181 88v20M189 88v20M196 88v20M202 88v20M208 88v20" />
      <path className="t3" d="M176 80h18v8h-18zM174 108h22v8h-22z" />
      <path className="t1" d="M234 34h28v115h-28z" />
      <path className="d" d="M241 42v98M255 42v98" />
      <path className="t2" d="M174 36h70v12h-70z" />
      <path className="t2" d="M150 116h70v9h-70z" />
      <path className="t1" d="M144 125h82v24h-82z" />
      <path className="d" d="M150 120.500h64" />
      <Wheel x={210} y={137} r={8} />
      <path className="d" d="M152 133h36M152 140h36" />
    </Svg>
  );
}

export function HovArt() {
  return (
    <Svg>
      <path className="t1" d="M52 160V52q0-32 32-32h62q26 0 26 26v36h-60v78z" />
      <path className="d" d="M62 152V54q0-24 24-24h50" />
      <circle className="t2" cx="88" cy="58" r="16" />
      <path className="d" d="M88 58 98 48M78 58a10 10 0 0 1 20 0" />
      <circle className="t4" cx="88" cy="58" r="2.5" />
      <Panel x={70} y={92} w={24} h={34} />
      <path className="t2" d="M142 14h32v76h-32z" />
      <path className="d" d="M149 18v68M167 18v68" />
      <path className="t3" d="M149 62h18v36h-18z" />
      <path className="t4" d="M155 98h6v14h-9z" />
      <path className="t3" d="M148 114h40v11h-40z" />
      <path className="d" d="M161 114v11M175 114v11" />
      <path className="t2" d="M116 125h126v9H116z" />
      <path
        d="M126 129.500h.01M138 129.500h.01M150 129.500h.01M162 129.500h.01M174 129.500h.01M186 129.500h.01M198 129.500h.01M210 129.500h.01M222 129.500h.01M234 129.500h.01"
        strokeWidth="2.5"
      />
      <path className="t1" d="M110 134h152v11H110z" />
      <path className="t1" d="M100 145h188v15H100z" />
      <Wheel x={272} y={138} r={10} />
      <Lever x={234} y={139} dx={14} dy={-14} />
      <path className="d" d="M108 152h150" />
    </Svg>
  );
}

export function RadialArt() {
  return (
    <Svg>
      <path className="t1" d="M36 148h248v12H36z" />
      <path className="d" d="M108 154h168" />
      <path className="t2" d="M62 16h26v124H62z" />
      <path className="t1" d="M54 136h42v12H54z" />
      <path d="M58 142h.01M70 142h.01M82 142h.01M92 142h.01" strokeWidth="3" />
      <path className="t2" d="M66 6h18v10H66z" />
      <path className="t1" d="M52 34h46v36H52z" />
      <path className="t1" d="M98 36h176v22H98z" />
      <path className="d" d="M98 42h176M98 52h176" />
      <Lever x={66} y={60} dx={-12} dy={12} />
      <path className="t2" d="M178 12h26v18h-26z" />
      <path className="d" d="M185 12v18M191 12v18M197 12v18" />
      <path className="t1" d="M164 30h54v58h-54z" />
      <path className="d" d="M170 36h24v12h-24zM170 42h24M182 36v12" />
      <Lever x={204} y={66} dx={18} dy={-10} />
      <Lever x={204} y={66} dx={16} dy={14} />
      <Lever x={204} y={66} dx={-6} dy={18} />
      <path d="M174 60h.01M184 60h.01M174 70h.01M184 70h.01" strokeWidth="4" />
      <path className="t2" d="M178 88h16v9h-16z" />
      <path className="t3" d="M181 97h10v6h-10z" />
      <path className="t4" d="M184 103h4l-.5 8-1.5 3-1.5-3z" />
      <path className="t3" d="M164 113h48v8h-48z" />
      <path className="t1" d="M152 121h88v27h-88z" />
      <path className="d" d="M160 128h72M160 135h72M160 142h72" />
    </Svg>
  );
}

export function HorizArt() {
  return (
    <Svg>
      <path className="t1" d="M22 149h272v11H22z" />
      <path className="d" d="M96 154h190" />
      <path className="t1" d="M32 20h50v129H32z" />
      <path className="t2" d="M40 10h20v10H40z" />
      <path className="d" d="M72 28v114M78 28v114" />
      <Panel x={39} y={36} w={22} h={34} />
      <Vents x={40} y={120} w={22} />
      <path className="t1" d="M58 62h52v44H58z" />
      <path className="d" d="M64 68h20v10H64zM64 73h20" />
      <Wheel x={74} y={93} r={8} />
      <circle className="t2" cx="104" cy="84" r="16" />
      <path className="t2" d="M106 72h14v24h-14z" />
      <path className="t3" d="M120 78h42v12h-42z" />
      <path className="t4" d="M152 90h5l2 7h-5z" />
      <path className="t2" d="M172 60h78v56h-78z" />
      <path className="d" d="M172 72h78M172 104h78" />
      <circle className="t3" cx="211" cy="88" r="10" />
      <path className="d" d="M162 84h10" strokeDasharray="4 3" />
      <path className="t2" d="M160 116h102v9H160z" />
      <path className="d" d="M166 120.500h90" />
      <path className="t1" d="M168 125h86v10h-86zM144 135h136v14H144z" />
      <Wheel x={268} y={142} r={9} />
      <path className="d" d="M152 142h92" />
    </Svg>
  );
}

export function FolderArt() {
  return (
    <Svg>
      <path className="t1" d="m42 26 18 0 0 90-14 44H34l8-44zM260 26h18v90l8 44h-12l-14-44z" />
      <path d="M46 138h228" />
      <path className="t1" d="M62 66V50q98-28 196 0v16z" />
      <path className="d" d="M74 58q86-22 172 0" />
      <path className="t2" d="M56 66h208v18H56z" />
      <path className="d" d="M88 66v18M120 66v18M152 66v18M184 66v18M216 66v18M244 66v18" />
      <path className="t4" d="M60 84h200l-6 5H66z" />
      <path className="t3" d="m62 92 92 0 0-3H62z" />
      <path className="t1" d="M56 93h208v15H56z" />
      <path className="d" d="M64 100h192M100 104h.01M160 104h.01M220 104h.01" />
      <path className="d" d="M108 108v36h104v-36" />
      <path d="M108 144h104" strokeWidth="3" />
      <path className="t3" d="M66 16h7v34h-7zM247 16h7v34h-7z" />
      <circle className="t4" cx="69.5" cy="13" r="4" />
      <circle className="t4" cx="250.5" cy="13" r="4" />
      <path d="M278 84h10" strokeWidth="4" />
      <Wheel x={292} y={84} r={11} />
      <path className="d" d="M46 40h10M46 48h10M264 40h10M264 48h10" />
    </Svg>
  );
}

export function ShearArt() {
  return (
    <Svg>
      <path className="t1" d="M66 38h188v22H66z" />
      <path className="d" d="M76 49h40M204 49h40" />
      <path className="t2" d="M66 60h188v24L66 72z" />
      <path className="t4" d="m66 72 188 12v5L66 77z" />
      <path
        className="t2 d1"
        d="M78 78h9v14h-9zM100 79h9v13h-9zM122 80h9v12h-9zM144 82h9v10h-9zM166 83h9v9h-9zM188 84h9v8h-9zM210 86h9v6h-9zM232 87h9v5h-9z"
      />
      <path className="t3" d="M62 92h196v6H62z" />
      <path className="t1" d="M66 98h188v40H66z" />
      <path className="d" d="M76 106h168M76 130h168" />
      <path className="t2" d="M92 98h12v18l-6 8h-6zM216 98h12v26h-6l-6-8z" />
      <path className="t1" d="M36 30h32v130H36zM252 30h32v130h-32z" />
      <path className="d" d="M68 88H54q-8 0-8 8t8 8h14M252 88h14q8 0 8 8t-8 8h-14" />
      <Panel x={41} y={42} w={22} h={34} />
      <circle className="t2" cx="268" cy="56" r="11" />
      <path className="d" d="m268 56 5-6M260 56a8 8 0 0 1 16 0" />
      <Vents x={42} y={126} w={20} />
      <Vents x={258} y={126} w={20} />
      <path className="t3" d="m138 152 6-7h34l6 7v8h-46z" />
      <path className="d" d="M146 152h30" />
    </Svg>
  );
}

export function PressArt() {
  return (
    <Svg>
      <circle className="t1" cx="208" cy="48" r="36" />
      <circle className="d" cx="208" cy="48" r="29" />
      <path className="d" d="M208 48V19M208 48l25 14.500M208 48l-25 14.5" />
      <circle className="t3" cx="208" cy="48" r="8" />
      <path className="t1" d="M106 160v-56h28V88h-22V16h74q6 0 6 6v66h-10v16h20v56z" />
      <path className="d" d="M118 24h40v12h-40zM118 30h40M131 24v12M145 24v12" />
      <Lever x={176} y={34} dx={8} dy={-8} />
      <path className="t2" d="M124 44h46v34h-46z" />
      <path className="d" d="M130 44v34M164 44v34" />
      <path className="t3" d="M132 78h30v7h-30z" />
      <path className="t4" d="M142 85h10v9h-10z" />
      <path className="t3" d="M124 98h46v6h-46z" />
      <path d="M82 97h42M170 97h34" strokeWidth="2.5" />
      <path className="t2" d="M92 104h112v11H92z" />
      <path className="d" d="M98 109.500h100" />
      <path className="d" d="M120 126h50v24h-50zM128 134h34M128 142h34" />
      <path className="t1" d="M236 98h38v62h-38z" />
      <Panel x={243} y={105} w={24} h={36} />
      <path className="d" d="M243 149h24M243 154h24M202 140h34" />
      <path className="t3" d="m56 153 7-7h22v14H56z" />
    </Svg>
  );
}

export function BenderArt() {
  return (
    <Svg>
      <path className="t1" d="M84 96h152v58H84z" />
      <path className="t1" d="M94 154h16v6H94zM210 154h16v6h-16z" />
      <path className="t2" d="M74 87h172v9H74z" />
      <path className="d" d="M96 106h76v38H96zM104 114h60M104 121h60M104 128h60" />
      <Panel x={192} y={104} w={28} h={40} />
      <path className="t2" d="M150 34h20v54h-20z" />
      <path className="d" d="M155 40v40M165 40v40" />
      <path className="t2" d="M153 20h14v14h-14z" />
      <path d="M44 112C82 78 120 48 160 46s78 32 116 66" strokeWidth="6" />
      {[
        [122, 78],
        [198, 78],
        [160, 58],
      ].map(([x, y]) => (
        <g key={x}>
          <circle className="t2" cx={x} cy={y} r="16" />
          <circle className="d" cx={x} cy={y} r="11" />
          <path className="d" d={`M${x} ${y - 11}v5M${x} ${y + 11}v-5M${x - 11} ${y}h5M${x + 11} ${y}h-5`} />
          <circle className="t4" cx={x} cy={y} r="3.5" />
        </g>
      ))}
      <path className="t3" d="m258 153 6-7h20l6 7v7h-32z" />
      <path className="d" d="M274 147v13M236 150q12 8 22 6" />
    </Svg>
  );
}

export function PlateRollArt() {
  return (
    <Svg>
      <path d="M130 114a54 54 0 1 1 66 -4" strokeWidth="5" />
      <path className="t1" d="M44 153h232v7H44z" />
      <path className="t1" d="M92 153v-19l12-14 5-56h22l4 32h50l4-32h22l5 56 12 14v19z" />
      <path className="d" d="M106 144h108M116 72l-4 46M204 72l4 46" />
      <circle className="t2" cx="160" cy="92" r="17" />
      <circle className="d" cx="160" cy="92" r="11" />
      <circle className="t2" cx="136" cy="127" r="14" />
      <circle className="d" cx="136" cy="127" r="9" />
      <circle className="t2" cx="184" cy="127" r="14" />
      <circle className="d" cx="184" cy="127" r="9" />
      <path className="t4" d="M160 88.500a3.5 3.5 0 1 0 .01 0M136 124a3 3 0 1 0 .01 0M184 124a3 3 0 1 0 .01 0" />
      <path className="d" d="m126 104 6 5-7 3M194 104l-6 5 7 3" />
      <path className="t2" d="M116 56h8v12h-8zM196 56h8v12h-8z" />
      <path className="t1" d="M238 118h36v35h-36z" />
      <circle className="t2" cx="250" cy="135" r="9" />
      <path className="d" d="M262 126v20M267 126v20M241 135h-13" />
      <path className="d" d="M66 112v41" />
      <Panel x={54} y={78} w={24} h={36} />
    </Svg>
  );
}

export function GrinderArt() {
  return (
    <Svg>
      <path className="t1" d="M196 14h42v78h-42z" />
      <path className="d" d="M204 20v66M230 20v66" />
      <Wheel x={217} y={30} r={10} />
      <path className="t1" d="M150 42h56v30h-56z" />
      <path className="d" d="M178 48h20M178 54h20M178 60h20" />
      <circle className="t2" cx="158" cy="56" r="21" />
      <circle className="d" cx="158" cy="56" r="15" />
      <circle className="t4" cx="158" cy="56" r="4" />
      <path className="t1" d="M132 56a26 26 0 0 1 52 0h-8a18 18 0 0 0-36 0z" />
      <path className="d" d="m146 78-14 4M143 74l-15 0" />
      <path className="t3" d="M132 77h48v6h-48z" />
      <path className="t2" d="M104 83h106v7H104z" />
      <path
        className="d"
        d="M112 83v7M120 83v7M128 83v7M136 83v7M144 83v7M152 83v7M160 83v7M168 83v7M176 83v7M184 83v7M192 83v7M200 83v7"
      />
      <path className="t1" d="M36 90h248v11H36z" />
      <path className="d" d="M42 95.500h236" />
      <path className="t2" d="M36 74h12v16H36zM272 74h12v16h-12z" />
      <path className="t1" d="M68 101h184v59H68z" />
      <Wheel x={96} y={124} r={13} />
      <Wheel x={132} y={122} r={10} />
      <Panel x={198} y={110} w={30} h={38} />
      <path className="d" d="M78 150h84" />
    </Svg>
  );
}

// ostrenie noža: hrnčekový kotúč na otočnej hlave, nôž v sklopnom držiaku
export function ToolGrinderArt() {
  return (
    <Svg>
      <path className="t1" d="M92 112h136v48H92z" />
      <Panel x={104} y={120} w={22} h={32} />
      <path className="d" d="M178 122h38v28h-38zM186 130h22M186 136h22M186 142h22" />
      <path className="t1" d="M64 101h196v11H64z" />
      <path className="d" d="M70 106.500h184" />
      <path className="t1" d="M130 74h34v27h-34z" />
      <path className="d" d="M130 81h34M130 88h34M130 95h34" />
      <path className="t1" d="M98 38h68q8 0 8 8v20q0 8-8 8H98z" />
      <path className="t2" d="M84 42h14v28H84z" />
      <path className="d" d="M108 46h40M108 53h40M108 60h40" />
      <circle className="t2" cx="146" cy="56" r="10" />
      <path className="d" d="M146 48v3M154 56h-3M138 56h3M146 56l5 5" />
      <path className="t2" d="M174 50h9v12h-9z" />
      <path className="t3" d="m183 40 14-5v42l-14-5z" />
      <path className="d" d="m187 41v30" />
      <path className="t2" d="M212 84h28v17h-28z" />
      <path className="t3" d="m204 62 34 14-5 11-34-14z" />
      <path className="t4" d="m198 60 14 5-3 6-10-4z" />
      <path className="d" d="M218 101V90a10 10 0 0 1 18 0" />
      <Lever x={236} y={92} dx={14} dy={-8} />
      <path className="d" d="m199 74 6 10M202 72l9 9" />
      <Wheel x={272} y={106} r={10} />
      <Wheel x={152} y={134} r={10} />
      <Lamp x={118} y={38} />
    </Svg>
  );
}

export function CenterlessArt() {
  return (
    <Svg>
      <path className="t1" d="M36 110h248v50H36z" />
      <path className="d" d="M96 118v36M146 118v36M196 118v36M246 118v36" />
      <Panel x={108} y={118} w={28} h={34} />
      <path className="d" d="M206 126h30M206 133h30M206 140h30" />
      <path className="t1" d="M44 34h72v76H44z" />
      <path className="d" d="M50 42h20v10H50zM50 47h20" />
      <circle className="t2" cx="112" cy="74" r="35" />
      <circle className="d" cx="112" cy="74" r="28" />
      <circle className="t3" cx="112" cy="74" r="11" />
      <circle className="t4" cx="112" cy="74" r="4" />
      <path className="t1" d="M216 52h60v58h-60z" />
      <circle className="t2" cx="202" cy="82" r="25" />
      <circle className="d" cx="202" cy="82" r="18" />
      <circle className="t3" cx="202" cy="82" r="8" />
      <circle className="t4" cx="202" cy="82" r="3" />
      <path className="d" d="M236 62h30M236 69h30" />
      <Wheel x={258} y={90} r={10} />
      <path className="t3" d="M152 96h20v14h-20z" />
      <path className="t4" d="m156 96 0-6 12 3v3z" />
      <circle className="t3" cx="162" cy="78" r="13" />
      <path className="d" d="M156 72a9 9 0 0 1 9-3M162 78h.01" />
    </Svg>
  );
}

export function BenchGrinderArt() {
  return (
    <Svg>
      <path className="t1" d="M122 154h76v6h-76z" />
      <path className="t1" d="M136 96h48v58h-48z" />
      <Vents x={147} y={132} w={26} />
      <path className="t2" d="M36 94h96v13q-48 8-96 0zM188 94h96v13q-48 8-96 0z" />
      <path className="d" d="M46 100h78M196 100h78" />
      <path className="t1" d="M130 34q0-6 6-6h48q6 0 6 6v62h-60z" />
      <Panel x={148} y={62} w={24} h={30} />
      <path className="d" d="M142 38h36M142 44h36M142 50h36" />
      <path className="t1" d="M92 44q0-14 14-14h18v62H92zM228 44q0-14-14-14h-18v62h32z" />
      <path className="t3" d="M124 34h7v54h-7zM189 34h7v54h-7z" />
      <path className="d" d="M100 48q0-10 10-10M220 48q0-10-10-10" />
      <path className="t3" d="m40 78 84-4v7l-84 4zM280 78l-84-4v7l84 4z" />
      <path className="t4" d="m96 68 26 3v4l-26 0zM224 68l-26 3v4l26 0z" />
      <path className="d" d="M66 85a18 18 0 0 0 16 9M254 85a18 18 0 0 1-16 9" />
      <Lever x={72} y={88} dx={-12} dy={-2} />
      <Lever x={248} y={88} dx={12} dy={-2} />

      <Wheel x={160} y={118} r={9} />
    </Svg>
  );
}

export function CylGrinderArt() {
  return (
    <Svg>
      <path className="t1" d="M146 20h72v46h-72z" />
      <path className="d" d="M196 28h16M196 34h16M196 40h16M196 46h16" />
      <circle className="t2" cx="160" cy="48" r="32" />
      <circle className="d" cx="160" cy="48" r="25" />
      <circle className="t3" cx="160" cy="48" r="10" />
      <circle className="t4" cx="160" cy="48" r="4" />
      <path className="t1" d="M122 48a38 38 0 0 1 76 0h-8a30 30 0 0 0-60 0z" />
      <path className="t3" d="M100 80h120v10H100z" />
      <path className="d" d="M178 80v10M112 80v10" />
      <path className="d" d="m150 91-7 9M160 91v9M170 91l7 9" />
      <path className="t1" d="M50 62h38v40H50z" />
      <path className="t2" d="M88 72h8v26h-8z" />
      <path className="t4" d="m96 85 6-3v6zM224 85l-6-3v6z" />
      <path className="d" d="M56 68h22v9H56zM56 88h.01M66 88h.01" strokeLinecap="round" />
      <path className="t1" d="M232 68h36v34h-36z" />
      <path className="t2" d="M224 79h8v12h-8z" />
      <Lever x={246} y={78} dx={6} dy={-16} />
      <path className="d" d="M238 94h24" />
      <path className="t2" d="M42 102h236v9H42z" />
      <path className="d" d="M48 106.500h224" />
      <path className="t1" d="M28 111h264v41H28zM36 152h248v8H36z" />
      <Wheel x={112} y={130} r={12} />
      <Wheel x={160} y={130} r={14} />
      <Panel x={222} y={116} w={40} h={30} />
      <path className="d" d="M42 122h42v20H42zM50 129h26M50 135h26" />
    </Svg>
  );
}

export function ShaperArt() {
  return (
    <Svg>
      <path className="t1" d="M26 151h252v9H26z" />
      <path className="t1" d="M50 58h112v93H50z" />
      <circle className="t2" cx="82" cy="106" r="25" />
      <circle className="d" cx="82" cy="106" r="19" />
      <path d="M82 106 94 94M70 118l24-24" strokeWidth="4" />
      <circle className="t4" cx="82" cy="106" r="3.5" />
      <Panel x={120} y={70} w={24} h={34} />
      <path className="d" d="M118 118h34M118 125h34M118 132h34" />
      <rect className="t1" x="34" y="34" width="166" height="24" rx="11" />
      <path className="d" d="M46 42h150M46 50h150" />
      <Lever x={106} y={34} dx={9} dy={-12} />
      <Wheel x={204} y={22} r={8} />
      <path className="t2" d="M196 32h17v36h-17z" />
      <path className="d" d="M200 36v28M209 36v28" />
      <path className="t3" d="M198 66h16v11h-16z" />
      <path className="t4" d="M203 77h6v9l-5 2z" />
      <path className="t1" d="M160 82h14v62h-14z" />
      <path className="t1" d="M172 104h66v47h-66z" />
      <path className="d" d="M180 114h50M180 124h50M180 134h50" />
      <path className="t2" d="M180 96h52v8h-52z" />
      <path className="t3" d="M184 88h9v8h-9zM219 88h9v8h-9zM193 90h26v6h-26z" />
      <Lever x={234} y={99} dx={16} dy={5} />
      <Wheel x={166} y={136} r={8} />
    </Svg>
  );
}

export function SlotterArt() {
  return (
    <Svg>
      <path className="t1" d="M36 149h242v11H36z" />
      <path className="t1" d="M56 36h60v113H56z" />
      <path className="t1" d="M56 16h142q6 0 6 6v32H56z" />
      <path className="d" d="M64 23h96" />
      <circle className="t2" cx="134" cy="37" r="13" />
      <circle className="t4" cx="134" cy="37" r="3" />
      <path className="d" d="M134 37l8-7M134 28a9 9 0 0 1 9 9" />
      <Panel x={66} y={62} w={24} h={36} />
      <Lever x={104} y={76} dx={8} dy={-11} />
      <Vents x={68} y={122} w={34} />
      <path className="t2" d="M166 24h28v66h-28z" />
      <path className="d" d="M172 30v54M188 30v54" />
      <path className="t3" d="M173 78h14v18h-14z" />
      <path className="t4" d="M177 96h6v13h-8z" />
      <path className="t3" d="M158 109h44v10h-44z" />
      <path className="d" d="M171 109v10M188 109v10" />
      <path className="t2" d="M132 119h98v9h-98z" />
      <path
        d="M140 123.500h.01M152 123.500h.01M164 123.500h.01M176 123.500h.01M188 123.500h.01M200 123.500h.01M212 123.500h.01M222 123.500h.01"
        strokeWidth="2.5"
      />
      <path className="t1" d="M126 128h120v9H126zM116 137h140v12H116z" />
      <Wheel x={264} y={136} r={10} />
      <Lever x={236} y={132} dx={12} dy={-13} />
      <path className="d" d="M126 143h110" />
    </Svg>
  );
}

export function BandSawArt() {
  return (
    <Svg>
      <path className="t1" d="M118 44q-24 40 0 82h16q-20-42 0-82z" />
      <path className="d" d="M118 56q-14 30 0 58" />
      <circle className="t1" cx="152" cy="42" r="33" />
      <circle className="d" cx="152" cy="42" r="26" />
      <path className="d" d="M152 42V16M152 42l22.5 13M152 42l-22.5 13" />
      <circle className="t3" cx="152" cy="42" r="6" />
      <path d="M152 9V4M145 4h14" strokeWidth="2.5" />
      <path className="t1" d="M126 150h52v10h-52z" />
      <circle className="t1" cx="152" cy="124" r="31" />
      <circle className="d" cx="152" cy="124" r="24" />
      <circle className="t3" cx="152" cy="124" r="6" />
      <path className="d" d="M152 124v-24M152 124l21 12M152 124l-21 12" />
      <path d="M184 42v82" strokeWidth="2.5" strokeDasharray="3 2" strokeLinecap="butt" />
      <path className="t2" d="M178 50h14v24h-14z" />
      <Lever x={190} y={58} dx={12} dy={-6} />
      <path className="t3" d="M192 74h34v12h-34z" />
      <path className="d" d="M192 80h34" />
      <path className="t2" d="M128 86h112v8H128z" />
      <path className="d" d="M134 90h100" />
      <path className="t2" d="m196 94 12 0-14 16v-16z" />
      <path className="t1" d="M200 134h44v20h-44z" />
      <path className="d" d="M210 134v20M218 134v20M226 134v20M234 134v20M183 138h17M206 154v6M238 154v6" />
      <path className="d" d="M120 96h10" />
      <Panel x={100} y={96} w={20} h={28} />
    </Svg>
  );
}

export function HBandSawArt() {
  return (
    <Svg>
      <path className="t1" d="M76 112h150v48H76z" />
      <Panel x={176} y={120} w={34} h={32} />
      <path className="d" d="M86 122h74v28H86zM94 130h58M94 136h58M94 142h58" />
      <path className="t2" d="M62 103h180v9H62z" />
      <path d="M242 108h40M282 108v52M274 160h16M276 108h12" strokeWidth="2.5" />
      <path d="M26 94h112" strokeWidth="8" />
      <path className="t3" d="M112 88h14v15h-14zM150 88h14v15h-14z" />
      <path className="d" d="M100 96h12" />
      <Wheel x={60} y={122} r={10} />
      <g transform="rotate(-9 226 88)">
        <path className="t1" d="M62 40h152v18H62z" />
        <path className="d" d="M96 49h84" />
        <circle className="t1" cx="74" cy="58" r="22" />
        <circle className="d" cx="74" cy="58" r="15" />
        <circle className="t3" cx="74" cy="58" r="5" />
        <circle className="t1" cx="204" cy="58" r="22" />
        <circle className="d" cx="204" cy="58" r="15" />
        <circle className="t3" cx="204" cy="58" r="5" />
        <path d="M78 80h122" strokeWidth="2.5" strokeDasharray="3 2" strokeLinecap="butt" />
        <path className="t2" d="M110 58h10v20h-10zM164 58h10v20h-10z" />
        <path className="t2" d="M184 20h26v20h-26z" />
        <path className="d" d="M191 20v20M197 20v20M203 20v20" />
        <Lever x={56} y={50} dx={-20} dy={-10} />
      </g>
      <path className="t2" d="M216 78h16v26h-16z" />
      <circle className="t4" cx="224" cy="86" r="3.5" />
    </Svg>
  );
}

export function HammerArt() {
  return (
    <Svg>
      <path className="t1" d="M84 154h148v6H84z" />
      <path className="t1" d="M104 56h26v98h-26zM186 56h26v98h-26z" />
      <path className="d" d="M111 64v84M205 64v84" />
      <path className="t2" d="M144 6h28v18h-28z" />
      <path className="t1" d="M96 22h124v34H96z" />
      <path className="d" d="M104 30h34v12h-34zM104 36h34M178 32h32M178 39h32M178 46h32" />
      <path className="t3" d="M152 56h12v12h-12z" />
      <path className="t2" d="M132 66h52v32h-52z" />
      <path className="d" d="M132 75h52M132 89h52" />
      <path className="t3" d="M144 98h28v8h-28z" />
      <path className="t4" d="M140 112h36v9h-36z" />
      <path className="d" d="m134 110-8-5M133 116h-9M182 110l8-5M183 116h9" />
      <path className="t3" d="M144 121h28v8h-28z" />
      <path className="t1" d="M134 129h48v25h-48z" />
      <path className="d" d="M140 138h36M140 146h36" />
      <Panel x={66} y={96} w={22} h={34} />
      <path className="d" d="M77 130v30M69 160h16" />
      <path className="t1" d="M242 108h50v52h-50z" />
      <path className="t2" d="M260 82h14v26h-14z" />
      <path className="t3" d="M250 136v-8q0-10 17-10t17 10v8z" />
      <path className="d" d="M256 136q2-9 6-4 3-12 7-2 5-7 7 6M248 146h38M248 152h38" />
    </Svg>
  );
}

export function WelderArt() {
  return (
    <Svg>
      <path className="t1" d="M126 56V46h42v10" />
      <path className="t1" d="M92 56h108q6 0 6 6v82q0 6-6 6H92q-6 0-6-6V62q0-6 6-6z" />
      <path className="t2" d="M98 150h16v10H98zM178 150h16v10h-16z" />
      <path className="t2" d="M98 68h48v26H98z" />
      <path className="d" d="M104 88a18 18 0 0 1 36 0M122 88l8-13" />
      <circle className="t2" cx="176" cy="82" r="14" />
      <path className="d" d="M176 82l7-8M164 90a14 14 0 0 1-1-14" />
      <circle className="t4" cx="176" cy="82" r="2.5" />
      <Vents x={156} y={110} w={38} n={6} />
      <circle className="t3" cx="108" cy="124" r="7" />
      <circle className="t3" cx="134" cy="124" r="7" />
      <circle className="t4" cx="108" cy="124" r="2" />
      <circle className="t4" cx="134" cy="124" r="2" />
      <path className="d" d="M104 108h8M108 104v8M130 108h8" />
      <path d="M134 131q4 24 44 24t52-30" strokeWidth="3" />
      <path d="M108 131q-2 26-44 25" strokeWidth="3" />
      <path className="t3" d="m38 150 26 2v6l-26-1z" />
      <path d="m230 124 16-22" strokeWidth="8" />
      <path className="t3" d="m242 100 7 5 5-7-7-5z" />
      <path d="m251 98 16-23" strokeWidth="3" />
      <path className="t4" d="M268 73a2 2 0 1 0 .01 0" />
      <path className="d" d="m274 66 7-7M278 75h10M268 63V53M260 68l-5-7M276 82l7 5" />
    </Svg>
  );
}

// zdroj MIG/MAG na vozíku: chladiaci modul, zdroj, podávač drôtu, fľaša a horák na hadici
export function MigArt() {
  return (
    <Svg>
      <path className="t1" d="M66 34q0-12 12-12t12 12v112H66z" />
      <path className="t3" d="M73 14h10v8H73z" />
      <path className="d" d="M66 44h24M66 104h24M83 18h12" />
      <circle className="t2" cx="98" cy="18" r="5" />
      <path className="t1" d="M98 128h86v18H98z" />
      <Vents x={106} y={133} w={44} n={3} />
      <path className="t1" d="M100 64h82v64h-82z" />
      <path className="t2" d="M107 71h44v24h-44z" />
      <path className="d" d="M113 78h20M113 84h30M113 90h14" />
      <circle className="t2" cx="167" cy="80" r="8" />
      <circle className="t2" cx="167" cy="104" r="8" />
      <path className="d" d="m167 80 4-5M167 104l-4-5" />
      <path d="M112 106h.01M121 106h.01M130 106h.01M139 106h.01" strokeWidth="4" />
      <circle className="t3" cx="114" cy="119" r="4.5" />
      <circle className="t3" cx="136" cy="119" r="4.5" />
      <path className="t1" d="M104 28q0-4 4-4h64q4 0 4 4v36h-72z" />
      <circle className="t2" cx="128" cy="44" r="14" />
      <circle className="d" cx="128" cy="44" r="9.5" />
      <circle className="d" cx="128" cy="44" r="6.5" />
      <circle className="t4" cx="128" cy="44" r="2.5" />
      <circle className="t3" cx="159" cy="38" r="5" />
      <circle className="t3" cx="159" cy="50" r="5" />
      <path className="d" d="M142 44h34" />
      <path className="t2" d="M58 146h134v5H58z" />
      <circle className="t2" cx="78" cy="153" r="7" />
      <circle className="t2" cx="176" cy="153" r="7" />
      <path d="M176 44q38 2 48 46t26 40" strokeWidth="4.5" />
      <path className="t3" d="m246 124 22-12 4 7-22 12z" />
      <path className="d" d="m258 126 3 8 6-3" />
      <path d="m271 115 13-6" strokeWidth="4" />
      <path className="d" d="m292 101 7-7M294 110h8M286 98v-9M291 117l6 4" />
    </Svg>
  );
}
