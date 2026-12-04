export function LogoLydia({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size * 1.4}
      viewBox="0 0 100 140"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path d="M19 15h62M24 23h52M29 30h42M34 35v77M66 35v77M27 112h46M20 121h60M14 129h72" stroke="currentColor" strokeWidth="3" />
      <path d="M34 35c0-10 7-17 16-17s16 7 16 17M39 35v77M61 35v77" stroke="currentColor" strokeWidth="2" />
      <path d="M10 135h80" stroke="currentColor" strokeWidth="4" />
    </svg>
  );
}
