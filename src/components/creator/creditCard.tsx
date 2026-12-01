import { cn } from '@/lib/utils';
import {
  ComponentProps,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';
import { PaymentIcon } from 'react-svg-credit-card-payment-icons';

const useSupportsHover = () => {
  const [supportsHover, setSupportsHover] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia('(hover: hover)');
    const handler = (e: MediaQueryListEvent) => setSupportsHover(e.matches);
    setSupportsHover(mql.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);
  return supportsHover;
};

export type CreditCardProps = HTMLAttributes<HTMLDivElement>;
export const CreditCard = ({ className, ...props }: CreditCardProps) => (
  <div
    className={cn(
      'group/kibo-credit-card relative aspect-[8560/5398] w-full max-w-96 text-ink',
      '[@media(hover:hover)]:hover:[--card-rotation-y:180deg] [@media(hover:hover)]:hover:[--card-shadow:0_14px_32px_-8px_rgba(14,14,17,0.12)]',
      '[@media(hover:hover)]:focus-within:[--card-rotation-y:180deg] [@media(hover:hover)]:focus-within:[--card-shadow:0_14px_32px_-8px_rgba(14,14,17,0.12)]',
      '[--card-rotation-y:0deg] [--card-shadow:0_8px_24px_-6px_rgba(14,14,17,0.08)]',
      '[perspective:1600px]',
      '@container',
      className
    )}
    {...(props as any)}
  />
);

const CreditCardFlipContext = createContext(false);
export type CreditCardFlipperProps = HTMLAttributes<HTMLDivElement>;
export const CreditCardFlipper = ({
  className,
  children,
  style,
  ...props
}: CreditCardFlipperProps & { children?: ReactNode }) => {
  const supportsHover = useSupportsHover();
  const [isFlipped, setIsFlipped] = useState(false);

  const handleClick = () => {
    if (!supportsHover) {
      setIsFlipped((prev) => !prev);
    }
  };

  const handleMouseEnter = () => {
    if (supportsHover) {
      setIsFlipped(true);
    }
  };

  const handleMouseLeave = () => {
    if (supportsHover) {
      setIsFlipped(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setIsFlipped((prev) => !prev);
    }
  };

  const rotation = isFlipped ? 180 : 0;

  return (
    <CreditCardFlipContext.Provider value={isFlipped}>
      <div
        onClick={handleClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onFocus={handleMouseEnter}
        onBlur={handleMouseLeave}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        aria-label="Flip credit card"
        className={cn(
          'relative h-full w-full [transform-style:preserve-3d] [transition:transform_0.55s_cubic-bezier(0.22,1,0.36,1)]',
          '@xs:rounded-2xl rounded-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/40',
          className
        )}
        style={{
          transform: supportsHover ? 'rotateY(var(--card-rotation-y))' : `rotateY(${rotation}deg)`,
          boxShadow: supportsHover
            ? 'var(--card-shadow)'
            : isFlipped
            ? '0 14px 32px -8px rgba(14, 14, 17, 0.12)'
            : '0 8px 24px -6px rgba(14, 14, 17, 0.08)',
          ...style,
        }}
        {...(props as any)}
      >
        {children}
      </div>
    </CreditCardFlipContext.Provider>
  );
};

export type CreditCardNameProps = HTMLAttributes<HTMLParagraphElement>;
export const CreditCardName = ({
  className,
  style,
  ...props
}: CreditCardNameProps) => (
  <p className={cn('font-helvetica font-semibold uppercase tracking-[0.06em] leading-none', className)} style={style} {...(props as any)} />
);

export type CreditCardChipProps = HTMLAttributes<SVGSVGElement>;
export const CreditCardChip = ({
  className,
  children,
  ...props
}: CreditCardChipProps) =>
  children ? (
    <div
      className={cn(
        '-translate-y-1/2 absolute top-1/2 left-0 w-1/6 shrink-0 rounded-[18%]',
        className
      )}
    >
      {children}
    </div>
  ) : (
    <svg
      enableBackground="new 0 0 110 92"
      viewBox="0 0 110 92"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(
        '-translate-y-1/2 absolute top-1/2 left-0 w-1/6 shrink-0 rounded-[18%]',
        className
      )}
      {...(props as any)}
    >
      <title>Chip</title>
      <path
        fill="url(#kibo-credit-card-chip-gradient)"
        d="M1 13A12 12 0 0 1 13 1h84a12 12 0 0 1 12 12v66a12 12 0 0 1-12 12H13A12 12 0 0 1 1 79V13Z"
      />
      <path
        fill="#0e0e11"
        d="M108 71.5H83.65L70.53 60.87A21.41 21.41 0 0 1 56 67.47V90h41a11 11 0 0 0 11-11v-7.5ZM76.48 47a21.38 21.38 0 0 1-4.63 12.36l12.5 10.14H108V47H76.48ZM2 69.5h24.14l12.02-10.12A21.38 21.38 0 0 1 33.52 47H2v22.5Zm53-43c-5.85 0-11.1 2.57-14.68 6.66A19.4 19.4 0 0 0 35.5 46a19.4 19.4 0 0 0 4.82 12.84A19.43 19.43 0 0 0 55 65.5c5.85 0 11.1-2.57 14.68-6.66A19.4 19.4 0 0 0 74.5 46a19.4 19.4 0 0 0-4.82-12.84A19.43 19.43 0 0 0 55 26.5Zm16.85 6.14A21.38 21.38 0 0 1 76.48 45H108V22.5H84.35l-12.5 10.14ZM2 45h31.52a21.38 21.38 0 0 1 4.64-12.38L26.14 22.5H2V45Zm0 34a11 11 0 0 0 11 11h41V67.47a21.41 21.41 0 0 1-14.52-6.59L27.14 71.26l-.27.24H2V79Zm106-66A11 11 0 0 0 97 2H56v22.52c5.7.27 10.83 2.74 14.53 6.61L83.65 20.5H108V13ZM2 20.5h24.87l.27.24 12.34 10.38A21.41 21.41 0 0 1 54 24.52V2H13A11 11 0 0 0 2 13v7.5ZM110 79a13 13 0 0 1-13 13H13A13 13 0 0 1 0 79V13A13 13 0 0 1 13 0h84a13 13 0 0 1 13 13v66Z"
      />
      <defs>
        <linearGradient
          id="kibo-credit-card-chip-gradient"
          x1="1"
          x2="112.7"
          y1="46"
          y2="78.12"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#F4F4F6" />
          <stop offset="1" stopColor="#D4D4D8" />
        </linearGradient>
      </defs>
    </svg>
  );

export type CreditCardLogoProps = HTMLAttributes<HTMLDivElement>;
export const CreditCardLogo = ({
  className,
  ...props
}: CreditCardLogoProps) => (
  <div
    className={cn('absolute top-0 right-0 size-1/6', className)}
    {...(props as any)}
  />
);

export type CreditCardFrontProps = HTMLAttributes<HTMLDivElement> & {
  safeArea?: number;
};
export const CreditCardFront = ({
  className,
  safeArea = 20,
  children,
  style,
  ...props
}: CreditCardFrontProps) => {
  const isFlipped = useContext(CreditCardFlipContext);
  return (
    <div
      className={cn(
        'absolute inset-0 flex overflow-hidden bg-white border border-black/15 text-ink [backface-visibility:hidden] [transform:rotateY(0deg)] [z-index:2]',
        '@xs:rounded-2xl rounded-lg',
        className
      )}
      style={style}
      aria-hidden={String(isFlipped)}
      {...(props as any)}
    >
      <div
        className="relative flex-1"
        style={{
          margin: `${safeArea}px`,
        }}
      >
        {children}
      </div>
    </div>
  );
};

export type CreditCardServiceProviderProps = ComponentProps<typeof PaymentIcon>;
export const CreditCardServiceProvider = ({
  className,
  children,
  type = 'Visa',
  ...props
}: CreditCardServiceProviderProps) => {
  if (children) {
    return (
      <div
        className={cn(
          'absolute right-0 bottom-0',
          'max-h-1/3 max-w-1/3',
          className
        )}
      >
        {children}
      </div>
    );
  }
  return (
    <PaymentIcon
      type={type}
      className={cn(
        'absolute right-0 bottom-0',
        'max-h-1/3 max-w-1/3',
        className
      )}
      {...(props as any)}
    />
  );
};

export type CreditCardMagStripeProps = HTMLAttributes<HTMLDivElement>;
export type CreditCardBackContextValue = {
  safeArea: number;
};
const CreditCardBackContext = createContext<CreditCardBackContextValue>({
  safeArea: 20,
});
export type CreditCardBackProps = HTMLAttributes<HTMLDivElement> & {
  safeArea?: number;
};
export const CreditCardBack = ({
  safeArea = 16,
  children,
  className,
  style,
  ...props
}: CreditCardBackProps) => {
  const isFlipped = useContext(CreditCardFlipContext);
  return (
    <CreditCardBackContext.Provider value={{ safeArea }}>
      <div
        className={cn(
          'absolute inset-0 flex overflow-hidden bg-white border border-black/15 text-ink [backface-visibility:hidden] [transform:rotateY(180deg)] [z-index:1]',
          '@xs:rounded-2xl rounded-lg',
          className
        )}
        style={style}
        aria-hidden={String(!isFlipped)}
        {...(props as any)}
      >
        <div
          className="relative flex-1"
          style={{
            margin: `${safeArea}px`,
          }}
        >
          {children}
        </div>
      </div>
    </CreditCardBackContext.Provider>
  );
};

export const CreditCardMagStripe = ({
  className,
  ...props
}: CreditCardMagStripeProps) => {
  const context = useContext(CreditCardBackContext);
  return (
    <div
      className={cn(
        '-translate-x-1/2 absolute top-[3%] left-1/2 h-1/4 bg-black/[0.08] border-y border-black/10',
        className
      )}
      style={{
        width: `calc(100% + 2 * ${context.safeArea}px)`,
      }}
      {...(props as any)}
    />
  );
};

export type CreditCardNumberProps = HTMLAttributes<HTMLParagraphElement>;
export const CreditCardNumber = ({
  className,
  children,
  style,
  ...props
}: CreditCardNumberProps) => (
  <p className={cn('font-mono tabular-nums leading-none', '@xs:text-2xl', className)} style={style} {...(props as any)}>
    {children}
  </p>
);

export type CreditCardExpiryProps = HTMLAttributes<HTMLParagraphElement>;
export const CreditCardExpiry = ({
  className,
  style,
  ...props
}: CreditCardExpiryProps) => (
  <p className={cn('font-mono tabular-nums leading-none', className)} style={style} {...(props as any)} />
);

export type CreditCardCvvProps = HTMLAttributes<HTMLParagraphElement>;
export const CreditCardCvv = ({
  className,
  style,
  ...props
}: CreditCardCvvProps) => (
  <p className={cn('font-mono tabular-nums leading-none', className)} style={style} {...(props as any)} />
);

