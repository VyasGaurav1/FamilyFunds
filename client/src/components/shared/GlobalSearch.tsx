import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, Users, Activity, Settings, Target, Loader2, ArrowRight } from 'lucide-react';
import { BottomSheet } from '@/components/shared/BottomSheet';
import { useAuthStore } from '@/stores/authStore';
import api from '@/lib/api';
import { useDebounce } from '@/hooks/useDebounce';

interface SearchResult {
  id: string;
  title: string;
  subtitle?: string;
  type: 'child' | 'transaction' | 'setting' | 'goal';
  url: string;
}

export function GlobalSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const debouncedQuery = useDebounce(query, 300);

  const performSearch = useCallback(async (q: string) => {
    if (!q || q.trim().length < 2) {
      setResults([]);
      return;
    }
    setIsLoading(true);
    try {
      const res = await api.get(`/search?q=${encodeURIComponent(q.trim())}`);
      setResults(res.data.data || []);
    } catch (err) {
      console.error('[GlobalSearch] API error:', err);
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    performSearch(debouncedQuery);
  }, [debouncedQuery, performSearch]);

  // Reset on close
  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults([]);
    }
  }, [open]);

  const handleSelect = (result: SearchResult) => {
    onOpenChange(false);
    navigate(result.url);
  };

  const quickLinks = user?.role === 'parent'
    ? [
        { label: 'Reports', q: 'reports', url: '/parent/analytics' },
        { label: 'Settings', q: 'settings', url: '/parent/settings' },
        { label: 'Inbox', q: 'inbox', url: '/parent/inbox' },
        { label: 'Sources', q: 'sources', url: '/parent/sources' },
      ]
    : [
        { label: 'Goals', q: 'goals', url: '/child/goals' },
        { label: 'Settings', q: 'settings', url: '/child/settings' },
      ];

  return (
    <BottomSheet isOpen={open} onClose={() => onOpenChange(false)} showHandle={false}>
      {/* Search bar */}
      <div className="flex items-center pb-3 border-b border-white/5 mb-2 mt-2">
        {isLoading
          ? <Loader2 size={20} className="text-[var(--primary-glow)] shrink-0 animate-spin" />
          : <Search size={20} className="text-[var(--text-tertiary)] shrink-0" />
        }
        <input
          type="text"
          autoFocus
          placeholder="Search transactions, children..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1 bg-transparent border-none outline-none text-white px-3 py-2 text-base placeholder:text-white/30"
        />
      </div>

      <div className="overflow-y-auto hide-scrollbar min-h-[300px]">
        {/* Live results */}
        {query.length >= 2 && (
          <div className="space-y-1">
            {results.length === 0 && !isLoading && (
              <div className="p-8 text-center text-[var(--text-tertiary)]">
                <Search size={32} className="mx-auto mb-3 opacity-20" />
                <p className="text-sm">No results for "{query}"</p>
              </div>
            )}
            {results.map((r) => (
              <button
                key={r.id}
                onClick={() => handleSelect(r)}
                className="w-full text-left flex items-center gap-4 p-3 rounded-xl hover:bg-white/10 transition-colors focus:bg-white/10 outline-none group"
              >
                <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                  {r.type === 'child' && <Users size={16} className="text-[var(--primary-glow)]" />}
                  {r.type === 'transaction' && <Activity size={16} className="text-[var(--secondary-glow)]" />}
                  {r.type === 'setting' && <Settings size={16} className="text-[var(--text-secondary)]" />}
                  {r.type === 'goal' && <Target size={16} className="text-[var(--credit-glow)]" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-white truncate">{r.title}</p>
                  {r.subtitle && <p className="text-xs text-[var(--text-tertiary)] truncate">{r.subtitle}</p>}
                </div>
                <ArrowRight size={14} className="text-white/20 group-hover:text-white/60 transition-colors shrink-0" />
              </button>
            ))}
          </div>
        )}

        {/* Quick links (when no query) */}
        {!query && (
          <div className="pt-2">
            <p className="text-xs text-[var(--text-tertiary)] uppercase tracking-widest font-semibold mb-3">Quick Links</p>
            <div className="flex flex-wrap gap-2">
              {quickLinks.map(link => (
                <button
                  key={link.label}
                  onClick={() => handleSelect({ id: link.label, title: link.label, type: 'setting', url: link.url })}
                  className="text-[11px] px-3 py-1.5 rounded-full bg-white/5 border border-white/10 cursor-pointer hover:bg-white/10 transition-colors text-white/70 hover:text-white"
                >
                  {link.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
