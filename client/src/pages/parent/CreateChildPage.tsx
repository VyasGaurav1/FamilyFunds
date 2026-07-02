import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCreateChild, useCheckUsername } from '@/hooks/useChildren';

export default function CreateChildPage() {
  const navigate = useNavigate();
  const createChild = useCreateChild();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [openingBalance, setOpeningBalance] = useState('');

  const { data: isAvailable, isLoading: checkingUsername } = useCheckUsername(username);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createChild.mutate(
      {
        name,
        username,
        password,
        openingBalance: parseFloat(openingBalance) || 0,
      },
      {
        onSuccess: () => {
          navigate('/parent');
        },
      }
    );
  };

  const errorMessage = createChild.error
    ? (createChild.error as any)?.response?.data?.message || 'Failed to create child account.'
    : null;

  return (
    <div className="min-h-screen" style={{ background: 'var(--background)' }}>
      <div className="page-container max-w-lg mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8 animate-fade-slide-up">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-xl flex items-center justify-center transition-colors"
            style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
          >
            <svg className="w-5 h-5" style={{ color: 'var(--text-primary)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Add Child Account</h1>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Create a new account for your child</p>
          </div>
        </div>

        {/* Form */}
        <div className="rounded-2xl p-6 animate-fade-slide-up" style={{ background: 'var(--surface)', border: '1px solid var(--border)', animationDelay: '50ms' }}>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>
                Child's Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter child's name"
                required
                minLength={2}
                className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all duration-200 focus:ring-2"
                style={{ background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--text-primary)', '--tw-ring-color': 'var(--primary)' } as React.CSSProperties}
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                placeholder="Choose a username"
                required
                minLength={3}
                className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all duration-200 focus:ring-2"
                style={{ background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--text-primary)', '--tw-ring-color': 'var(--primary)' } as React.CSSProperties}
              />
              {username.length >= 3 && (
                <p className="text-xs mt-1.5" style={{ color: checkingUsername ? 'var(--text-secondary)' : isAvailable ? 'var(--credit)' : 'var(--debit)' }}>
                  {checkingUsername ? 'Checking...' : isAvailable ? '✓ Username available' : '✗ Username taken'}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Set a password"
                required
                minLength={4}
                className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all duration-200 focus:ring-2"
                style={{ background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--text-primary)', '--tw-ring-color': 'var(--primary)' } as React.CSSProperties}
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>
                Opening Balance (₹)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-mono" style={{ color: 'var(--text-secondary)' }}>₹</span>
                <input
                  type="number"
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(e.target.value)}
                  placeholder="0"
                  min="0"
                  step="1"
                  className="w-full pl-8 pr-4 py-3 rounded-xl text-sm font-mono outline-none transition-all duration-200 focus:ring-2"
                  style={{ background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--text-primary)', '--tw-ring-color': 'var(--primary)' } as React.CSSProperties}
                />
              </div>
            </div>

            {errorMessage && (
              <div className="px-4 py-3 rounded-xl text-sm animate-fade-in" style={{ background: 'var(--debit-light)', color: 'var(--debit)' }}>
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={createChild.isPending || (username.length >= 3 && isAvailable === false)}
              className="w-full py-3.5 rounded-xl text-sm font-semibold text-white transition-all duration-200 disabled:opacity-50 hover:opacity-90 active:scale-[0.98]"
              style={{ background: 'var(--primary)' }}
            >
              {createChild.isPending ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Creating...
                </span>
              ) : (
                'Create Account'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
