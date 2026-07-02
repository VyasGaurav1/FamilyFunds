import { cn, formatCurrency } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: number;
  icon: string;
  variant?: 'default' | 'credit' | 'debit' | 'primary';
  subtitle?: string;
  className?: string;
}

export function StatCard({ title, value, icon, variant = 'default', subtitle, className }: StatCardProps) {
  const colors = {
    default: { bg: 'var(--surface)', accent: 'var(--text-primary)', glow: 'none' },
    credit: { bg: 'var(--credit-light)', accent: 'var(--credit)', glow: 'var(--shadow-glow-credit)' },
    debit: { bg: 'var(--debit-light)', accent: 'var(--debit)', glow: 'var(--shadow-glow-debit)' },
    primary: { bg: 'var(--primary-light)', accent: 'var(--primary)', glow: 'var(--shadow-glow-primary)' },
  };

  const c = colors[variant];

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5',
        className
      )}
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        boxShadow: variant !== 'default' ? c.glow : 'var(--shadow-sm)',
      }}
    >
      {/* Subtle gradient overlay */}
      <div
        className="absolute top-0 right-0 w-24 h-24 rounded-full opacity-20 blur-2xl"
        style={{ background: c.accent }}
      />

      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xl">{icon}</span>
          <span className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            {title}
          </span>
        </div>

        <div className="font-mono text-2xl font-bold" style={{ color: c.accent }}>
          {formatCurrency(value)}
        </div>

        {subtitle && (
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
