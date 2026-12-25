"use client";

interface NightButtonProps {
  /** single-line label, normal casing ("Step inside") */
  label: string;
  onClick: () => void;
  ariaLabel?: string;
  /** "primary" = gilded glass (main action), "ghost" = quiet outline (secondary) */
  variant?: "primary" | "ghost";
  pulse?: boolean;
}

/**
 * A slim capsule button — dark glass with a gilded hairline, so the label
 * stays readable over any scene while the shape reads as "the thing to press".
 */
export function NightButton({
  label,
  onClick,
  ariaLabel,
  variant = "primary",
  pulse = false,
}: NightButtonProps) {
  const base =
    "night-btn pointer-events-auto relative inline-flex items-center justify-center gap-2.5 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 focus-visible:ring-offset-4 focus-visible:ring-offset-midnight";

  const variantCls =
    variant === "primary" ? "night-btn-primary" : "night-btn-ghost";
  const pulseCls = pulse ? "night-btn-pulse" : "";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel ?? label}
      className={`${base} ${variantCls} ${pulseCls}`}
    >
      {variant === "primary" ? <span aria-hidden className="btn-gem" /> : null}
      <span className="night-btn-label">{label}</span>
    </button>
  );
}
