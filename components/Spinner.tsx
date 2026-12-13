export default function Spinner({ className = 'size-8' }: { className?: string }) {
  return (
    <div
      role="status"
      aria-label="Lädt"
      className={`animate-spin rounded-full border-2 border-secondary border-t-transparent ${className}`}
    />
  );
}
