export default function BrandMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <div
      className={`flex items-center justify-center rounded-full bg-gradient-to-br from-[#7E1854] to-[#7C3AED] text-white shadow-sm shadow-[#7E1854]/20 ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-4.5 w-4.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 7.5L12 3.5L20 7.5L12 11.5L4 7.5Z" />
        <path d="M4 12.5L12 16.5L20 12.5" />
        <path d="M6.5 17.5L12 20.5L17.5 17.5" opacity="0.85" />
      </svg>
    </div>
  );
}
