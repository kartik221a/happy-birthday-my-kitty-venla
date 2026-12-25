"use client";

interface MedallionProps {
  /** lines of the label, stacked ("STEP" / "INSIDE") */
  label: readonly string[];
  onClick: () => void;
  ariaLabel?: string;
  small?: boolean;
  pulse?: boolean;
  /** "gold" = wax seal (primary), "ghost" = quiet outline (secondary) */
  variant?: "gold" | "ghost";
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
  variant = "gold",
}: MedallionProps) {
  const base =
    "pointer-events-auto relative flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-4 focus-visible:ring-offset-midnight transition-all duration-300";
  const size = small ? "h-16 w-16" : "h-24 w-24 sm:h-28 sm:w-28";
  const typeface = small
    ? "font-display text-[9px]"
    : "font-display text-[11px] sm:text-xs";

  if (variant === "ghost") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel ?? label.join(" ")}
        className={`${base} ${size} ghost-seal border border-gold/40 bg-midnight/40 text-goldpale/85 backdrop-blur-sm hover:border-gold/80 hover:bg-gold/10 hover:text-goldpale ${
          pulse ? "ghost-seal-pulse" : ""
        }`}
      >
        <span
          className={`${typeface} uppercase leading-tight tracking-[0.18em]`}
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

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel ?? label.join(" ")}
      className={`${base} ${size} wax-seal ${pulse ? "wax-seal-pulse" : ""}`}
    >
      <span
        className={`${typeface} font-semibold uppercase leading-tight tracking-[0.16em] text-[#2a1d06]`}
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
