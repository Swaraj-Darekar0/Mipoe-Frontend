import React, { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import RandomDoodleUnderline from "./RandomDoodleUnderline";

interface SlidingScribbleButtonProps {
  href: string;
  label: string;
  accentColor?: string; // hex or tailwind text class
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

export const SlidingScribbleButton: React.FC<SlidingScribbleButtonProps> = ({
  href,
  label,
  accentColor = "#ff77cd",
  className = "",
  onClick,
}) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div className={`relative inline-flex flex-col items-center ${className}`}>
      <a
        href={href}
        onClick={onClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="group relative inline-flex items-center gap-3 px-[clamp(1.15rem,2vw,1.65rem)] py-[clamp(0.7rem,1.25svh,0.92rem)] min-h-[44px] rounded-full bg-[#121316] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#1a1b20] active:scale-[0.97] text-white border border-white/15 shadow-[0_8px_30px_rgba(0,0,0,0.16)] transition-[transform,background-color,box-shadow] duration-150 [transition-timing-function:cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[0_12px_40px_rgba(0,0,0,0.24)] active:duration-75 pointer-events-auto select-none"
      >
        {/* Button Label */}
        <span className="font-sans text-[clamp(0.8125rem,1vw,0.92rem)] font-black tracking-wider uppercase select-none whitespace-nowrap">
          {label}
        </span>

        {/* Dual-State Sliding Arrow Box */}
        <div className="relative w-7 h-7 rounded-full bg-[#0038ff] flex flex-col justify-end overflow-hidden shrink-0 shadow-inner">
          {/* Default Arrow & Hover Arrow Stack */}
          <div className="absolute inset-0 flex flex-col justify-end w-full h-[200%] transition-transform duration-500 [transition-timing-function:cubic-bezier(0.175,0.885,0.32,1.275)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-1/2 motion-reduce:transition-none motion-reduce:transform-none">
            {/* Top Hover Arrow (enters on hover) */}
            <div className="w-full h-1/2 flex items-center justify-center text-white">
              <HugeiconsIcon
                icon={ArrowRight02Icon}
                size={14}
                strokeWidth={2.4}
                aria-hidden="true"
              />
            </div>
            {/* Bottom Default Arrow (slides down on hover) */}
            <div className="w-full h-1/2 flex items-center justify-center text-white">
              <HugeiconsIcon
                icon={ArrowRight02Icon}
                size={14}
                strokeWidth={2.4}
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </a>

      {/* Dynamic Random Hand-drawn Doodle Underline */}
      <RandomDoodleUnderline isHovered={isHovered} accentColor={accentColor} />
    </div>
  );
};

export default SlidingScribbleButton;
