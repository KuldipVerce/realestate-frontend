type BrandMarkProps = {
  className?: string;
};

export default function BrandMark({ className = "" }: BrandMarkProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
    >
      <path
        d="M4.5 14.5 16 5l11.5 9.5M7.5 13.5v13h17v-13"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 26.5v-6a4 4 0 0 1 8 0v6"
        stroke="var(--gold)"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="16" cy="5" r="1.6" fill="var(--gold)" />
    </svg>
  );
}
