import { useNavigate } from 'react-router-dom';
import { useFamilyAnalytics, useReports, useGenerateReport } from '@/hooks/useIntelligence';
import { formatCurrency, formatRelativeTime } from '@/lib/utils';
import { LoadingState } from '@/components/shared/LoadingState';
import { EmptyState } from '@/components/shared/EmptyState';
import { ChevronLeft, TrendingUp, AlertTriangle, Lightbulb, TrendingDown, Target, Zap, Clock, ShieldCheck, FileText, Download, Loader2, Plus } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6', '#ec4899'];

export default function ParentAnalyticsPage() {
  const navigate = useNavigate();
  const { data, isLoading, error } = useFamilyAnalytics();
  const { data: reports, isLoading: isLoadingReports } = useReports();
  const generateReport = useGenerateReport();

  if (isLoading) {
    return (
      <div className="min-h-screen pb-24 page-container">
        <LoadingState type="stat" count={1} />
        <LoadingState type="card" count={2} />
        <LoadingState type="list" count={3} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <EmptyState 
          icon={<AlertTriangle size={32} className="text-debit-glow" />} 
          title="Failed to load analytics" 
          description="We couldn't generate your reports. Please try again later." 
        />
      </div>
    );
  }

  const { categoryDistribution, childSpending, insights } = data;

  // Compute story-driven metrics
  const totalSpent = childSpending.reduce((acc: number, c: any) => acc + c.spent, 0);
  const totalBudget = childSpending.reduce((acc: number, c: any) => acc + c.budget, 0);
  const topCategory = categoryDistribution.length > 0 ? categoryDistribution.reduce((prev: any, current: any) => (prev.value > current.value) ? prev : current) : null;
  const bestSaver = childSpending.length > 0 ? childSpending.reduce((prev: any, current: any) => (prev.spent / prev.budget < current.spent / current.budget) ? prev : current) : null;
  const highestSpender = childSpending.length > 0 ? childSpending.reduce((prev: any, current: any) => (prev.spent > current.spent) ? prev : current) : null;
  
  // Predict EOM Balance (mock math: assume we are halfway through the month)
  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const currentDay = new Date().getDate();
  const predictedSpend = (totalSpent / currentDay) * daysInMonth;
  const predictedRemaining = Math.max(0, totalBudget - predictedSpend);

  return (
    <div className="min-h-screen pb-24 font-sans text-white">
      <div className="max-w-6xl mx-auto px-5 pt-4 animate-fade-in-up">
        
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-full flex items-center justify-center transition-colors shrink-0 glass hover:bg-white/10"
          >
            <ChevronLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Family Reports</h1>
            <p className="text-xs text-text-tertiary mt-0.5">Narrative-driven financial insights</p>
          </div>
        </div>

        {(!categoryDistribution.length && !childSpending.length) ? (
          <EmptyState 
            icon={<Target size={32} className="text-text-tertiary" />} 
            title="Not Enough Data" 
            description="As your family spends and saves, rich insights will appear here." 
          />
        ) : (
          <div className="space-y-6">
            
            {/* The Story Header */}
            <section className="glass rounded-[2rem] p-6 sm:p-8 animate-fade-in-up stagger-1 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-primary-glow/10 blur-[60px] rounded-full pointer-events-none" />
              <h2 className="text-xl font-bold mb-4">This Month's Story</h2>
              <p className="text-sm leading-relaxed text-text-secondary max-w-2xl mb-6">
                Your family has spent <strong className="text-white">{formatCurrency(totalSpent)}</strong> out of the <strong className="text-white">{formatCurrency(totalBudget)}</strong> total budget. 
                {topCategory && <span> The highest spending category is <strong className="text-white">{topCategory.name}</strong>, accounting for {formatCurrency(topCategory.value)}. </span>}
                {bestSaver && <span><strong className="text-credit-glow">{bestSaver.name}</strong> is currently your best saver, having used only {Math.round((bestSaver.spent / bestSaver.budget) * 100)}% of their budget!</span>}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-black/20 rounded-[1.5rem] p-4 border border-white/5">
                  <p className="text-[10px] uppercase tracking-widest text-text-tertiary mb-1">Predicted EOM</p>
                  <p className="text-xl font-bold font-mono text-credit-glow">{formatCurrency(predictedRemaining)}</p>
                  <p className="text-[9px] text-text-secondary mt-1">Remaining Balance</p>
                </div>
                <div className="bg-black/20 rounded-[1.5rem] p-4 border border-white/5">
                  <p className="text-[10px] uppercase tracking-widest text-text-tertiary mb-1">Biggest Expense</p>
                  <p className="text-xl font-bold font-mono text-white">{topCategory ? topCategory.name : '-'}</p>
                  <p className="text-[9px] text-text-secondary mt-1">{topCategory ? formatCurrency(topCategory.value) : '-'}</p>
                </div>
                <div className="bg-black/20 rounded-[1.5rem] p-4 border border-white/5">
                  <p className="text-[10px] uppercase tracking-widest text-text-tertiary mb-1">Best Saver</p>
                  <p className="text-xl font-bold font-mono text-primary-glow">{bestSaver ? bestSaver.name : '-'}</p>
                  <p className="text-[9px] text-text-secondary mt-1">Excellent pacing</p>
                </div>
                <div className="bg-black/20 rounded-[1.5rem] p-4 border border-white/5">
                  <p className="text-[10px] uppercase tracking-widest text-text-tertiary mb-1">Top Spender</p>
                  <p className="text-xl font-bold font-mono text-debit-glow">{highestSpender ? highestSpender.name : '-'}</p>
                  <p className="text-[9px] text-text-secondary mt-1">Keep an eye on this</p>
                </div>
              </div>
            </section>

            {/* Smart Insights generated by backend */}
            {insights && insights.length > 0 && (
              <section className="animate-fade-in-up stagger-2">
                <h3 className="text-xs font-bold uppercase tracking-widest text-text-tertiary mb-4">Intelligence Engine</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {insights.map((insight: any, idx: number) => {
                    const Icon = insight.type === 'WARNING' ? AlertTriangle : insight.type === 'TREND' ? TrendingUp : Lightbulb;
                    const color = insight.type === 'WARNING' ? 'var(--debit-glow)' : 'var(--credit-glow)';
                    return (
                      <div key={idx} className="glass rounded-[1.5rem] p-5 flex items-start gap-4 transition-all hover:bg-white/5 cursor-default">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: `${color}15`, color }}>
                          <Icon size={18} />
                        </div>
                        <div>
                          <p className="text-sm font-bold mb-1 tracking-wide">{insight.type === 'WARNING' ? 'Action Required' : 'Trend Detected'}</p>
                          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{insight.content}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Report Engine */}
            <section className="animate-fade-in-up stagger-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs font-bold uppercase tracking-widest text-text-tertiary">Report History</h3>
                <button 
                  onClick={() => generateReport.mutate({ type: 'MONTHLY', format: 'PDF' })}
                  disabled={generateReport.isPending}
                  className="flex items-center gap-2 px-3 py-1.5 bg-primary-glow/10 text-primary-glow rounded-lg text-[10px] font-bold uppercase tracking-widest hover:bg-primary-glow/20 transition-colors disabled:opacity-50"
                >
                  {generateReport.isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                  Generate Report
                </button>
              </div>
              
              <div className="glass rounded-[1.5rem] overflow-hidden">
                {isLoadingReports ? (
                  <div className="p-8 text-center text-white/50 text-xs">Loading reports...</div>
                ) : !reports?.length ? (
                  <div className="p-8 text-center text-white/50 text-xs">No reports generated yet.</div>
                ) : (
                  <div className="divide-y divide-white/5">
                    {reports.map((report: any) => (
                      <div key={report.id} className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${report.status === 'GENERATED' ? 'border-primary-glow/20 bg-primary-glow/10 text-primary-glow' : 'border-white/10 bg-white/5 text-white/50'}`}>
                            {report.status === 'PENDING' ? <Loader2 size={18} className="animate-spin" /> : <FileText size={18} />}
                          </div>
                          <div>
                            <p className="text-sm font-bold">{report.type} Summary ({report.format})</p>
                            <p className="text-xs text-text-tertiary mt-0.5">
                              {report.status === 'GENERATED' ? `Generated ${formatRelativeTime(report.generatedAt)}` : 'Generating in background...'}
                            </p>
                          </div>
                        </div>
                        {report.status === 'GENERATED' && (
                          <button className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 text-text-secondary hover:text-white transition-colors">
                            <Download size={16} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in-up stagger-4">
              
              {/* Category Analysis */}
              <div className="glass rounded-[2rem] p-6">
                <h3 className="text-lg font-bold mb-2">Where is the money going?</h3>
                <p className="text-xs text-text-secondary mb-6 leading-relaxed">
                  Most of your family's budget this month went towards {topCategory?.name || 'various expenses'}, followed by other categories. Breaking this down helps identify areas where you can save.
                </p>
                
                <div className="h-48 mb-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryDistribution}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={4}
                        dataKey="value"
                        stroke="none"
                      >
                        {categoryDistribution.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: any) => formatCurrency(Number(value))}
                        contentStyle={{ background: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '1rem', padding: '8px 12px' }}
                        itemStyle={{ color: 'white', fontWeight: 'bold', fontSize: '12px' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                
                <div className="flex flex-col gap-2">
                  {categoryDistribution.map((cat: any, idx: number) => (
                    <div key={cat.name} className="flex items-center justify-between bg-black/20 p-3 rounded-xl border border-white/5">
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full shadow-sm" style={{ background: COLORS[idx % COLORS.length] }} />
                        <span className="text-sm font-semibold">{cat.name}</span>
                      </div>
                      <span className="font-mono text-sm font-bold">{formatCurrency(cat.value)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pacing & Comparison */}
              <div className="glass rounded-[2rem] p-6">
                <h3 className="text-lg font-bold mb-2">Spending Pacing</h3>
                <p className="text-xs text-text-secondary mb-6 leading-relaxed">
                  Compare how each child is progressing against their monthly allowance. If someone is pacing too fast, consider discussing their goals.
                </p>
                
                <div className="h-48 mb-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={childSpending} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorSpent" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--primary-glow)" stopOpacity={0.5}/>
                          <stop offset="95%" stopColor="var(--primary-glow)" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="name" stroke="rgba(255,255,255,0.2)" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke="rgba(255,255,255,0.2)" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(value) => `₹${value}`} />
                      <Tooltip 
                        formatter={(value: any) => formatCurrency(Number(value))}
                        contentStyle={{ background: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '1rem', padding: '8px 12px' }}
                        itemStyle={{ color: 'white', fontWeight: 'bold', fontSize: '12px' }}
                      />
                      <Area type="monotone" dataKey="spent" stroke="var(--primary-glow)" strokeWidth={3} fillOpacity={1} fill="url(#colorSpent)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                
                <div className="flex flex-col gap-3">
                  {childSpending.map((child: any) => {
                    const pct = Math.min(100, Math.max(0, (child.spent / child.budget) * 100));
                    const isOver = pct >= 100;
                    return (
                      <div key={child.childId} className="bg-black/20 p-4 rounded-[1.25rem] border border-white/5">
                        <div className="flex items-center justify-between text-sm mb-2">
                          <span className="font-bold">{child.name}</span>
                          <span className="font-mono font-bold" style={{ color: isOver ? 'var(--debit-glow)' : 'var(--text-primary)' }}>
                            {formatCurrency(child.spent)} <span className="text-text-tertiary font-normal">/ {formatCurrency(child.budget)}</span>
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-black/40 rounded-full overflow-hidden">
                          <div className="h-full transition-all duration-1000 rounded-full" style={{ width: `${pct}%`, background: isOver ? 'var(--debit-glow)' : 'var(--primary-glow)' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          </div>
        )}
      </div>
    </div>
  );
}
