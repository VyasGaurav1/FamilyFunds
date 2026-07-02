import { formatCurrency, formatRelativeTime } from '@/lib/utils';
import { CategoryBadge } from '@/components/shared/CategoryBadge';
import type { Transaction } from '@/types';
import { Utensils, Car, ShoppingBag, Gift, Film, Book, HelpCircle } from 'lucide-react';

export const getCategoryIcon = (category: string) => {
  switch (category.toLowerCase()) {
    case 'food': return <Utensils size={18} />;
    case 'travel': return <Car size={18} />;
    case 'shopping': return <ShoppingBag size={18} />;
    case 'gift': return <Gift size={18} />;
    case 'entertainment': return <Film size={18} />;
    case 'education': return <Book size={18} />;
    default: return <HelpCircle size={18} />;
  }
};

interface TransactionItemProps {
  transaction: Transaction;
}

export function TransactionItem({ transaction }: TransactionItemProps) {
  const isCredit = transaction.type === 'CREDIT';

  return (
    <div
      className="flex items-center gap-4 px-5 py-4 transition-colors duration-200 hover:bg-white/5"
    >
      {/* Category Icon */}
      <div
        className="w-12 h-12 rounded-[1.25rem] flex items-center justify-center shrink-0"
        style={{
          background: isCredit ? 'var(--credit-light)' : 'var(--debit-light)',
          color: isCredit ? 'var(--credit-glow)' : 'var(--debit-glow)',
          borderTop: '1px solid rgba(255,255,255,0.1)'
        }}
      >
        {getCategoryIcon(transaction.category)}
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm truncate" style={{ color: 'var(--text-primary)' }}>
          {transaction.description}
        </p>
        <div className="flex items-center gap-2 mt-1">
          <CategoryBadge category={transaction.category} />
          <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
            {formatRelativeTime(transaction.createdAt)}
          </span>
        </div>
      </div>

      {/* Amount */}
      <div className="text-right shrink-0 pl-4">
        <p
          className="font-mono font-bold text-sm"
          style={{ color: isCredit ? 'var(--credit-glow)' : 'var(--text-primary)' }}
        >
          {isCredit ? '+' : '-'}{formatCurrency(Number(transaction.amount))}
        </p>
      </div>
    </div>
  );
}

interface TransactionListProps {
  transactions: Transaction[];
}

export function TransactionList({ transactions }: TransactionListProps) {
  if (transactions.length === 0) {
    return (
      <div className="p-8 text-center opacity-50">
        <p className="text-sm">No transactions found.</p>
      </div>
    );
  }

  return (
    <div className="glass rounded-[2rem] overflow-hidden">
      <div className="divide-y" style={{ borderColor: 'var(--border-dark)' }}>
        {transactions.map((tx) => (
          <TransactionItem key={tx.id} transaction={tx} />
        ))}
      </div>
    </div>
  );
}
