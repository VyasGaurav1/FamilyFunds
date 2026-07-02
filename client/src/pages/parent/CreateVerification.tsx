import React, { useState } from 'react';
import { useCreateVerification } from '@/hooks/useVerifications';
import { useChildren } from '@/hooks/useChildren';
import { useAccounts } from '@/hooks/useAccounts';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Loader2 } from 'lucide-react';

export const CreateVerification = () => {
  const navigate = useNavigate();
  const { data: children, isLoading: loadingChildren } = useChildren();
  const [selectedChild, setSelectedChild] = useState<string>('');
  const { data: accounts } = useAccounts(selectedChild);
  const { mutate: createVerification, isPending } = useCreateVerification();

  const [step, setStep] = useState(1);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Pocket Money');
  const [note, setNote] = useState('');

  const handleNext = () => {
    if (step === 1 && selectedChild) setStep(2);
  };

  const handleSubmit = () => {
    if (!selectedChild || !amount || Number(amount) <= 0) return;

    // Find the child's main account to set as destination
    const childAccounts = accounts?.filter(a => a.ownerId === selectedChild) || [];
    const destinationAccount = childAccounts.length > 0 ? childAccounts[0].id : undefined;

    createVerification({
      targetId: 'new_transfer',
      targetType: 'MONEY_MOVEMENT',
      verificationType: 'PARENT_APPROVAL',
      verifierId: selectedChild,
      payload: {
        amount: Number(amount),
        category,
        note,
        destinationAccountId: destinationAccount
      }
    }, {
      onSuccess: () => {
        navigate('/parent/requests');
      }
    });
  };

  return (
    <div className="pb-24 pt-4 px-5 max-w-md mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <button 
          onClick={() => step === 2 ? setStep(1) : navigate(-1)}
          className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white hover:bg-white/10 transition-colors"
        >
          <ChevronLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Verify Transfer</h1>
          <p className="text-white/60 text-sm">Ask your child to verify a payment</p>
        </div>
      </div>

      {step === 1 && (
        <div className="animate-fade-in space-y-6">
          <div>
            <label className="text-xs text-text-tertiary uppercase tracking-wider mb-4 block">Select Child</label>
            {loadingChildren ? (
              <div className="flex justify-center py-8"><Loader2 className="animate-spin text-primary" /></div>
            ) : (
              <div className="space-y-3">
                {children?.map(child => (
                  <div 
                    key={child.id}
                    onClick={() => {
                      setSelectedChild(child.id);
                      setStep(2);
                    }}
                    className={`glass p-4 rounded-xl cursor-pointer flex items-center gap-4 transition-all ${selectedChild === child.id ? 'border border-primary bg-white/10' : 'hover:bg-white/10 border border-transparent'}`}
                  >
                    <div className="w-12 h-12 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold text-xl">
                      {child.name.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-white">{child.name}</p>
                      <p className="text-xs text-text-tertiary">@{child.username}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="animate-fade-in-up space-y-6">
          <div className="text-center mb-8">
            <p className="text-sm text-text-tertiary uppercase tracking-widest font-medium mb-4">Amount Paid</p>
            <div className="flex justify-center items-center gap-2 text-6xl font-bold text-white">
              <span className="text-text-tertiary text-4xl">₹</span>
              <input 
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="bg-transparent border-none outline-none w-48 text-center focus:ring-0 placeholder:text-white/10"
                autoFocus
              />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs text-text-tertiary uppercase tracking-wider mb-2 block">Category</label>
              <select 
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-primary-glow"
              >
                <option className="bg-background text-white" value="Pocket Money">Pocket Money</option>
                <option className="bg-background text-white" value="School Fees">School Fees</option>
                <option className="bg-background text-white" value="Shopping">Shopping</option>
                <option className="bg-background text-white" value="Cash Deposit">Cash Deposit</option>
              </select>
            </div>
            
            <div>
              <label className="text-xs text-text-tertiary uppercase tracking-wider mb-2 block">Optional Note</label>
              <textarea 
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="E.g., Transferred to your bank account"
                rows={2}
                className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-primary-glow resize-none"
              />
            </div>
          </div>

          <button 
            onClick={handleSubmit}
            disabled={isPending || !amount || Number(amount) <= 0}
            className="w-full mt-6 h-14 rounded-full flex items-center justify-center gap-2 font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            style={{ background: 'var(--primary)', color: 'white', boxShadow: 'var(--shadow-glow-primary)' }}
          >
            {isPending ? <Loader2 className="animate-spin" /> : 'Send Verification Request'}
          </button>
        </div>
      )}
    </div>
  );
};
