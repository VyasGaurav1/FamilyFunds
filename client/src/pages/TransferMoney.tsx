import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { useNetwork } from '@/hooks/useNetwork';
import { useFamilyAccounts, useFamilyMembers, type Account } from '@/hooks/useAccounts';
import { useCreateMovement } from '@/hooks/useMovements';
import { useCreateVerification } from '@/hooks/useVerifications';
import { ArrowLeft, CheckCircle2, Loader2, RefreshCcw, Wallet, Landmark, Target, Gift } from 'lucide-react';
import { LoadingState } from '../components/shared/LoadingState';

export const TransferMoney: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthStore();
  const { isOnline } = useNetwork();
  
  const queryParams = new URLSearchParams(location.search);
  const targetChildId = queryParams.get('childId');

  // UX Steps: 1 = Destination Member, 2 = Amount & Review
  const [step, setStep] = useState(1);
  
  const [sourceAccount, setSourceAccount] = useState<Account | null>(null);
  const [destinationAccount, setDestinationAccount] = useState<Account | null>(null);
  
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [category, setCategory] = useState('Transfer');
  
  const [isSuccess, setIsSuccess] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [undoCountdown, setUndoCountdown] = useState(0);
  
  const { data: familyAccounts, isLoading: loadingFamilyAccounts } = useFamilyAccounts();
  const { data: familyMembersData } = useFamilyMembers();
  
  const myAccounts = familyAccounts?.filter(acc => acc.ownerId === user?.id) || [];
  
  let otherAccounts = familyAccounts?.filter(acc => acc.id !== sourceAccount?.id && acc.ownerId !== user?.id) || [];
  
  if (user?.role === 'child') {
    otherAccounts = otherAccounts.filter(acc => acc.type !== 'TREASURY');
  }

  if (targetChildId) {
    otherAccounts = otherAccounts.filter(acc => acc.ownerId === targetChildId);
  }

  const getMemberName = (ownerId: string | null) => {
    if (!ownerId) return 'System';
    if (familyMembersData?.parent.id === ownerId) return familyMembersData.parent.name;
    const child = familyMembersData?.children.find(c => c.id === ownerId);
    if (child) return child.name;
    return 'Unknown';
  };

  const destinationGroups = otherAccounts.reduce((acc, account) => {
    const key = account.ownerId || 'system';
    if (!acc[key]) {
      acc[key] = {
        ownerId: account.ownerId,
        name: getMemberName(account.ownerId),
        accounts: []
      };
    }
    acc[key].accounts.push(account);
    return acc;
  }, {} as Record<string, { ownerId: string | null, name: string, accounts: Account[] }>);
  
  const { mutateAsync: createMovement, isPending: isMovementPending } = useCreateMovement();
  const { mutateAsync: createVerification, isPending: isVerificationPending } = useCreateVerification();
  const isPending = isMovementPending || isVerificationPending;

  useEffect(() => {
    if (user?.role === 'parent') return;
    if (destinationAccount) {
      const matchingSource = myAccounts.find(a => a.type === destinationAccount.type);
      if (matchingSource && matchingSource.id !== sourceAccount?.id) {
        setSourceAccount(matchingSource);
      }
    } else if (myAccounts.length > 0 && !sourceAccount) {
      setSourceAccount(myAccounts.find(a => a.type === 'MAIN_BALANCE') || myAccounts[0]);
    }
  }, [destinationAccount, myAccounts, sourceAccount, user?.role]);

  const availableSourceAccounts = user?.role === 'child' && destinationAccount
    ? myAccounts.filter(a => a.type === destinationAccount.type)
    : myAccounts;

  const handleBack = () => {
    if (step === 1) navigate(-1);
    else {
      setStep(1);
      setDestinationAccount(null);
    }
  };

  const handleExecuteTransfer = () => {
    if ((user?.role === 'child' && !sourceAccount) || !destinationAccount || !amount) return;
    setIsExecuting(true);
    setUndoCountdown(3);
  };

  const handleCancelUndo = () => {
    setIsExecuting(false);
    setUndoCountdown(0);
  };

  useEffect(() => {
    let timer: any;
    if (undoCountdown > 0) {
      timer = setTimeout(() => setUndoCountdown(c => c - 1), 1000);
    } else if (undoCountdown === 0 && isExecuting && !isSuccess) {
      performTransfer();
    }
    return () => clearTimeout(timer);
  }, [undoCountdown, isExecuting, isSuccess]);

  const performTransfer = async () => {
    try {
      // If Parent sending to Child, create a Verification Request for the child
      if (user?.role === 'parent' && destinationAccount?.ownerId !== user?.id) {
        await createVerification({
          targetId: destinationAccount!.ownerId || '',
          targetType: 'USER',
          verificationType: 'CHILD_VERIFICATION',
          verifierId: destinationAccount!.ownerId || '', // Child must verify
          payload: {
            amount: Number(amount),
            currency: destinationAccount!.currency,
            category: category,
            note: notes,
            sourceAccountId: sourceAccount?.id,
            destinationAccountId: destinationAccount!.id
          }
        });
      } else {
        // Direct Movement
        await createMovement({
          type: 'INTERNAL_TRANSFER',
          sourceProvider: 'MANUAL',
          businessReason: 'USER_TRANSFER',
          amount: Number(amount),
          currency: destinationAccount!.currency,
          category: category,
          description: notes,
          sourceAccountId: sourceAccount?.id,
          destinationAccountId: destinationAccount!.id
        });
      }
      
      setIsSuccess(true);
      setTimeout(() => {
        if (targetChildId) {
          navigate(`/parent/child/${targetChildId}`);
        } else {
          navigate(user?.role === 'parent' ? '/parent/family' : '/child');
        }
      }, 3000);
    } catch (error) {
      console.error('Transfer failed:', error);
      alert('Failed to execute transfer. Please try again.');
      setIsExecuting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="fixed inset-0 bg-background z-[100] flex flex-col items-center justify-center p-6 text-center animate-fade-in">
        <div className="w-24 h-24 rounded-full bg-green-500/20 flex items-center justify-center mb-6">
          <CheckCircle2 size={48} className="text-green-500 animate-bounce" />
        </div>
        <h2 className="text-3xl font-bold text-text-primary mb-2">Transfer Successful!</h2>
        <p className="text-text-secondary mb-8">
          {user?.role === 'parent' && destinationAccount?.ownerId !== user?.id 
            ? `Verification request sent to add ${sourceAccount?.currency === 'INR' ? '₹' : '$'}${amount} to ${destinationAccount?.name}`
            : `Moved ${sourceAccount?.currency === 'INR' ? '₹' : '$'}${amount} to ${destinationAccount?.name}`
          }
        </p>
        <p className="text-sm text-text-tertiary animate-pulse">Redirecting you to dashboard...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24 font-sans text-white relative">
      <div className="pt-4 pb-6 px-6 lg:px-12 flex items-center gap-4">
        <button onClick={handleBack} className="w-10 h-10 rounded-full glass flex items-center justify-center hover:bg-white/10 transition-colors">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold tracking-tight text-text-primary">Send Money</h1>
      </div>

      <div className="max-w-3xl mx-auto px-6 lg:px-12">
        <div className="flex gap-2 mb-8">
          {[1, 2].map(i => (
            <div key={i} className={`h-1.5 flex-1 rounded-full ${step >= i ? 'bg-primary-glow shadow-[0_0_8px_var(--primary-glow)]' : 'bg-white/10'}`} />
          ))}
        </div>

        {loadingFamilyAccounts ? (
          <LoadingState type="card" count={1} />
        ) : (user?.role === 'child' && !sourceAccount && myAccounts && myAccounts.length === 0) ? (
          <div className="p-8 text-center glass rounded-2xl">
            <p className="text-text-secondary">Your account is not fully set up. Please contact support.</p>
          </div>
        ) : (
          <>
            {/* STEP 1: Destination Account */}
            {step === 1 && (
              <div className="animate-fade-in-up">
                <h2 className="text-xl font-semibold mb-6 text-text-primary">Where are you sending to?</h2>
                <div className="space-y-3">
                  {Object.values(destinationGroups).map(group => (
                    <div 
                      key={group.name}
                      className="glass p-4 rounded-xl cursor-pointer hover:bg-white/10 flex items-center gap-4 transition-all"
                      onClick={() => { 
                        const defaultAccount = group.accounts.find(a => a.type === 'MAIN_BALANCE') || group.accounts[0];
                        setDestinationAccount(defaultAccount); 
                        setStep(2); 
                      }}
                    >
                      <div className="w-12 h-12 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold">
                        <Gift size={20} />
                      </div>
                      <div>
                        <p className="font-semibold text-text-primary">
                          {group.name}
                        </p>
                        <p className="text-xs text-text-tertiary uppercase tracking-wider">
                          {group.accounts.length > 1 ? `${group.accounts.length} Wallets Available` : group.accounts[0].type === 'MAIN_BALANCE' ? 'Digital Wallet' : group.accounts[0].type === 'CASH_WALLET' ? 'Cash Wallet' : group.accounts[0].type.replace('_', ' ')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 2: Review & Transfer */}
            {step === 2 && (
              <div className="animate-fade-in-up max-w-md mx-auto space-y-6">
                <div className="text-center mb-8">
                  <p className="text-sm text-text-tertiary uppercase tracking-widest font-medium mb-4">Amount to Send</p>
                  <div className="flex justify-center items-center gap-2 text-6xl font-bold text-text-primary">
                    <span className="text-text-tertiary text-4xl">{destinationAccount?.currency === 'INR' ? '₹' : '$'}</span>
                    <input 
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0"
                      className="bg-transparent border-none outline-none w-48 text-center focus:ring-0 placeholder:text-white/10"
                      autoFocus
                    />
                  </div>
                  {user?.role === 'child' && sourceAccount && Number(amount) > sourceAccount.derivedBalance && (
                    <p className="text-xs text-rose-500 mt-3 font-semibold uppercase tracking-widest animate-pulse">
                      Insufficient funds (Available: {sourceAccount.currency === 'INR' ? '₹' : '$'}{sourceAccount.derivedBalance})
                    </p>
                  )}
                </div>

                <div className="glass p-5 rounded-2xl space-y-4">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-text-secondary">Sending To</span>
                    {(() => {
                      const group = destinationAccount ? Object.values(destinationGroups).find(g => g.accounts.some(a => a.id === destinationAccount.id)) : null;
                      if (!group || !destinationAccount) return null;
                      if (group.accounts.length === 1) {
                         return <span className="font-semibold text-primary-glow">{group.name} - {destinationAccount.type === 'MAIN_BALANCE' ? 'Digital Wallet' : destinationAccount.type === 'CASH_WALLET' ? 'Cash Wallet' : destinationAccount.type.replace('_', ' ')}</span>
                      }
                      return (
                        <select
                          value={destinationAccount.id}
                          onChange={(e) => setDestinationAccount(group.accounts.find(a => a.id === e.target.value) || null)}
                          className="bg-transparent text-primary-glow font-semibold focus:outline-none text-right appearance-none"
                        >
                          {group.accounts.map(a => (
                            <option key={a.id} value={a.id} className="bg-background text-white">
                              {group.name} - {a.type === 'MAIN_BALANCE' ? 'Digital Wallet' : a.type === 'CASH_WALLET' ? 'Cash Wallet' : a.type.replace('_', ' ')}
                            </option>
                          ))}
                        </select>
                      )
                    })()}
                  </div>
                  
                  {availableSourceAccounts.length > 0 && user?.role === 'child' && (
                    <div className="flex justify-between items-center text-sm border-t border-white/10 pt-4 mt-4">
                      <span className="text-text-secondary">Sending From</span>
                      {availableSourceAccounts.length === 1 ? (
                        <span className="font-semibold text-primary-glow text-right">
                          {availableSourceAccounts[0].type === 'MAIN_BALANCE' ? 'Digital Wallet' : availableSourceAccounts[0].type === 'CASH_WALLET' ? 'Cash Wallet' : availableSourceAccounts[0].type.replace('_', ' ')} (Bal: {availableSourceAccounts[0].derivedBalance})
                        </span>
                      ) : (
                        <select
                          value={sourceAccount?.id}
                          onChange={(e) => setSourceAccount(availableSourceAccounts.find(a => a.id === e.target.value) || null)}
                          className="bg-transparent text-primary-glow font-semibold focus:outline-none text-right appearance-none"
                        >
                          {availableSourceAccounts.map(a => (
                            <option key={a.id} value={a.id} className="bg-background text-white">{a.type === 'MAIN_BALANCE' ? 'Digital Wallet' : a.type === 'CASH_WALLET' ? 'Cash Wallet' : a.type.replace('_', ' ')} (Bal: {a.derivedBalance})</option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-text-tertiary uppercase tracking-wider mb-2 block">Category</label>
                    <select 
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-primary-glow"
                    >
                      <option className="bg-background text-white" value="Transfer">Transfer</option>
                      <option className="bg-background text-white" value="Allowance">Allowance</option>
                      <option className="bg-background text-white" value="Gift">Gift</option>
                      <option className="bg-background text-white" value="Goal Funding">Goal Funding</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="text-xs text-text-tertiary uppercase tracking-wider mb-2 block">Smart Notes</label>
                    <textarea 
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="What is this for?"
                      rows={2}
                      className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-primary-glow resize-none"
                    />
                  </div>
                </div>

                {isExecuting && undoCountdown > 0 ? (
                  <div className="mt-6 flex flex-col items-center justify-center animate-fade-in">
                    <div className="relative w-16 h-16 flex items-center justify-center mb-4">
                      <svg className="absolute inset-0 w-full h-full -rotate-90">
                        <circle cx="32" cy="32" r="30" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4" />
                        <circle cx="32" cy="32" r="30" fill="none" stroke="var(--primary-glow)" strokeWidth="4" 
                                strokeDasharray="188" strokeDashoffset={188 - (188 * undoCountdown / 3)} 
                                style={{ transition: 'stroke-dashoffset 1s linear' }} />
                      </svg>
                      <span className="text-xl font-bold text-white z-10">{undoCountdown}</span>
                    </div>
                    <button 
                      onClick={handleCancelUndo}
                      className="px-6 py-2 rounded-full border border-white/20 text-white hover:bg-white/10 transition-colors uppercase tracking-widest text-xs font-bold"
                    >
                      Cancel Transfer
                    </button>
                  </div>
                ) : (
                  <button 
                    onClick={handleExecuteTransfer}
                    disabled={!isOnline || isPending || isExecuting || !amount || Number(amount) <= 0 || (sourceAccount ? Number(amount) > sourceAccount.derivedBalance : false)}
                    className="w-full mt-6 h-14 rounded-full flex items-center justify-center gap-2 font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    style={{ background: 'var(--primary)', color: 'white', boxShadow: 'var(--shadow-glow-primary)' }}
                  >
                    {!isOnline ? (
                      <>Offline - Cannot Transfer</>
                    ) : isPending || isExecuting ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <>Swipe to Transfer <RefreshCcw size={18} /></>
                    )}
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
