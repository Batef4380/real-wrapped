import { LOGO_PATH, LOGO_VIEWBOX } from "@/lib/logo";

export function Logo({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox={LOGO_VIEWBOX} width={size} height={size} className={className} role="img" aria-label="REAL" fill="currentColor">
      <path d={LOGO_PATH} fillRule="evenodd" />
    </svg>
  );
}
