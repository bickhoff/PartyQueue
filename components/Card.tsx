import Icon, { type IconName } from './Icon';

export default function Card({
  title,
  icon,
  iconColor = 'text-primary',
  children,
}: {
  title: string;
  icon: IconName;
  iconColor?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="glass-card p-6 rounded-2xl space-y-4">
      <h2 className="text-xl font-bold flex items-center gap-2">
        <Icon name={icon} className={`size-6 ${iconColor}`} />
        {title}
      </h2>
      {children}
    </section>
  );
}
