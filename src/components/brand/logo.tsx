import { Link } from "@/i18n/navigation";

export function Logo() {
  return (
    <Link href="/" className="inline-flex min-h-touch items-center gap-2 font-serif text-2xl font-semibold text-primary">
      <svg viewBox="0 0 512 512" className="size-9" aria-hidden>
        <rect width="512" height="512" rx="112" fill="#6B3E5E" />
        <path d="M256 96c-70 52-110 110-110 172 0 64 48 112 110 112s110-48 110-112c0-62-40-120-110-172z" fill="#C9785D" />
        <path d="M256 150v230" stroke="#FBF7F2" strokeWidth="18" strokeLinecap="round" />
        <path d="M256 250c-34-10-58-30-70-60M256 310c34-10 58-30 70-60" stroke="#FBF7F2" strokeWidth="16" strokeLinecap="round" fill="none" />
      </svg>
      NutriPhase
    </Link>
  );
}
