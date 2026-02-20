'use client';

import { useMemo, useState } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { AppShell } from '@/components/AppShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ResponsiveContainer, PieChart, Pie, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { TransactionType } from '@/types';
import { formatCurrency, getCategoryStyles, formatCurrencyShort } from '@/lib/utils';
import { subMonths, format } from 'date-fns';
import { PieChart as PieChartIcon, BarChart3 as BarChartIcon, Calendar } from 'lucide-react';
import { Input } from '@/components/ui/input';
const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6366f1'];

export default function AnalyticsPage() {
    const { transactions, customCategories } = useFinance();
    const [timeRange, setTimeRange] = useState('30_days');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    // Filter transactions based on time range
    const filteredTransactions = useMemo(() => {
        const now = new Date();
        return transactions.filter(t => {
            const tDate = new Date(t.date);
            if (timeRange === '30_days') {
                return tDate >= subMonths(now, 1);
            }
            if (timeRange === '90_days') {
                return tDate >= subMonths(now, 3);
            }
            if (timeRange === 'year') {
                return tDate.getFullYear() === now.getFullYear();
            }
            if (timeRange === 'custom' && startDate && endDate) {
                return tDate >= new Date(startDate) && tDate <= new Date(endDate);
            }
            return true; // 'all'
        });
    }, [transactions, timeRange]);

    // Expenses by Category (Pie Chart)
    const categoryData = useMemo(() => {
        const data: Record<string, number> = {};
        filteredTransactions
            .filter(t => t.type === TransactionType.EXPENSE)
            .forEach(t => {
                data[t.category] = (data[t.category] || 0) + t.amount;
            });

        return Object.entries(data)
            .map(([name, value], index) => {
                const { color } = getCategoryStyles(name, customCategories);
                return {
                    name,
                    value,
                    fill: color || COLORS[index % COLORS.length]
                };
            })
            .sort((a, b) => b.value - a.value);
    }, [filteredTransactions, customCategories]);

    // Monthly Income vs Expense (Bar Chart)
    const monthlyData = useMemo(() => {
        const data: Record<string, { name: string, income: number, expense: number }> = {};

        // Last 6 months
        for (let i = 5; i >= 0; i--) {
            const d = subMonths(new Date(), i);
            const key = format(d, 'yyyy-MM');
            data[key] = { name: format(d, 'MMM'), income: 0, expense: 0 };
        }

        transactions.forEach(t => {
            const key = format(new Date(t.date), 'yyyy-MM');
            if (data[key]) {
                if (t.type === TransactionType.INCOME) data[key].income += t.amount;
                else if (t.type === TransactionType.EXPENSE) data[key].expense += t.amount;
            }
        });
        return Object.values(data);
    }, [transactions]);

    return (
        <AppShell>
            <div className="space-y-6 animate-in fade-in duration-500">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Analytics & Reports</h1>
                        <p className="text-muted-foreground">Visualize your cash flow trends.</p>
                    </div>

                    {/* Range Selector */}
                    <div className="flex flex-col md:flex-row gap-2">
                        {timeRange === 'custom' && (
                            <div className="flex items-center gap-2 animate-in slide-in-from-right-2 duration-300">
                                <Input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className="h-9 w-[130px] text-xs"
                                />
                                <span className="text-muted-foreground text-xs">to</span>
                                <Input
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className="h-9 w-[130px] text-xs"
                                />
                            </div>
                        )}
                        <div className="w-[180px]">
                            <Select value={timeRange} onValueChange={setTimeRange}>
                                <SelectTrigger className="h-9">
                                    <div className="flex items-center gap-2">
                                        <Calendar size={14} className="text-muted-foreground" />
                                        <SelectValue placeholder="Time Range" />
                                    </div>
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="30_days">Last 30 Days</SelectItem>
                                    <SelectItem value="90_days">Last 3 Months</SelectItem>
                                    <SelectItem value="year">This Year</SelectItem>
                                    <SelectItem value="custom">Custom Range</SelectItem>
                                    <SelectItem value="all">All Time</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Spending by Category */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Spending by Category</CardTitle>
                            <CardDescription>Where your money goes</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-2 pb-4">
                            {categoryData.length > 0 ? (
                                <div className="w-full">
                                    <ResponsiveContainer width="100%" height={300}>
                                        <PieChart>
                                            <Pie
                                                data={categoryData}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={60}
                                                outerRadius={80}
                                                paddingAngle={5}
                                                dataKey="value"
                                            />
                                            <Tooltip formatter={(value: number | undefined) => formatCurrency(value || 0)} />
                                            <Legend />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center h-[300px] text-muted-foreground bg-muted/5 rounded-xl border border-dashed border-muted">
                                    <PieChartIcon className="mb-2 opacity-20" size={48} />
                                    <p className="text-sm font-medium">No expenses recorded for this period</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Income vs Expense */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Income vs Expense</CardTitle>
                            <CardDescription>Monthly comparison (6 Months)</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-2 pb-4">
                            {monthlyData.some(d => d.income > 0 || d.expense > 0) ? (
                                <div className="w-full">
                                    <ResponsiveContainer width="100%" height={300}>
                                        <BarChart data={monthlyData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                                            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} tickFormatter={(val) => formatCurrencyShort(val)} />
                                            <Tooltip formatter={(value: number | undefined) => formatCurrency(value || 0)} cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                            <Legend />
                                            <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} />
                                            <Bar dataKey="expense" name="Expense" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={40} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center h-[300px] text-muted-foreground bg-muted/5 rounded-xl border border-dashed border-muted">
                                    <BarChartIcon className="mb-2 opacity-20" size={48} />
                                    <p className="text-sm font-medium">No financial activity in last 6 months</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Breakdown Table */}
                <Card>
                    <CardHeader>
                        <CardTitle>Category Breakdown</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {categoryData.map((cat) => {
                                const { Icon, color } = getCategoryStyles(cat.name, customCategories);
                                const totalExpense = Math.abs(transactions.filter(t => t.type === TransactionType.EXPENSE).reduce((acc, t) => acc + t.amount, 0));
                                const percent = ((cat.value / totalExpense) * 100).toFixed(1);

                                return (
                                    <div key={cat.name} className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white" style={{ backgroundColor: color }}>
                                                <Icon size={16} />
                                            </div>
                                            <div>
                                                <p className="font-medium text-sm">{cat.name}</p>
                                                <div className="w-24 h-1.5 bg-secondary rounded-full mt-1 overflow-hidden">
                                                    <div className="h-full bg-primary" style={{ width: `${percent}%`, backgroundColor: color }} />
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-bold text-sm privacy-sensitive">{formatCurrency(cat.value)}</p>
                                            <p className="text-xs text-muted-foreground">{percent}%</p>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AppShell>
    );
}
