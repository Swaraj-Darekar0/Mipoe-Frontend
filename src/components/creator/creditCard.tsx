import React, { useRef } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import { cn } from '@/lib/utils';

export type PaymentCardProvider = 'visa' | 'mastercard' | 'amex' | 'discover';

export interface PaymentCardProps {
  /** 16-digit card number displayed on the card */
  number: string;
  /** Cardholder name (creator username) */
  name: string;
  /** Expiration date or symbol (e.g., "∞") */
  expiry: string;
  /** Optional security code */
  cvc?: string;
  /** Card network provider (defaults to "visa") */
  provider?: PaymentCardProvider;
  /** Maximum 3D tilt angle in degrees toward the pointer */
  tiltLimit?: number;
  /** Whether to show pointer-tracking specular glare */
  glare?: boolean;
  /** Camel-cased brand name shown in the provider slot */
  brandName?: string;
  className?: string;
}

/**
 * Generates a deterministic 16-digit card number per user seed (XXXX XXXX XXXX XXXX)
 * so each creator receives a unique, stable card number across reloads.
 */
export function generateCreatorCardNumber(seed?: string | number | null): string {
  const seedStr = seed != null && String(seed).trim() !== '' ? String(seed) : null;
  let state = 2166136261;

  if (seedStr) {
    for (let i = 0; i < seedStr.length; i++) {
      state ^= seedStr.charCodeAt(i);
      state = Math.imul(state, 16777619);
    }
  } else {
    state = Math.floor(Math.random() * 0xffffffff) >>> 0;
  }

  const digits: number[] = [];
  for (let i = 0; i < 16; i++) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    digits.push(Math.abs(state) % 10);
  }

  // Keep leading digit non-zero (4xxx for Visa-style issuer prefix)
  digits[0] = 4;

  return digits
    .join('')
    .replace(/(\d{4})(?=\d)/g, '$1 ')
    .trim();
}

const WeScrollBrandMark = ({ brandName = 'WeScroll' }: { brandName?: string }) => (
  <div className="flex items-center gap-1.5 select-none" aria-label={brandName}>
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="w-5 h-5 text-white shrink-0"
      aria-hidden="true"
    >
      <path
        d="M4.5 6.5L9.8 18.5L13.2 11.2L16.5 18.5L19.8 6.5"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="19.8" cy="6.5" r="1.6" fill="currentColor" />
    </svg>
    <span className="font-display font-bold tracking-tight text-lg sm:text-xl leading-none text-white">
      {brandName}
    </span>
  </div>
);

export const PaymentCard = ({
  number,
  name,
  expiry,
  provider = 'visa',
  tiltLimit = 12,
  glare = true,
  brandName = 'WeScroll',
  className,
}: PaymentCardProps) => {
  const cardRef = useRef<HTMLDivElement>(null);

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const springConfig = { stiffness: 260, damping: 24, mass: 0.6 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  const rotateX = useTransform(smoothY, [0, 1], [tiltLimit, -tiltLimit]);
  const rotateY = useTransform(smoothX, [0, 1], [-tiltLimit, tiltLimit]);

  const glareX = useTransform(smoothX, [0, 1], [0, 100]);
  const glareY = useTransform(smoothY, [0, 1], [0, 100]);
  const glareBackground = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 38%, transparent 70%)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    mouseX.set(x);
    mouseY.set(y);
  };

  const handlePointerLeave = () => {
    mouseX.set(0.5);
    mouseY.set(0.5);
  };

  return (
    <div
      className={cn('w-full max-w-[380px] sm:max-w-[400px] [perspective:1200px]', className)}
      data-slot="payment-card"
      data-provider={provider}
    >
      <motion.div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        className={cn(
          'relative aspect-[8560/5398] w-full overflow-hidden rounded-2xl select-none',
          'bg-gradient-to-br from-[#3743b5] via-[#27308d] to-[#191f62]',
          'border border-white/20 shadow-[0_20px_40px_-14px_rgba(20,25,85,0.55)]',
          'p-5 sm:p-6 flex flex-col justify-between text-white'
        )}
      >
        {/* Subtle concentric arc texture matching @kobra/payment-card */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
          viewBox="0 0 400 252"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {Array.from({ length: 14 }).map((_, idx) => (
            <circle
              key={idx}
              cx="390"
              cy="190"
              r={85 + idx * 18}
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="0.9"
            />
          ))}
        </svg>

        {/* Specular pointer glare */}
        {glare && (
          <motion.div
            className="pointer-events-none absolute inset-0 z-10"
            style={{ background: glareBackground }}
          />
        )}

        {/* Top Row: Gold EMV Chip + Contactless NFC Icon */}
        <div className="relative z-20 flex items-center justify-between">
          <svg
            viewBox="0 0 48 36"
            className="w-10 h-7 sm:w-11 sm:h-8 rounded-[5px] shadow-sm"
            aria-label="EMV Chip"
          >
            <defs>
              <linearGradient id="wescroll-gold-chip" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#f3d58d" />
                <stop offset="50%" stopColor="#dfb761" />
                <stop offset="100%" stopColor="#b98e3b" />
              </linearGradient>
            </defs>
            <rect width="48" height="36" rx="6" fill="url(#wescroll-gold-chip)" />
            <path
              d="M0 12h15M0 24h15M33 12h15M33 24h15M15 0v36M33 0v36M15 18h18"
              stroke="#7c5c20"
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />
          </svg>

          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="w-5 h-5 text-white/80"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M8.5 14.5A3.5 3.5 0 0 1 8.5 9.5" />
            <path d="M11.5 17A7 7 0 0 1 11.5 7" />
            <path d="M14.5 19.5A10.5 10.5 0 0 1 14.5 4.5" />
          </svg>
        </div>

        {/* Middle Row: Per-User Card Number */}
        <div className="relative z-20 mt-auto mb-3 sm:mb-4">
          <p className="font-mono tabular-nums text-lg sm:text-[21px] tracking-[0.11em] text-white/95 drop-shadow-sm">
            {number}
          </p>
        </div>

        {/* Bottom Row: Cardholder, Expires (∞), and WeScroll Brand */}
        <div className="relative z-20 flex items-end justify-between gap-3">
          <div className="flex items-end gap-5 sm:gap-7 min-w-0">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-[11px] text-white/60 leading-tight mb-0.5">
                Card holder
              </p>
              <p className="text-xs sm:text-sm font-medium text-white truncate max-w-[140px] sm:max-w-[165px]">
                {name}
              </p>
            </div>
            <div className="shrink-0">
              <p className="text-[10px] sm:text-[11px] text-white/60 leading-tight mb-0.5">
                Expires
              </p>
              <p className="text-xs sm:text-sm font-medium text-white leading-none">
                {expiry}
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <WeScrollBrandMark brandName={brandName} />
          </div>
        </div>
      </motion.div>
    </div>
  );
};
