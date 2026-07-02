import { useState, useMemo } from 'react';
import { Bell, CheckCircle, BellOff, Undo, Clock, AlertTriangle, Lightbulb, Info, X, Check } from 'lucide-react';
import { BottomSheet } from '@/components/shared/BottomSheet';
import { useNotifications, useMarkNotificationRead, useMarkAllNotificationsRead } from '@/hooks/useIntelligence';
import { formatRelativeTime } from '@/lib/utils';

interface NotificationPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const NOTIF_ICON: Record<string, any> = {
  ALERT: AlertTriangle,
  INSIGHT: Lightbulb,
  INFO: Info,
  SUCCESS: CheckCircle,
};

const NOTIF_COLOR: Record<string, string> = {
  ALERT: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  INSIGHT: 'text-purple-400 bg-purple-400/10 border-purple-400/20',
  INFO: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  SUCCESS: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
};

function groupByTime(notifications: any[]) {
  const now = new Date();
  const todayStr = now.toDateString();
  const yesterdayStr = new Date(now.getTime() - 86400000).toDateString();

  const groups: Record<string, any[]> = { 'Today': [], 'Yesterday': [], 'Earlier': [] };
  notifications.forEach(n => {
    const d = new Date(n.createdAt);
    if (d.toDateString() === todayStr) groups['Today'].push(n);
    else if (d.toDateString() === yesterdayStr) groups['Yesterday'].push(n);
    else groups['Earlier'].push(n);
  });
  return groups;
}

export function NotificationPanel({ open, onOpenChange }: NotificationPanelProps) {
  const { data = [], isLoading } = useNotifications();
  const notifications = Array.isArray(data) ? data : data.data || [];
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const [snoozed, setSnoozed] = useState<Set<string>>(new Set());
  const [justMuted, setJustMuted] = useState<string | null>(null);

  const visible = useMemo(() =>
    (notifications as any[]).filter((n: any) => !snoozed.has(n.id)),
    [notifications, snoozed]
  );

  const unread = visible.filter((n: any) => !n.readAt);
  const grouped = useMemo(() => groupByTime(visible), [visible]);
  const hasItems = visible.length > 0;

  const handleSnooze = (id: string) => {
    setSnoozed(prev => new Set([...prev, id]));
    setJustMuted(id);
    setTimeout(() => setJustMuted(null), 3000);
  };

  const handleUndo = (id: string) => {
    setSnoozed(prev => { const s = new Set(prev); s.delete(id); return s; });
    setJustMuted(null);
  };

  return (
    <BottomSheet isOpen={open} onClose={() => onOpenChange(false)} showHandle={false}>
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-4 pt-2">
        <div className="flex items-center gap-3">
          <Bell size={18} className="text-primary-glow" />
          <h2 className="font-bold text-sm tracking-wide">Notifications</h2>
          {unread.length > 0 && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary-glow/20 text-primary-glow border border-primary-glow/30">
              {unread.length} new
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unread.length > 0 && (
            <button
              onClick={() => markAllRead.mutate()}
              className="text-[10px] font-bold uppercase tracking-wider text-text-tertiary hover:text-white transition-colors"
            >
              Mark all read
            </button>
          )}
        </div>
      </div>

      <div className="overflow-y-auto hide-scrollbar">
        {/* Undo snooze toast */}
        {justMuted && (
          <div className="mb-3 flex items-center justify-between p-3 bg-white/5 border border-white/10 rounded-xl text-xs">
            <span className="text-text-secondary">Notification snoozed</span>
            <button onClick={() => handleUndo(justMuted)} className="flex items-center gap-1 text-primary-glow font-bold hover:opacity-80">
              <Undo size={12} /> Undo
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="p-8 text-center text-text-tertiary text-sm">Loading...</div>
        ) : !hasItems ? (
          <div className="p-10 text-center">
            <CheckCircle size={40} className="mx-auto mb-3 text-credit-glow opacity-60" />
            <p className="text-sm font-semibold">All caught up!</p>
            <p className="text-xs text-text-tertiary mt-1">No notifications right now.</p>
          </div>
        ) : (
          <div className="space-y-5 pb-4">
            {Object.entries(grouped).map(([group, items]) => {
              if (items.length === 0) return null;
              return (
                <div key={group}>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-text-tertiary mb-2 px-2">{group}</p>
                  <div className="space-y-1.5">
                    {items.map((n: any) => {
                      const type = n.type || 'INFO';
                      const NIcon = NOTIF_ICON[type] || Info;
                      const colorClass = NOTIF_COLOR[type] || NOTIF_COLOR.INFO;
                      const isUnread = !n.readAt;

                      return (
                        <div
                          key={n.id}
                          className={`relative rounded-2xl p-4 border transition-all group ${isUnread ? 'bg-white/5 border-white/10' : 'bg-transparent border-transparent hover:bg-white/3'}`}
                        >
                          <div className="flex gap-3">
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${colorClass}`}>
                              <NIcon size={16} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <p className={`text-sm font-semibold leading-tight ${isUnread ? 'text-white' : 'text-text-secondary'}`}>
                                  {n.title || n.message}
                                </p>
                                {isUnread && <div className="w-2 h-2 rounded-full bg-primary-glow shrink-0 mt-1" />}
                              </div>
                              {n.body && <p className="text-xs text-text-tertiary mt-1 leading-relaxed">{n.body}</p>}
                              <p className="text-[10px] text-text-tertiary uppercase tracking-widest mt-2">{formatRelativeTime(n.createdAt)}</p>
                            </div>
                          </div>

                          {/* Action row */}
                          <div className="flex gap-2 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                            {isUnread && (
                              <button
                                onClick={() => markRead.mutate(n.id)}
                                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 text-[10px] font-bold text-text-secondary hover:text-white hover:bg-white/10 transition-colors uppercase tracking-wider"
                              >
                                <Check size={10} /> Mark read
                              </button>
                            )}
                            <button
                              onClick={() => handleSnooze(n.id)}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 text-[10px] font-bold text-text-secondary hover:text-white hover:bg-white/10 transition-colors uppercase tracking-wider"
                            >
                              <BellOff size={10} /> Snooze
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
