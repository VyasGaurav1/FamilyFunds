import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { formatRelativeTime } from '@/lib/utils';
import { Activity, Code, Bug, RefreshCcw, GitBranch, Play, ChevronRight, Clock, Filter, Loader2 } from 'lucide-react';
import { LoadingState } from '@/components/shared/LoadingState';

const EVENT_TYPE_COLORS: Record<string, string> = {
  TransactionCreated: 'text-blue-400 border-blue-400/20 bg-blue-400/10',
  BudgetThresholdReached: 'text-amber-400 border-amber-400/20 bg-amber-400/10',
  AllowancePaid: 'text-emerald-400 border-emerald-400/20 bg-emerald-400/10',
  DuplicateTransactionDetected: 'text-rose-400 border-rose-400/20 bg-rose-400/10',
  AnomalyDetected: 'text-red-400 border-red-400/20 bg-red-400/10',
  GoalCompleted: 'text-purple-400 border-purple-400/20 bg-purple-400/10',
};

const getEventColor = (type: string) =>
  EVENT_TYPE_COLORS[type] ?? 'text-white/60 border-white/10 bg-white/5';

export default function EventInspector() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [traceEvents, setTraceEvents] = useState<any[]>([]);
  const [traceLoading, setTraceLoading] = useState(false);
  const [replayLoading, setReplayLoading] = useState(false);
  const [replayMsg, setReplayMsg] = useState<string | null>(null);
  const [filterType, setFilterType] = useState('');

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = filterType ? `?type=${filterType}` : '';
      const res = await api.get(`/observability/events${params}`);
      setEvents(res.data.data || []);
    } catch (err) {
      console.error('[EventInspector] Fetch error:', err);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, [filterType]);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  const handleSelectEvent = async (evt: any) => {
    setSelectedEvent(evt);
    setTraceEvents([]);
    setReplayMsg(null);
    if (evt.correlationId) {
      setTraceLoading(true);
      try {
        const res = await api.get(`/observability/trace/${evt.correlationId}`);
        setTraceEvents(res.data.data || []);
      } catch (_) {}
      finally { setTraceLoading(false); }
    }
  };

  const handleReplay = async () => {
    if (!selectedEvent?.eventId) return;
    setReplayLoading(true);
    setReplayMsg(null);
    try {
      const res = await api.post(`/observability/replay/${selectedEvent.eventId}`);
      setReplayMsg(res.data.message || 'Event replayed!');
      setTimeout(fetchEvents, 1000);
    } catch (err: any) {
      setReplayMsg(`Replay failed: ${err?.response?.data?.message || err.message}`);
    } finally {
      setReplayLoading(false);
    }
  };

  // Unique event types for filtering
  const eventTypes = Array.from(new Set(events.map(e => e.eventType)));

  return (
    <div className="min-h-screen pb-24 font-sans text-white relative flex" style={{ height: '100vh' }}>
      {/* Left panel */}
      <div className="w-1/2 p-6 overflow-y-auto h-full border-r border-white/10 flex flex-col gap-4">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <Bug className="text-primary-glow" size={20} /> Event Inspector
          </h1>
          <button onClick={fetchEvents} className="p-2 rounded-full hover:bg-white/10 transition-colors" title="Refresh">
            <RefreshCcw size={16} />
          </button>
        </div>

        {/* Filter bar */}
        <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1">
          <Filter size={14} className="text-white/40 shrink-0" />
          <button
            onClick={() => setFilterType('')}
            className={`text-[10px] px-3 py-1.5 rounded-full font-bold uppercase tracking-widest shrink-0 transition-colors ${!filterType ? 'bg-primary-glow/20 text-primary-glow border border-primary-glow/30' : 'bg-white/5 text-white/50 border border-white/10 hover:text-white'}`}
          >All</button>
          {eventTypes.slice(0, 6).map(type => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`text-[10px] px-3 py-1.5 rounded-full font-bold uppercase tracking-widest shrink-0 transition-colors ${filterType === type ? 'bg-primary-glow/20 text-primary-glow border border-primary-glow/30' : 'bg-white/5 text-white/50 border border-white/10 hover:text-white'}`}
            >{type.replace(/([A-Z])/g, ' $1').trim()}</button>
          ))}
        </div>

        {loading ? (
          <LoadingState type="card" count={3} />
        ) : events.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center opacity-30 gap-2">
            <Activity size={40} />
            <p className="text-sm">No events found</p>
          </div>
        ) : (
          <div className="space-y-2">
            {events.map((evt) => (
              <div
                key={evt.id}
                onClick={() => handleSelectEvent(evt)}
                className={`p-4 rounded-xl cursor-pointer transition-all border ${selectedEvent?.id === evt.id ? 'bg-white/10 border-white/30 shadow-lg' : 'bg-black/20 border-white/5 hover:bg-white/5'}`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border uppercase tracking-wider ${getEventColor(evt.eventType)}`}>
                    {evt.eventType}
                  </span>
                  <p className="text-[10px] text-white/40 uppercase tracking-widest">{formatRelativeTime(evt.createdAt)}</p>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-white/50">Source: <span className="text-white/70 font-mono">{evt.triggerSource}</span></p>
                  {evt.correlationId && (
                    <div className="flex items-center gap-1 text-[10px] text-white/30">
                      <GitBranch size={10} />
                      <span className="font-mono">trace</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right panel */}
      <div className="w-1/2 p-6 h-full overflow-y-auto bg-black/40">
        {selectedEvent ? (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-bold font-mono text-white/90">{selectedEvent.eventType}</h2>
                <p className="text-[10px] text-white/40 mt-1 font-mono">{selectedEvent.eventId}</p>
              </div>
              <button
                onClick={handleReplay}
                disabled={replayLoading}
                className="flex items-center gap-2 px-3 py-1.5 bg-primary-glow/20 text-primary-glow rounded-lg text-[10px] font-bold uppercase tracking-widest hover:bg-primary-glow/30 transition-colors disabled:opacity-50 shrink-0"
              >
                {replayLoading ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />}
                Replay
              </button>
            </div>

            {replayMsg && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-400 font-mono">
                {replayMsg}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-white/5 rounded-xl border border-white/10">
                <p className="text-[10px] text-white/40 uppercase tracking-wider mb-1">Status</p>
                <p className="font-bold text-sm text-green-400">{selectedEvent.status}</p>
              </div>
              <div className="p-3 bg-white/5 rounded-xl border border-white/10">
                <p className="text-[10px] text-white/40 uppercase tracking-wider mb-1">Source</p>
                <p className="font-bold text-sm font-mono text-white/80">{selectedEvent.triggerSource}</p>
              </div>
              <div className="p-3 bg-white/5 rounded-xl border border-white/10 col-span-2">
                <p className="text-[10px] text-white/40 uppercase tracking-wider mb-1">Timestamp</p>
                <p className="text-sm font-mono text-white/80">{new Date(selectedEvent.createdAt).toLocaleString()}</p>
              </div>
            </div>

            <div className="p-4 bg-white/5 rounded-xl border border-white/10">
              <p className="text-[10px] text-white/40 uppercase tracking-wider mb-3">Payload</p>
              <pre className="text-xs font-mono text-emerald-300 bg-black/50 p-4 rounded-lg overflow-x-auto">
                {JSON.stringify(selectedEvent.payload, null, 2)}
              </pre>
            </div>

            {/* Trace timeline */}
            {selectedEvent.correlationId && (
              <div>
                <p className="text-[10px] text-white/40 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <GitBranch size={12} /> Event Chain (Correlation Trace)
                </p>
                {traceLoading ? (
                  <div className="flex items-center gap-2 text-white/40 text-xs py-4">
                    <Loader2 size={14} className="animate-spin" /> Loading trace...
                  </div>
                ) : (
                  <div className="relative space-y-0">
                    {traceEvents.map((e, idx) => (
                      <div key={e.id} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div className={`w-2.5 h-2.5 rounded-full shrink-0 mt-1.5 ${e.id === selectedEvent.id ? 'bg-primary-glow' : 'bg-white/20'}`} />
                          {idx < traceEvents.length - 1 && <div className="w-px flex-1 bg-white/10 my-0.5" />}
                        </div>
                        <div className="pb-3 flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className={`text-xs font-bold font-mono truncate ${e.id === selectedEvent.id ? 'text-primary-glow' : 'text-white/70'}`}>{e.eventType}</p>
                            <span className="text-[10px] text-white/30 shrink-0">{formatRelativeTime(e.createdAt)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center opacity-30 gap-3">
            <Code size={48} />
            <p className="text-sm">Select an event to inspect</p>
            <p className="text-xs text-center max-w-[200px] leading-relaxed">View payload, replay events, and trace causation chains</p>
          </div>
        )}
      </div>
    </div>
  );
}
