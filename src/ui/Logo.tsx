export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <a className="logo" href="#/" aria-label="Resume Builder — início">
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="2" width="18" height="20" rx="2.5" fill="currentColor" opacity="0.14" />
        <rect x="3" y="2" width="7" height="20" rx="2.5" fill="currentColor" />
        <circle cx="15.5" cy="8" r="1.6" fill="currentColor" />
        <circle cx="15.5" cy="14" r="1.6" fill="currentColor" />
        <path d="M15.5 9.6v2.8" stroke="currentColor" strokeWidth="1.2" />
      </svg>
      {!compact && <span>Resume Builder</span>}
    </a>
  );
}
