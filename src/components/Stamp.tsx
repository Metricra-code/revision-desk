export function Stamp({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <span className={`stamp px-3 py-1 text-base ${className}`}>{children}</span>;
}
