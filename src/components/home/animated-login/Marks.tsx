export function BrandMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 44 44" aria-hidden="true" fill="currentColor">
      <path d="M12.97 15.82C5.33 16.96 0 19.26 0 22s5.33 5.04 12.97 6.18c-.37-4.08-.37-8.28 0-12.36Z" />
      <path d="M28.68 15.42C27.79 6.46 25.1 0 22 0c-3.88 0-7 9.85-7 22s3.12 22 7 22c3.1 0 5.79-6.46 6.68-15.42C37.55 27.68 44 25.09 44 22s-6.45-5.68-15.32-6.58Z" />
    </svg>
  );
}

export function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="google-mark" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.45a5.51 5.51 0 0 1-2.39 3.62v3H20c2.31-2.12 3.49-5.26 3.49-8.86Z" />
      <path fill="#34A853" d="M12 24c3.23 0 5.94-1.07 7.92-2.91l-3.86-2.96a7.15 7.15 0 0 1-10.77-3.9H1.26v3.09A11.98 11.98 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.29 14.23a7.27 7.27 0 0 1 0-4.46V6.68H1.26a12.07 12.07 0 0 0 0 10.64l4.03-3.09Z" />
      <path fill="#EA4335" d="M12 4.74c1.77 0 3.35.59 4.6 1.78l3.43-3.44A11.59 11.59 0 0 0 12 0 12 12 0 0 0 1.26 6.68l4.03 3.09A7.16 7.16 0 0 1 12 4.74Z" />
    </svg>
  );
}

export function EyeMark({ visible }: { visible: boolean }) {
  return (
    <svg viewBox="0 0 26 22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.15" strokeLinecap="round" strokeLinejoin="round">
      {visible ? <path d="M2 8c2.9 5.4 6.5 7.3 11 7.3S21 13.4 24 8M4.6 11.5l-2 2M9.8 15l-1 3M16.2 15l1 3m4.2-6.5 2 2" /> : <>
        <path d="M1.6 11C4.35 5.85 8.1 3.35 13 3.35c4.9 0 8.65 2.5 11.4 7.65-2.75 5.15-6.5 7.65-11.4 7.65S4.35 16.15 1.6 11Z" />
        <path fill="currentColor" stroke="none" d="M14.1 7a4.2 4.2 0 1 0 2.9 5.5A3.8 3.8 0 0 1 14.1 7Z" />
      </>}
    </svg>
  );
}
