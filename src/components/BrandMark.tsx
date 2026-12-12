export default function BrandMark({
  className = 'h-11 w-12',
}: {
  className?: string;
}) {
  return (
    <img
      src="/mockops-icon.png"
      alt="MockOps logo"
      className={`shrink-0 object-contain select-none ${className}`}
    />
  );
}
