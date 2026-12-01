import React, { useId, useMemo } from "react";

export type MorphMode = "blur" | "rotate";

export interface RibbonMorphTextConfig {
  preset?: "liquid" | "custom";
  textColor?: string;
  morphColor?: string;
  morphMode?: MorphMode;
  fontFamily?: string;
  align?: "start" | "center" | "end";
  fontSize?: number | string;
  fontWeight?: number | string;
  letterSpacing?: number | string;
  tint?: number;
  interval?: number; // milliseconds
  duration?: number; // milliseconds
  stagger?: number; // milliseconds
  softness?: number; // 0..1 blur strength in "blur" mode
  scale?: number; // subtle scale excursion during morph
  goo?: number | string;
  swell?: number | string;
}

export interface RibbonMorphTextProps extends RibbonMorphTextConfig {
  fromText: string;
  toText: string;
  fromPathHref: string;
  toPathHref: string;
  fromStartOffset?: string;
  toStartOffset?: string;
  fromTextAnchor?: "start" | "middle" | "end";
  toTextAnchor?: "start" | "middle" | "end";
  /** Normalized morph progress 0..1 (0 = settled fromText, 1 = settled toText) */
  morphProgress?: number;
  centerX?: number;
  centerY?: number;
  filterIdOverride?: string;
  className?: string;
  "aria-label"?: string;
}

export interface MorphFrameRefs {
  rootEl: SVGGElement;
  outEl: SVGTextElement;
  inEl: SVGTextElement;
  outPathEl: SVGTextPathElement | null;
  inPathEl: SVGTextPathElement | null;
  blurEl: SVGFEGaussianBlurElement | null;
  filterId: string;
}

const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const clamp01 = (n: number): number => Math.max(0, Math.min(1, n));

/**
 * Computes visual attributes for a given morph frame (`progress` in [0, 1]) and
 * updates the SVG elements directly so 60fps ticker loops never trigger React re-renders.
 */
export function applyRibbonMorphFrame(
  refs: MorphFrameRefs,
  progress: number,
  options: {
    mode: MorphMode;
    textColor: string;
    morphColor: string;
    tint: number;
    softness: number;
    scale: number;
    centerX: number;
    centerY: number;
    fromOffset: string;
    toOffset: string;
    fromAnchor: "start" | "middle" | "end";
    toAnchor: "start" | "middle" | "end";
    rotateDirection?: 1 | -1;
  }
) {
  const t = clamp01(progress);
  const {
    mode,
    textColor,
    morphColor,
    tint,
    softness,
    scale,
    centerX,
    centerY,
    fromOffset,
    toOffset,
    fromAnchor,
    toAnchor,
    rotateDirection = 1,
  } = options;

  if (refs.outPathEl) {
    refs.outPathEl.setAttribute("startOffset", fromOffset);
  }
  if (refs.inPathEl) {
    refs.inPathEl.setAttribute("startOffset", toOffset);
  }
  refs.outEl.setAttribute("text-anchor", fromAnchor);
  refs.inEl.setAttribute("text-anchor", toAnchor);

  // At rest (settled start or end): crisp text, zero active blur/rotation overhead
  if (t <= 0.001) {
    refs.outEl.style.opacity = "1";
    refs.outEl.style.display = "inline";
    refs.outEl.removeAttribute("filter");
    refs.outEl.removeAttribute("transform");
    refs.outEl.setAttribute("fill", textColor);

    refs.inEl.style.opacity = "0";
    refs.inEl.style.display = "none";
    refs.inEl.removeAttribute("filter");
    refs.inEl.removeAttribute("transform");
    if (refs.blurEl) refs.blurEl.setAttribute("stdDeviation", "0");
    return;
  }

  if (t >= 0.999) {
    refs.outEl.style.opacity = "0";
    refs.outEl.style.display = "none";
    refs.outEl.removeAttribute("filter");
    refs.outEl.removeAttribute("transform");

    refs.inEl.style.opacity = "1";
    refs.inEl.style.display = "inline";
    refs.inEl.removeAttribute("filter");
    refs.inEl.removeAttribute("transform");
    refs.inEl.setAttribute("fill", textColor);
    if (refs.blurEl) refs.blurEl.setAttribute("stdDeviation", "0");
    return;
  }

  const eased = easeInOutCubic(t);

  if (mode === "blur") {
    // Liquid/Blur morph (per morph-text-transition skill):
    // Outgoing softens into a controlled Gaussian blur while incoming resolves sharp.
    const bell = Math.sin(t * Math.PI); // peaks at 1.0 mid-morph
    const maxBlur = 2.0 * clamp01(softness);
    const activeBlur = (bell * maxBlur).toFixed(2);
    const outOpacity = clamp01(1 - Math.pow(eased, 0.9));
    const inOpacity = clamp01(Math.pow(eased, 1.1));

    if (refs.blurEl) {
      refs.blurEl.setAttribute("stdDeviation", activeBlur);
    }

    const filterRef = bell > 0.04 ? `url(#${refs.filterId})` : "";
    const swellScaleOut = 1 + bell * scale;
    const swellScaleIn = 1 + bell * (scale * 0.85);

    refs.outEl.style.display = "inline";
    refs.outEl.style.opacity = outOpacity.toFixed(3);
    if (filterRef) refs.outEl.setAttribute("filter", filterRef);
    else refs.outEl.removeAttribute("filter");
    refs.outEl.setAttribute(
      "fill",
      bell * tint > 0.25 ? morphColor : textColor
    );
    refs.outEl.setAttribute(
      "transform",
      `translate(${centerX} ${centerY}) scale(${swellScaleOut.toFixed(3)}) translate(${-centerX} ${-centerY})`
    );

    refs.inEl.style.display = "inline";
    refs.inEl.style.opacity = inOpacity.toFixed(3);
    if (filterRef) refs.inEl.setAttribute("filter", filterRef);
    else refs.inEl.removeAttribute("filter");
    refs.inEl.setAttribute(
      "fill",
      bell * tint > 0.35 ? morphColor : textColor
    );
    refs.inEl.setAttribute(
      "transform",
      `translate(${centerX} ${centerY}) scale(${swellScaleIn.toFixed(3)}) translate(${-centerX} ${-centerY})`
    );
    return;
  }

  // mode === "rotate": ZERO blur — crisp directional rotation in place around capsule midpoint.
  // Outgoing text rotates from 0° -> ±180° toward destination alignment while handing off to incoming text.
  if (refs.blurEl) refs.blurEl.setAttribute("stdDeviation", "0");
  refs.outEl.removeAttribute("filter");
  refs.inEl.removeAttribute("filter");

  const angleOut = rotateDirection * eased * 180;
  const angleIn = rotateDirection * (eased - 1) * 180;
  const outOpacity = t < 0.5 ? 1 : clamp01(1 - (t - 0.5) * 2.4);
  const inOpacity = t < 0.5 ? clamp01(t * 0.4) : clamp01((t - 0.35) / 0.55);

  refs.outEl.style.display = outOpacity > 0.01 ? "inline" : "none";
  refs.outEl.style.opacity = outOpacity.toFixed(3);
  refs.outEl.setAttribute("fill", textColor);
  refs.outEl.setAttribute(
    "transform",
    `rotate(${angleOut.toFixed(1)} ${centerX} ${centerY})`
  );

  refs.inEl.style.display = inOpacity > 0.01 ? "inline" : "none";
  refs.inEl.style.opacity = inOpacity.toFixed(3);
  refs.inEl.setAttribute("fill", textColor);
  refs.inEl.setAttribute(
    "transform",
    `rotate(${angleIn.toFixed(1)} ${centerX} ${centerY})`
  );
}

/**
 * Reusable MorphText component built for the BrandRibbon SVG loop region.
 * Implements the `morph-text-transition` contract with dual `"blur"` and `"rotate"` modes.
 */
export const RibbonMorphText: React.FC<RibbonMorphTextProps> = ({
  fromText,
  toText,
  fromPathHref,
  toPathHref,
  fromStartOffset = "50%",
  toStartOffset = "50%",
  fromTextAnchor = "middle",
  toTextAnchor = "middle",
  morphProgress = 0,
  morphMode = "blur",
  textColor = "#fdfbea",
  morphColor = "#ff77cd",
  fontFamily = "'Montserrat', 'Inter', sans-serif",
  fontSize = 12,
  fontWeight = "600",
  letterSpacing = "0.02em",
  tint = 0.3,
  softness = 0.8,
  scale = 0.04,
  centerX = 0,
  centerY = 0,
  filterIdOverride,
  className = "",
  "aria-label": ariaLabel,
}) => {
  const reactId = useId().replace(/:/g, "");
  const filterId = filterIdOverride ?? `morph-blur-${reactId}`;

  const prefersReducedMotion = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    []
  );

  const t = prefersReducedMotion ? (morphProgress >= 0.5 ? 1 : 0) : clamp01(morphProgress);
  const eased = easeInOutCubic(t);
  const isAtRestStart = t <= 0.001;
  const isAtRestEnd = t >= 0.999;

  const bell = Math.sin(t * Math.PI);
  const blurVal = morphMode === "blur" && !isAtRestStart && !isAtRestEnd ? bell * 2.0 * clamp01(softness) : 0;
  const outOpacity = isAtRestStart ? 1 : isAtRestEnd ? 0 : morphMode === "blur" ? clamp01(1 - Math.pow(eased, 0.85)) : t < 0.5 ? 1 : clamp01(1 - (t - 0.5) * 2.4);
  const inOpacity = isAtRestStart ? 0 : isAtRestEnd ? 1 : morphMode === "blur" ? clamp01(Math.pow(eased, 1.15)) : t < 0.5 ? clamp01(t * 0.4) : clamp01((t - 0.35) / 0.55);

  const outTransform =
    morphMode === "rotate" && !isAtRestStart && !isAtRestEnd
      ? `rotate(${(eased * 180).toFixed(1)} ${centerX} ${centerY})`
      : morphMode === "blur" && bell > 0.01
      ? `translate(${centerX} ${centerY}) scale(${(1 + bell * scale).toFixed(3)}) translate(${-centerX} ${-centerY})`
      : undefined;

  const inTransform =
    morphMode === "rotate" && !isAtRestStart && !isAtRestEnd
      ? `rotate(${((eased - 1) * 180).toFixed(1)} ${centerX} ${centerY})`
      : morphMode === "blur" && bell > 0.01
      ? `translate(${centerX} ${centerY}) scale(${(1 + bell * (scale * 0.85)).toFixed(3)}) translate(${-centerX} ${-centerY})`
      : undefined;

  return (
    <g
      className={`ribbon-morph-text ${className}`}
      aria-label={ariaLabel ?? toText}
    >
      {!filterIdOverride && (
        <defs>
          <filter id={filterId} x="-25%" y="-60%" width="150%" height="220%">
            <feGaussianBlur className="morph-blur-node" stdDeviation={blurVal.toFixed(2)} />
          </filter>
        </defs>
      )}

      {/* Outgoing text layer */}
      <text
        className="morph-out-text"
        dominantBaseline="central"
        textAnchor={fromTextAnchor}
        fill={morphMode === "blur" && bell * tint > 0.25 ? morphColor : textColor}
        fontSize={fontSize}
        fontFamily={fontFamily}
        fontWeight={fontWeight}
        letterSpacing={letterSpacing}
        filter={blurVal > 0.1 ? `url(#${filterId})` : undefined}
        transform={outTransform}
        style={{ opacity: outOpacity, display: isAtRestEnd ? "none" : "inline" }}
        aria-hidden="true"
      >
        <textPath
          className="morph-out-path"
          href={fromPathHref}
          startOffset={fromStartOffset}
        >
          {fromText}
        </textPath>
      </text>

      {/* Incoming text layer */}
      <text
        className="morph-in-text"
        dominantBaseline="central"
        textAnchor={toTextAnchor}
        fill={morphMode === "blur" && bell * tint > 0.35 ? morphColor : textColor}
        fontSize={fontSize}
        fontFamily={fontFamily}
        fontWeight={fontWeight}
        letterSpacing={letterSpacing}
        filter={blurVal > 0.1 ? `url(#${filterId})` : undefined}
        transform={inTransform}
        style={{ opacity: inOpacity, display: isAtRestStart ? "none" : "inline" }}
        aria-hidden="true"
      >
        <textPath
          className="morph-in-path"
          href={toPathHref}
          startOffset={toStartOffset}
        >
          {toText}
        </textPath>
      </text>
    </g>
  );
};

export default RibbonMorphText;
