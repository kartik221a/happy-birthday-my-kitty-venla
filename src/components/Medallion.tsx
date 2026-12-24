"use client";

interface MedallionProps {
  /** lines of the label, stacked ("STEP" / "INSIDE") */
  label: readonly string[];
  onClick: () => void;
  ariaLabel?: string;
  small?: boolean;
  pulse?: boolean;
}

/**
 * The round antique-gold wax-seal medallion from the Stitch
 * intro mockup — the recurring "act now" affordance of the night.
 */
export function Medallion({
  label,
  onClick,
  ariaLabel,
  small = false,
  pulse = false,
}: MedallionProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel ?? label.join(" ")}
      className={`wax-seal pointer-events-auto relative flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-4 focus-visible:ring-offset-midnight ${
        small ? "h-16 w-16" : "h-24 w-24 sm:h-28 sm:w-28"
      } ${pulse ? "wax-seal-pulse" : ""}`}
    >
      <span
        className={`font-whisper font-semibold uppercase leading-tight tracking-[0.2em] text-[#2a1d06] ${
          small ? "text-[9px]" : "text-[11px] sm:text-xs"
        }`}
      >
        {label.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </span>
    </button>
  );
}
