'use client';

import React, { useMemo, useState } from 'react';
import { TransactionType, Category, SavingsGoal } from '@/types';
import { useFinance } from '@/context/FinanceContext';
import { useAuth } from '@/context/AuthContext';
import { AppShell } from '@/components/AppShell';
import { MagicInputModal } from '@/components/MagicInputModal';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Users,
  Sparkles,
  Landmark,
  TrendingUp,
  ArrowDownRight,
  ArrowUpRight,
  Target,
  Plus,
  Edit2,
  Loader2,
  Search
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { formatCurrency, formatDate, getCategoryStyles } from '@/lib/utils';
import { format, addDays, parseISO } from 'date-fns';
import { AreaChart, Area, XAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { api } from '@/services/api';
import { toast } from 'sonner';
import Link from 'next/link';
import { BudgetForm } from '@/components/BudgetForm';
import { GoalForm } from '@/components/GoalForm';

export default function DashboardPage() {
  const {
    transactions,
    loading,
    budgets,
    addTransaction,
    recurringRules,
    goals,
    updateGoal,
    customCategories
  } = useFinance();
  const { user } = useAuth();

  const [isMagicModalOpen, setIsMagicModalOpen] = useState(false);
  const [aiResult, setAiResult] = useState<{ summary: string, savingsTip: string } | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Budget State
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [selectedBudget, setSelectedBudget] = useState<{ categoryId: string, limit: number } | undefined>(undefined);

  // Goal State
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<SavingsGoal | undefined>(undefined);
  const [searchTerm, setSearchTerm] = useState('');

  // Calculations
  const stats = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const monthlyTrans = transactions.filter(t => {
      // Robust Parsing: properly parse ISO string ("YYYY-MM-DD") to local date
      // to avoid UTC timezone shifts causing off-by-one day/month errors.
      const d = parseISO(t.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });

    const income = monthlyTrans
      .filter(t => t.type === TransactionType.INCOME)
      .reduce((acc, curr) => acc + curr.amount, 0);

    const expense = monthlyTrans
      .filter(t => t.type === TransactionType.EXPENSE)
      .reduce((acc, curr) => acc + curr.amount, 0);

    const totalBalance = transactions.reduce((acc, curr) => {
      if (curr.type === TransactionType.INCOME) return acc + curr.amount;
      if (curr.type === TransactionType.EXPENSE) return acc - curr.amount;
      if (curr.type === TransactionType.ASSET_ADJUSTMENT) return acc + curr.amount;
      return acc;
    }, 0);

    return { income, expense, totalBalance, monthlyTrans };
  }, [transactions]);

  const budgetProgress = useMemo(() => {
    return budgets.map(b => {
      const spent = stats.monthlyTrans
        .filter(t => t.category === b.categoryId && t.type === TransactionType.EXPENSE)
        .reduce((acc, t) => acc + t.amount, 0);
      return { ...b, spent, percent: Math.min((spent / b.limit) * 100, 100) };
    }).sort((a, b) => b.percent - a.percent);
  }, [budgets, stats.monthlyTrans]);

  const runwayData = useMemo(() => {
    const data = [];
    let currentBalance = stats.totalBalance;
    const today = new Date();

    const dailyRecurringImpact = recurringRules.reduce((acc, rule) => {
      if (!rule.active) return acc;
      let amount = rule.amount;
      if (rule.type.toUpperCase() === 'EXPENSE') amount = -amount;

      if (rule.frequency === 'daily') return acc + amount;
      if (rule.frequency === 'weekly') return acc + (amount / 7);
      if (rule.frequency === 'monthly') return acc + (amount / 30);
      if (rule.frequency === 'yearly') return acc + (amount / 365);
      return acc;
    }, 0);

    for (let i = 0; i < 30; i++) {
      const date = addDays(today, i);
      currentBalance += dailyRecurringImpact;
      data.push({
        date: format(date, 'MMM dd'),
        balance: Math.round(currentBalance)
      });
    }
    return data;
  }, [stats.totalBalance, recurringRules]);

  const recentTransactions = [...transactions]
    .filter(t =>
      !searchTerm ||
      t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.notes && t.notes.toLowerCase().includes(searchTerm.toLowerCase()))
    )
    .sort((a, b) => parseISO(b.date).getTime() - parseISO(a.date).getTime())
    .slice(0, searchTerm ? 20 : 5);

  const availableCategories = useMemo(() => {
    const all = [...Object.values(Category), ...customCategories.map(c => c.name)];
    return Array.from(new Set(all)).sort();
  }, [customCategories]);

  // Budget Alerts
  React.useEffect(() => {
    budgetProgress.forEach(b => {
      if (b.spent > b.limit) {
        toast.warning(`Budget Exceeded: You've spent more than ₹${b.limit} in ${b.categoryId}!`, {
          id: `budget-alert-${b.categoryId}`, // Prevent duplicate toasts
        });
      }
    });
  }, [budgetProgress]);

  // Handlers
  const handleGenerateAI = async () => {
    setIsAiLoading(true);
    try {
      const result = await api.ai.analyze(transactions);
      setAiResult(result);
    } catch {
      toast.error("AI Analysis failed");
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleQuickAddGoal = async (goal: SavingsGoal, amount: number) => {
    await updateGoal(goal.id, { currentAmount: goal.currentAmount + amount });
  };

  if (loading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center h-full min-h-[50vh]">
          <Loader2 className="animate-spin text-primary" size={48} />
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <div className="space-y-8 animate-in fade-in duration-500 pb-10">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Namaste, {user?.name?.split(' ')[0] || 'Friend'}!</h1>
            <p className="text-muted-foreground">Your financial wealth center.</p>
          </div>
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
              <Input
                placeholder="Find a transaction..."
                className="pl-9 bg-muted/20 border-muted-foreground/10 focus:bg-background transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Link href="/debts">
              <Button variant="secondary" className="shadow-sm w-full md:w-auto">
                <Users size={18} className="mr-2 text-muted-foreground" />
                Debts
              </Button>
            </Link>
            <Button
              onClick={() => setIsMagicModalOpen(true)}
              className="shadow-lg shadow-primary/30 bg-linear-to-r from-primary to-indigo-600 border-none hover:scale-105 transition-transform w-full md:w-auto"
            >
              <Sparkles size={18} className="mr-2 text-primary-foreground/80" />
              Magic Add
            </Button>
          </div>
        </div>

        {/* Bento Grid Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-linear-to-br from-primary to-blue-700 border-none text-white relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <Landmark size={64} className="text-white" />
            </div>
            <CardHeader className="pb-2">
              <p className="text-primary-foreground/80 text-sm font-medium">Total Net Worth</p>
            </CardHeader>
            <CardContent>
              <h3 className="text-3xl font-bold tracking-tight privacy-sensitive">
                {formatCurrency(stats.totalBalance)}
              </h3>
              <div className="mt-4 flex items-center text-sm text-primary-foreground/80">
                <TrendingUp size={16} className="mr-1" />
                <span>Liquid Assets</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-sm font-medium text-muted-foreground">Income</span>
              <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 rounded-lg">
                <ArrowDownRight size={16} />
              </div>
            </CardHeader>
            <CardContent>
              <h3 className="text-2xl font-bold privacy-sensitive">{formatCurrency(stats.income)}</h3>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <span className="text-sm font-medium text-muted-foreground">Expense</span>
              <div className="p-2 bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400 rounded-lg">
                <ArrowUpRight size={16} />
              </div>
            </CardHeader>
            <CardContent>
              <h3 className="text-2xl font-bold privacy-sensitive">{formatCurrency(stats.expense)}</h3>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Budgets */}
          <Card className="lg:col-span-1 flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <Target size={18} className="text-primary" />
                Monthly Budgets
              </CardTitle>
              <Button variant="ghost" size="icon" onClick={() => setIsBudgetModalOpen(true)}>
                <Plus size={18} />
              </Button>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto max-h-[300px] space-y-5 custom-scrollbar">
              {budgetProgress.length === 0 && (
                <div className="text-center py-8 text-muted-foreground italic text-sm">No budgets set.</div>
              )}
              {budgetProgress.map((b) => {
                const { color } = getCategoryStyles(b.categoryId, customCategories);
                return (
                  <div key={b.categoryId} className="cursor-pointer hover:bg-muted/50 p-2 rounded-lg transition-colors -mx-2" onClick={() => { setSelectedBudget({ categoryId: b.categoryId, limit: b.limit }); setIsBudgetModalOpen(true); }}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium">{b.categoryId}</span>
                      <span className="text-muted-foreground text-xs font-mono">
                        <span className="privacy-sensitive">{formatCurrency(b.spent)}</span> / <span className="privacy-sensitive">{formatCurrency(b.limit)}</span>
                      </span>
                    </div>
                    <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(b.percent, 100)}%`, backgroundColor: b.percent > 100 ? '#ef4444' : color }}
                      />
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>

          {/* Savings Goals */}
          <Card className="lg:col-span-2 flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <Target size={18} className="text-emerald-500" />
                Savings Goals
              </CardTitle>
              <Button variant="ghost" size="icon" onClick={() => { setSelectedGoal(undefined); setIsGoalModalOpen(true); }}>
                <Plus size={18} />
              </Button>
            </CardHeader>
            <CardContent className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar snap-x">
              {goals.length === 0 && (
                <div className="w-full text-center py-8 text-muted-foreground italic text-sm">Visualize your dreams here.</div>
              )}
              {goals.map(goal => {
                const percent = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
                return (
                  <div key={goal.id} className="min-w-[280px] snap-center bg-muted/30 p-4 rounded-xl border relative group">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: goal.color }}>
                          {Math.round(percent)}%
                        </div>
                        <div>
                          <h4 className="font-bold text-sm">{goal.name}</h4>
                          {goal.deadline && <span className="text-[10px] text-muted-foreground">By {formatDate(goal.deadline)}</span>}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => { setSelectedGoal(goal); setIsGoalModalOpen(true); }}
                        className="opacity-0 group-hover:opacity-100 h-8 w-8 hover:bg-muted text-muted-foreground transition-all"
                      >
                        <Edit2 size={12} />
                      </Button>
                    </div>
                    <div className="mb-3">
                      <div className="flex justify-between text-xs mb-1 font-medium text-muted-foreground">
                        <span className="privacy-sensitive">{formatCurrency(goal.currentAmount)}</span>
                        <span className="privacy-sensitive">{formatCurrency(goal.targetAmount)}</span>
                      </div>
                      <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{ width: `${percent}%`, backgroundColor: goal.color }}
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="flex-1 h-7 text-xs" onClick={() => handleQuickAddGoal(goal, 1000)}>+ 1k</Button>
                      <Button variant="outline" size="sm" className="flex-1 h-7 text-xs" onClick={() => handleQuickAddGoal(goal, 5000)}>+ 5k</Button>
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>

          {/* Runway */}
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base">Cash Flow Runway (30 Days)</CardTitle>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                <span>Projected</span>
              </div>
            </CardHeader>
            <CardContent className="h-[250px] w-full privacy-sensitive p-0 pb-4">
              {transactions.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground bg-muted/20 rounded-xl border border-dashed m-4">
                  <TrendingUp size={32} className="mb-2 opacity-50" />
                  <p className="text-sm">No transaction data to project runway.</p>
                </div>
              ) : (
                <div className="w-full px-2">
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={runwayData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorRunway" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.1} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" className="dark:opacity-5" />
                      <XAxis
                        dataKey="date"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 10, fill: '#94a3b8' }}
                        interval={4}
                      />
                      <Tooltip
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontFamily: 'Inter', backgroundColor: '#1e293b', color: '#fff' }}
                        formatter={(value: number | undefined) => [formatCurrency(value || 0), 'Balance']}
                        itemStyle={{ color: '#fff' }}
                        labelStyle={{ color: '#cbd5e1' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="balance"
                        stroke="#10b981"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorRunway)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* AI Advisor */}
          <Card className="lg:col-span-1 bg-slate-900 border-none text-white shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5">
              <Sparkles size={120} />
            </div>
            <CardHeader>
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="text-white" size={20} />
                <h3 className="text-lg font-bold text-white">AI Advisor</h3>
              </div>
              <p className="text-slate-300 text-sm">Insights based on spending.</p>
            </CardHeader>
            <CardContent>
              <div className="bg-white/5 rounded-xl p-4 border border-white/10 min-h-[120px] flex flex-col justify-center">
                {isAiLoading ? (
                  <div className="flex items-center justify-center gap-2 text-white">
                    <Loader2 className="animate-spin" />
                    <span>Thinking...</span>
                  </div>
                ) : aiResult ? (
                  <div className="space-y-4 animate-in fade-in">
                    <div>
                      <p className="text-xs font-bold text-white/70 uppercase mb-1">Observation</p>
                      <p className="text-sm text-white leading-snug">{aiResult.summary}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-emerald-400 uppercase mb-1">Tip</p>
                      <p className="text-sm text-white leading-snug">{aiResult.savingsTip}</p>
                    </div>
                  </div>
                ) : (
                  <Button variant="secondary" className="w-full bg-white/10 hover:bg-white/20 text-white border-none" onClick={handleGenerateAI}>
                    Generate Report
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Transactions */}
        <Card>
          <CardHeader className="bg-muted/30 border-b flex flex-row items-center justify-between py-3">
            <CardTitle className="text-base">Recent Activity</CardTitle>
            <Link href="/transactions">
              <Button variant="ghost" size="sm" className="text-xs h-7">View All</Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {recentTransactions.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">No recent transactions.</div>
            ) : (
              <div className="divide-y">
                {recentTransactions.map(t => {
                  const { Icon, color } = getCategoryStyles(t.category, customCategories);
                  return (
                    <div key={t.id} className="p-4 flex items-center justify-between hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white shadow-sm" style={{ backgroundColor: color }}>
                          <Icon size={18} />
                        </div>
                        <div>
                          <p className="font-semibold text-sm">{t.description}</p>
                          <p className="text-xs text-muted-foreground">{formatDate(t.date)}</p>
                        </div>
                      </div>
                      <span className={`font-bold privacy-sensitive ${t.type === TransactionType.INCOME ? 'text-emerald-600' : 'text-foreground'}`}>
                        {t.type === TransactionType.INCOME ? '+' : '-'}{formatCurrency(t.amount)}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Modals */}
        <MagicInputModal
          open={isMagicModalOpen}
          onOpenChange={setIsMagicModalOpen}
          onSuccess={async (txs) => {
            for (const tx of txs) {
              await addTransaction(tx);
            }
          }}
        />

        <BudgetForm
          open={isBudgetModalOpen}
          onOpenChange={setIsBudgetModalOpen}
          initialData={selectedBudget}
          availableCategories={availableCategories}
        />

        <GoalForm
          open={isGoalModalOpen}
          onOpenChange={setIsGoalModalOpen}
          initialData={selectedGoal}
        />

      </div>
    </AppShell>
  );
}
