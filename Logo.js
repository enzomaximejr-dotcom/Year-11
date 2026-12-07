export default function Logo({ size = 28 }) {
  return (
    <span className="inline-flex items-center gap-2 font-extrabold tracking-tight text-xl">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6D5DFB" /><stop offset="1" stopColor="#FF6B6B" /></linearGradient></defs>
        <circle cx="12" cy="16" r="8" fill="none" stroke="url(#lg)" strokeWidth="4" />
        <circle cx="21" cy="16" r="8" fill="none" stroke="url(#lg)" strokeWidth="4" opacity=".7" />
      </svg>
      loop
    </span>
  );
}
