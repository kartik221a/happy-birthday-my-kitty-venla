interface AtmosphereProps {
  /** variant of the dark scrim over imagery */
  variant?: "gate" | "parlor" | "soft";
  /** subtle film grain on top */
  grain?: boolean;
}

/**
 * The shared candlelit atmosphere: radial vignette + film grain +
 * lower-third scrim, matching the Stitch mockups.
 */
export function Atmosphere({ variant = "gate", grain = true }: AtmosphereProps) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[1]">
      {variant === "parlor" ? (
        <div className="parlor-vignette absolute inset-0" />
      ) : (
        <div className="vignette-overlay absolute inset-0" />
      )}
      {grain ? <div className="grain-layer absolute inset-0" /> : null}
      {variant === "parlor" ? (
        <div className="bottom-scrim absolute inset-x-0 bottom-0 h-[55vh]" />
      ) : (
        <div className="bottom-scrim-soft absolute inset-x-0 bottom-0 h-[48vh]" />
      )}
    </div>
  );
}
