// Kresby mimo kariet základných strojov: spoločná ilustrácia moderných strojov a skrytý Shuangli.
// A neutral category illustration: five-axis workholding, precision milling
// and an electrode above a dielectric tank. Individual machine art stays separate.
export function PrecisionArt() {
  return (
    <svg
      viewBox="0 0 480 180"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 158h460" opacity=".35" />
      <g>
        <path d="M26 156V42h118v114M46 42V29h77v13" />
        <path d="M36 54h98v85H36z" fill="currentColor" fillOpacity=".04" strokeOpacity=".2" />
        <path d="M73 56h24v41H73zM79 97h12l-3 13h-6zM85 110v7" />
        <path d="M52 133c4-20 62-20 66 0M60 131h50M71 122h28v9H71z" />
        <circle cx="49" cy="135" r="7" />
        <circle cx="121" cy="135" r="7" />
        <path d="M35 66v50M135 66v50" strokeWidth="3" opacity=".55" />
      </g>
      <g transform="translate(157)">
        <path d="M18 156V35h126v121M30 35V24h102v11" />
        <path d="M29 48h104v93H29z" fill="currentColor" fillOpacity=".04" strokeOpacity=".2" />
        <path d="M49 53h64v15H49zM69 68h25v31H69zM75 99h13l-4 16h-5zM81 115v12" />
        <path d="M42 137h77M58 130h46v7H58z" strokeWidth="3" />
        <path d="M138 81h14v48h-14M141 90h7M141 98h7M140 136h10" />
      </g>
      <g transform="translate(318)">
        <path d="M21 156V37h113v119M40 37V25h73v12" />
        <path d="M46 50h47v19H46zM60 69h19v33H60z" fill="currentColor" fillOpacity=".06" />
        <path d="M66 102h7v17h-7zM35 112v29h80v-29M35 112h23M81 112h34M49 131h52v10H49z" />
        <path d="M39 121q6-4 12 0t12 0t12 0t12 0t12 0t12 0" strokeWidth="1.5" opacity=".6" />
        <path d="M129 76h20v47h-20M133 84h12M133 91h12M139 123v17" />
        <path d="m74 114 5 4-5 4 6 3" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

export function ShuangliArt() {
  return (
    <svg
      viewBox="0 0 320 180"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d="M25 151V48h76v103M101 57h173v94H25M25 151v15h249v-15M105 57l8-14h85l13 14"
        fill="currentColor"
        fillOpacity=".12"
      />
      <path d="M25 141h249" stroke="#d12b40" strokeWidth="4" />
      <path
        d="M43 69h39v60H43zM112 73h42v57h-42zM161 73h42v57h-42zM210 73h42v57h-42z"
        fill="currentColor"
        fillOpacity=".08"
      />
      <path d="M59 109h69m-2-4h91v9h-91zm48-28v49m6-49v49M41 157h34M287 141l12-17v-9m-23 39h14l9-14" />
      <rect x="254" y="81" width="17" height="39" fill="#526b77" />
      <path d="M258 86h9v10h-9M258 102h9m-9 5h9M20 168h285" />
    </svg>
  );
}
