interface EmptyStateProps {
  icon: string | React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="glass rounded-[2rem] flex flex-col items-center justify-center py-12 px-6 text-center animate-fade-in-up w-full">
      <div className="w-20 h-20 rounded-full flex items-center justify-center mb-6" style={{ background: 'var(--surface-elevated)', borderTop: '1px solid var(--border-light)' }}>
        {typeof icon === 'string' ? <span className="text-4xl">{icon}</span> : icon}
      </div>
      <h3 className="text-lg font-bold mb-2 tracking-tight" style={{ color: 'var(--text-primary)' }}>
        {title}
      </h3>
      <p className="text-sm max-w-[280px] mb-6 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        {description}
      </p>
      {action && <div className="w-full sm:w-auto">{action}</div>}
    </div>
  );
}
