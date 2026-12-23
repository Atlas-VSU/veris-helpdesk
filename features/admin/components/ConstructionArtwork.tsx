import { cutoutPaths } from "@/features/shared/components/cutoutPaths";

export function ConstructionArtwork() {
  return (
    <svg aria-hidden="true" viewBox="0 0 400 184" className="mx-auto w-full max-w-sm" fill="var(--foreground)">
      <path d={cutoutPaths.flower} transform="translate(53 15) scale(1.5)" fill="var(--sky)" opacity=".32" />
      <path d={cutoutPaths.star} transform="translate(251 22) scale(.26) rotate(12 50 50)" fill="var(--gold)" />
      <path d="M18 163Q178 154 383 163Q201 178 18 163" fill="var(--accent)" />
      <path d="M66 151Q19 143 21 126Q26 115 52 135Q28 98 46 97Q60 96 66 151M330 158Q340 111 351 121Q356 125 345 142Q374 120 378 133Q378 149 330 158" fill="var(--sage)" />

      {/* Bulldozer cab and operator */}
      <path d="M82 119V50H156L169 117Z" fill="var(--sky)" />
      <path d="M93 56H147L155 101H93Z" fill="var(--card)" />
      <path d="M101 109V93Q102 82 114 82L126 83L147 98L143 105L126 98V108Z" fill="var(--primary)" />
      <path d="M112 85V74H125V86Z" fill="var(--warning)" />
      <circle cx="120" cy="71" r="12" fill="var(--warning)" />
      <path d="M108 68H117V76H112V81Q106 78 108 68" />
      <circle cx="127" cy="71" r="1.4" />
      <path d="M105 68Q106 54 119 54Q132 54 133 65L138 66V69Z" fill="var(--gold)" />
      <path d="M86 108V49H152L166 111M145 103L150 91M199 106V78H205" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
      <rect x="76" y="42" width="85" height="10" rx="4" fill="var(--gold)" />
      <path d="M71 99H163V92H217L224 126H66Z" fill="var(--gold)" />
      <path d="M181 102V115M190 102V115M199 102V115" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d={cutoutPaths.ticket} transform="translate(81 100) scale(.23)" fillRule="evenodd" />
      <rect x="60" y="120" width="161" height="42" rx="21" />
      <rect x="67" y="127" width="147" height="28" rx="14" fill="var(--muted-foreground)" />
      {[83, 112, 141, 170, 199].map((x) => (
        <g key={x}>
          <circle cx={x} cy="141" r="10" fill="var(--accent)" />
          <circle cx={x} cy="141" r="4" />
        </g>
      ))}
      <path d="M190 134L245 119L249 130L193 145Z" fill="var(--gold)" />
      <path d="M228 98L241 95Q243 134 272 152L271 161H229Q219 129 228 98" fill="var(--primary)" />
      <path d="M241 96Q245 133 273 153" fill="none" stroke="var(--sage)" strokeWidth="7" strokeLinecap="round" />

      {/* Spotter with a signal flag */}
      <path d="M303 101H331L337 154H324L316 121L310 154H297Z" fill="var(--blue)" />
      <path d="M296 152H310V161H285Q285 155 296 152M324 152H337L345 157V161H324Z" />
      <path d="M303 82L280 94L267 75M327 83L340 107" stroke="var(--primary)" strokeWidth="12" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M304 72H326L334 112H297Z" fill="var(--gold)" />
      <path d="M301 98H331M309 74L306 98M322 74L325 98" stroke="var(--card)" strokeWidth="4" />
      <circle cx="315" cy="60" r="14" fill="var(--warning)" />
      <path d="M317 58H329Q337 70 326 74L320 72Z" />
      <circle cx="307" cy="61" r="1.6" />
      <path d="M295 58V55L301 53Q303 40 316 40Q331 40 332 58Z" fill="var(--gold)" />
      <path d="M269 81L250 45" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <path d="M250 45L260 64L222 67Z" fill="var(--red)" />
      <circle cx="266" cy="74" r="6" fill="var(--warning)" />
      <circle cx="341" cy="109" r="6" fill="var(--warning)" />
    </svg>
  );
}
