export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="16" fill="#0B1F1A" />
      <path d="M20 16v32" stroke="#D4F25A" strokeWidth="7" strokeLinecap="round" />
      <path d="M44 16L27 32l17 16" stroke="#D4F25A" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="47" cy="32" r="4" fill="#F4EFE6" />
    </svg>
  );
}
