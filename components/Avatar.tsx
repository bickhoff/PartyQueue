const COLORS = [
  'bg-secondary-container text-on-secondary-container',
  'bg-tertiary-container text-on-tertiary-container',
  'bg-primary-container text-on-primary-container',
];

/** Initial of a guest, always in the same color for the same name. */
export default function Avatar({ name, className = 'size-6 text-[10px]' }: { name: string; className?: string }) {
  return (
    <span className={`rounded-full flex items-center justify-center font-bold shrink-0 ${COLORS[name.charCodeAt(0) % COLORS.length]} ${className}`}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
