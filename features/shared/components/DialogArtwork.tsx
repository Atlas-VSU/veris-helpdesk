import { cutoutPaths } from "@/features/shared/components/cutoutPaths";

export function DialogArtwork() {
  return (
    <svg aria-hidden="true" viewBox="0 0 210 104" className="pointer-events-none w-40 shrink-0 sm:w-52 [@media(max-height:520px)]:hidden">
      <path d={cutoutPaths.flower} fill="var(--sage)" transform="translate(-30 -65) scale(1.5) rotate(12 50 50)" />
      <g className="origin-center motion-safe:animate-[ticket-settle_340ms_80ms_ease-out_backwards]">
        <path d={cutoutPaths.ticket} fill="var(--gold)" fillRule="evenodd" transform="translate(84 10) rotate(12 50 50)" />
      </g>
      <path d={cutoutPaths.star} fill="var(--red)" transform="translate(166 9) scale(.38) rotate(-16 50 50)" />
    </svg>
  );
}
