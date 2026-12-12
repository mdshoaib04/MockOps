export default function BrandMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <div
      className={`flex items-center justify-center overflow-hidden rounded-xl border border-[#FBCFE8]/80 bg-[#F9F8F6] shadow-xs ${className}`}
    >
      <img
        src="/mockops-icon.png"
        alt="MockOps logo"
        className="h-full w-full object-contain p-0.5"
      />
    </div>
  );
}
