'use client';

import { useState, useMemo } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { AppShell } from '@/components/AppShell';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent } from '@/components/ui/card';
import { TransactionType, Transaction } from '@/types';
import { formatCurrency, getCategoryStyles } from '@/lib/utils';
import { format } from 'date-fns';

interface ProjectedTransaction extends Omit<Transaction, 'id' | 'type'> {
    id: string;
    type: string;
    isProjected: true;
}

type CalendarTransaction = Transaction | ProjectedTransaction;

export default function CalendarPage() {
    const { transactions, recurringRules, customCategories } = useFinance();
    const [date, setDate] = useState<Date | undefined>(new Date());

    const dailyData = useMemo(() => {
        const data: Record<string, { income: number, expense: number, txs: CalendarTransaction[] }> = {};

        // 1. Process actual transactions
        transactions.forEach(t => {
            const dateKey = t.date;
            if (!data[dateKey]) data[dateKey] = { income: 0, expense: 0, txs: [] };
            if (t.type === TransactionType.INCOME) data[dateKey].income += t.amount;
            else if (t.type === TransactionType.EXPENSE) data[dateKey].expense += t.amount;
            data[dateKey].txs.push(t);
        });

        // 2. Process recurring rules (Projected)
        recurringRules.forEach(rule => {
            const dateKey = rule.nextDueDate;
            if (!data[dateKey]) data[dateKey] = { income: 0, expense: 0, txs: [] };

            // Add as "Projected" transaction
            const projectedTx: ProjectedTransaction = {
                id: `recurring-${rule.id}`,
                amount: rule.amount,
                type: rule.type,
                category: rule.category,
                description: rule.description,
                date: rule.nextDueDate,
                isProjected: true
            };

            if (projectedTx.type.toUpperCase() === 'INCOME') data[dateKey].income += projectedTx.amount;
            else if (projectedTx.type.toUpperCase() === 'EXPENSE') data[dateKey].expense += projectedTx.amount;
            data[dateKey].txs.push(projectedTx);
        });

        return data;
    }, [transactions, recurringRules]);

    return (
        <AppShell>
            <div className="space-y-6 animate-in fade-in duration-500 h-full flex flex-col">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Financial Planner</h1>
                    <p className="text-muted-foreground">View your spending across the month.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 h-full">
                    <Card className="h-fit">
                        <CardContent className="p-4 flex justify-center">
                            <Calendar
                                mode="single"
                                selected={date}
                                onSelect={setDate}
                                className="rounded-md border shadow-sm w-full max-w-full"
                                components={{
                                    // @ts-expect-error - DayContent props are complex to type correctly here
                                    DayContent: ({ date: dayDate }) => {
                                        const dateKey = format(dayDate, 'yyyy-MM-dd');
                                        const dayData = dailyData[dateKey];

                                        return (
                                            <div className="w-full h-full flex flex-col items-center justify-start pt-1 relative min-h-[40px]">
                                                <span className="text-sm font-medium">{dayDate.getDate()}</span>
                                                {dayData && (
                                                    <div className="flex gap-0.5 mt-1">
                                                        {dayData.expense > 0 && <div className="w-1.5 h-1.5 rounded-full bg-rose-500" />}
                                                        {dayData.income > 0 && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                                                    </div>
                                                )}
                                            </div>
                                        )
                                    }
                                }}
                            />
                        </CardContent>
                    </Card>

                    <div className="space-y-4">
                        <h3 className="font-bold text-lg">
                            {date ? format(date, 'MMMM do, yyyy') : 'Select a date'}
                        </h3>

                        {date && dailyData[format(date, 'yyyy-MM-dd')] ? (
                            <div className="space-y-3">
                                {dailyData[format(date, 'yyyy-MM-dd')].txs.map((t: CalendarTransaction) => {
                                    const { Icon, color } = getCategoryStyles(t.category as string, customCategories);
                                    const isIncome = t.type.toUpperCase() === 'INCOME';
                                    return (
                                        <div key={t.id} className="p-3 border rounded-xl flex items-center justify-between bg-card">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white" style={{ backgroundColor: color }}>
                                                    <Icon size={16} />
                                                </div>
                                                <div>
                                                    <p className="font-medium text-sm flex items-center gap-2">
                                                        {t.description}
                                                        {'isProjected' in t && t.isProjected && <span className="text-[10px] px-1 bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-400 rounded">Projected</span>}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">{t.category as string}</p>
                                                </div>
                                            </div>
                                            <span className={`font-bold text-sm ${isIncome ? 'text-emerald-600' : 'text-foreground'}`}>
                                                {isIncome ? '+' : '-'}{formatCurrency(t.amount)}
                                            </span>
                                        </div>
                                    )
                                })}
                            </div>
                        ) : (
                            <div className="text-muted-foreground italic">No transactions on this date.</div>
                        )}
                    </div>
                </div>
            </div>
        </AppShell>
    );
}
