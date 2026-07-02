import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useCreateMovement } from '@/hooks/useMovements';
import { useFamilyAccounts } from '@/hooks/useAccounts';
import { useChildDashboard } from '@/hooks/useChildren';
import { useAuthStore } from '@/stores/authStore';
import { DEBIT_CATEGORIES, formatCurrency } from '@/lib/utils';
import { ChevronLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { BottomSheet } from '@/components/shared/BottomSheet';

export default function AddDebitPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const createMovement = useCreateMovement();
  const { data: dashboardData } = useChildDashboard();
  const { data: accounts } = useFamilyAccounts();

  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [note, setNote] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [success, setSuccess] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState('');

  const [searchParams] = useSearchParams();
  const preSelectedAccountId = searchParams.get('accountId');

  // If accessed from "normal payment" (dashboard), exclude CASH_WALLET
  const childAccounts = accounts?.filter(a => a.ownerId === user?.id && (preSelectedAccountId || a.type !== 'CASH_WALLET')) || [];

  useEffect(() => {
    if (childAccounts.length > 0 && !selectedAccountId) {
      if (preSelectedAccountId) {
        setSelectedAccountId(preSelectedAccountId);
      } else {
        const digitalWallet = childAccounts.find(a => a.type === 'MAIN_BALANCE') || childAccounts[0];
        setSelectedAccountId(digitalWallet.id);
      }
    }
  }, [childAccounts, selectedAccountId, preSelectedAccountId]);

  const selectedAccount = childAccounts.find(a => a.id === selectedAccountId);
  const currentBalance = selectedAccount ? Number(selectedAccount.derivedBalance) : 0;
  const parsedAmount = parseFloat(amount) || 0;
  const exceedsBalance = parsedAmount > currentBalance;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowConfirm(true);
  };

  const handleConfirm = () => {
    if (!selectedAccountId) {
      alert("No account selected.");
      return;
    }

    createMovement.mutate(
      {
        type: 'EXPENSE',
        sourceProvider: 'MANUAL',
        amount: parsedAmount,
        category,
        description: note ? `${description} - ${note}` : description,
        businessReason: category,
        sourceAccountId: selectedAccountId,
      },
      {
        onSuccess: () => {
          setSuccess(true);
          setShowConfirm(false);
          setTimeout(() => navigate('/child'), 1500);
        },
        onError: () => {
          setShowConfirm(false);
        },
      }
    );
  };

  const errorMessage = createMovement.error
    ? (createMovement.error as any)?.response?.data?.error || (createMovement.error as any)?.response?.data?.message || 'Failed to record expense.'
    : null;

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center animate-fade-in-up">
          <CheckCircle2 size={80} style={{ color: 'var(--text-primary)' }} className="mx-auto mb-6 drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]" />
          <h2 className="text-3xl font-bold tracking-tight mb-2" style={{ color: 'var(--text-primary)' }}>Expense Recorded</h2>
          <p className="text-lg font-mono font-medium" style={{ color: 'var(--text-secondary)' }}>
            -{formatCurrency(parsedAmount)}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24 font-sans text-white">
      <div className="max-w-md mx-auto px-4 sm:px-6 pt-4">
        
        {/* Header */}
        <div className="flex items-center gap-4 mb-8 animate-fade-in-up">
          <button
            onClick={() => navigate(-1)}
            className="w-12 h-12 rounded-[1.25rem] flex items-center justify-center transition-colors shrink-0 glass-button glass-elevated text-white/70 hover:text-white"
          >
            <ChevronLeft size={24} />
          </button>
          <div className="flex-1 flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--debit-glow)' }}>Record Expense</h1>
              <p className="text-xs uppercase tracking-widest mt-1" style={{ color: 'var(--text-secondary)' }}>Money Spent</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--text-tertiary)' }}>Balance</p>
              <p className="text-sm font-bold font-mono" style={{ color: 'var(--credit-glow)' }}>{formatCurrency(currentBalance)}</p>
            </div>
          </div>
        </div>

        {/* Form */}
        <div className="glass rounded-[2.5rem] p-6 sm:p-8 animate-fade-in-up stagger-1">
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Amount */}
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] mb-3" style={{ color: 'var(--text-tertiary)' }}>
                Amount
              </label>
              <div className="relative">
                <span className="absolute left-5 top-1/2 -translate-y-1/2 text-2xl font-mono font-bold" style={{ color: 'var(--debit-glow)' }}>₹</span>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  required
                  min="1"
                  step="1"
                  className="w-full pl-12 pr-5 py-5 rounded-[1.5rem] text-4xl font-mono font-bold outline-none transition-all duration-300"
                  style={{ 
                    background: 'rgba(0,0,0,0.4)', 
                    border: '1px solid var(--border-dark)',
                    borderTop: '1px solid rgba(255,255,255,0.05)',
                    color: 'var(--debit-glow)',
                    boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.5)'
                  }}
                />
              </div>
              {exceedsBalance && amount && (
                <div className="flex items-center gap-2 mt-3 px-4 py-3 rounded-xl" style={{ background: 'rgba(251, 113, 133, 0.1)', color: 'var(--debit-glow)' }}>
                  <AlertCircle size={14} />
                  <p className="text-[11px] font-medium uppercase tracking-wide">Exceeds current balance</p>
                </div>
              )}
            </div>

            {/* Account Selection */}
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] mb-3" style={{ color: 'var(--text-tertiary)' }}>
                Pay From
              </label>
              <div className="flex flex-wrap gap-2">
                {childAccounts.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => setSelectedAccountId(acc.id)}
                    className="px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 flex-1 min-w-[120px]"
                    style={{
                      background: selectedAccountId === acc.id ? 'var(--debit-light)' : 'rgba(255,255,255,0.02)',
                      border: `1px solid ${selectedAccountId === acc.id ? 'rgba(251,113,133,0.3)' : 'var(--border-dark)'}`,
                      color: selectedAccountId === acc.id ? 'var(--debit-glow)' : 'var(--text-secondary)',
                      boxShadow: selectedAccountId === acc.id ? 'var(--shadow-glow-debit)' : 'none'
                    }}
                  >
                    {acc.type === 'MAIN_BALANCE' ? 'Digital Wallet' : 'Cash Wallet'}
                    <div className="text-[10px] opacity-70 mt-1">{formatCurrency(Number(acc.derivedBalance))}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Category */}
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] mb-3" style={{ color: 'var(--text-tertiary)' }}>
                Category
              </label>
              <div className="flex flex-wrap gap-2">
                {DEBIT_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className="px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200"
                    style={{
                      background: category === cat ? 'var(--debit-light)' : 'rgba(255,255,255,0.02)',
                      border: `1px solid ${category === cat ? 'rgba(251,113,133,0.3)' : 'var(--border-dark)'}`,
                      color: category === cat ? 'var(--debit-glow)' : 'var(--text-secondary)',
                      boxShadow: category === cat ? 'var(--shadow-glow-debit)' : 'none'
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] mb-3" style={{ color: 'var(--text-tertiary)' }}>
                Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What did you spend on?"
                required
                className="w-full px-5 py-4 rounded-[1.25rem] text-sm outline-none transition-all duration-300 placeholder:text-white/20"
                style={{ 
                  background: 'rgba(0,0,0,0.4)', 
                  border: '1px solid var(--border-dark)', 
                  color: 'var(--text-primary)',
                  boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.3)'
                }}
              />
            </div>

            {/* Note */}
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.2em] mb-3" style={{ color: 'var(--text-tertiary)' }}>
                Note <span style={{ color: 'var(--text-secondary)', textTransform: 'lowercase' }}>(optional)</span>
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Any extra details..."
                rows={2}
                className="w-full px-5 py-4 rounded-[1.25rem] text-sm outline-none transition-all duration-300 resize-none placeholder:text-white/20"
                style={{ 
                  background: 'rgba(0,0,0,0.4)', 
                  border: '1px solid var(--border-dark)', 
                  color: 'var(--text-primary)',
                  boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.3)'
                }}
              />
            </div>

            {errorMessage && (
              <div className="px-5 py-4 rounded-xl text-sm" style={{ background: 'var(--debit-light)', color: 'var(--debit-glow)' }}>
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={!amount || !category || !description || exceedsBalance}
              className="glass-button w-full py-5 mt-4 rounded-[1.5rem] text-base font-bold tracking-wide transition-all duration-300 disabled:opacity-40"
              style={{ background: 'var(--debit)', color: '#000', boxShadow: '0 0 30px rgba(251,113,133,0.3)' }}
            >
              Confirm Expense
            </button>
          </form>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <BottomSheet isOpen={showConfirm} onClose={() => setShowConfirm(false)} showHandle={true} title="Are you sure?">
        <div className="text-center pb-4 pt-2">
          <div className="w-16 h-16 rounded-full mx-auto flex items-center justify-center mb-6" style={{ background: 'var(--debit-light)', color: 'var(--debit-glow)' }}>
            <span className="text-2xl font-bold font-mono">-</span>
          </div>
          <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
            You are recording <span className="font-mono font-bold" style={{ color: 'var(--debit-glow)' }}>{formatCurrency(parseFloat(amount))}</span> for {category}.
          </p>
          {exceedsBalance && (
            <div className="flex items-center justify-center gap-2 mb-6 px-4 py-3 rounded-xl" style={{ background: 'rgba(251, 113, 133, 0.1)', color: 'var(--debit-glow)' }}>
              <AlertCircle size={14} />
              <p className="text-xs font-medium uppercase tracking-wide">This makes balance negative</p>
            </div>
          )}
          <div className="flex flex-col gap-3">
            <button
              onClick={handleConfirm}
              disabled={createMovement.isPending}
              className="glass-button w-full py-4 rounded-[1.25rem] text-sm font-bold transition-all disabled:opacity-50"
              style={{ background: 'var(--debit)', color: '#000' }}
            >
              {createMovement.isPending ? 'Processing...' : 'Yes, Record Expense'}
            </button>
            <button
              onClick={() => setShowConfirm(false)}
              className="w-full py-4 rounded-[1.25rem] text-sm font-medium transition-all hover:bg-white/5"
              style={{ color: 'var(--text-secondary)' }}
            >
              Cancel
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
