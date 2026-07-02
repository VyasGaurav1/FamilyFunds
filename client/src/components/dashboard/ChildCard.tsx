import { useNavigate } from 'react-router-dom';
import { formatCurrency, getInitials, getAvatarColor } from '@/lib/utils';
import type { Child } from '@/types';

interface ChildCardProps {
  child: Child;
}

export function ChildCard({ child }: ChildCardProps) {
  const navigate = useNavigate();
  const avatarColor = getAvatarColor(child.name);
  const initials = getInitials(child.name);

  return (
    <div
      onClick={() => navigate(`/parent/child/${child.id}`)}
      className="group relative rounded-2xl p-5 cursor-pointer transition-all duration-200 hover:-translate-y-1"
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--border-hover)';
        (e.currentTarget as HTMLDivElement).style.boxShadow = 'var(--shadow-md)';
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--border)';
        (e.currentTarget as HTMLDivElement).style.boxShadow = 'none';
      }}
    >
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className={`w-11 h-11 rounded-full ${avatarColor} flex items-center justify-center text-white font-semibold text-sm shrink-0`}>
          {initials}
        </div>
        <div className="min-w-0">
          <h3 className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }}>
            {child.name}
          </h3>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            @{child.username}
          </p>
        </div>
        <div className="ml-auto">
          <svg className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" style={{ color: 'var(--text-tertiary)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </div>

      {/* Balance */}
      <div className="mb-4">
        <p className="text-xs uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>
          Current Balance
        </p>
        <p className="font-mono text-xl font-bold" style={{
          color: child.currentBalance >= 0 ? 'var(--credit)' : 'var(--debit)',
        }}>
          {formatCurrency(child.currentBalance)}
        </p>
      </div>

      {/* Stats Row */}
      <div className="flex gap-4 pt-3" style={{ borderTop: '1px solid var(--border)' }}>
        <div>
          <p className="text-[10px] uppercase tracking-wider mb-0.5" style={{ color: 'var(--text-tertiary)' }}>Today</p>
          <p className="font-mono text-xs font-medium" style={{ color: 'var(--debit)' }}>
            {child.todaySpending > 0 ? `-${formatCurrency(child.todaySpending)}` : '₹0'}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider mb-0.5" style={{ color: 'var(--text-tertiary)' }}>This Month</p>
          <p className="font-mono text-xs font-medium" style={{ color: 'var(--debit)' }}>
            {child.monthlySpending > 0 ? `-${formatCurrency(child.monthlySpending)}` : '₹0'}
          </p>
        </div>
      </div>
    </div>
  );
}
