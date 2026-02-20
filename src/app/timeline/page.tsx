'use client';

import * as React from 'react';
import { useFinance } from '@/context/FinanceContext';
import { AppShell } from '@/components/AppShell';
import { Transaction, TransactionType } from '@/types';
import { formatCurrency, getCategoryStyles, formatRelativeDate, cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Trash2, MoreHorizontal, Filter, ArrowUpDown } from 'lucide-react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { format, isSameDay, parseISO, startOfMonth } from 'date-fns';
import { TimelineNavigator } from '@/components/TimelineNavigator';

export default function TimelinePage() {
    const { transactions, deleteTransaction, customCategories, loading } = useFinance();
    const [confirmId, setConfirmId] = React.useState<string | null>(null);
    const [typeFilter, setTypeFilter] = React.useState<'all' | TransactionType>('all');
    const [activeGroupId, setActiveGroupId] = React.useState<string | null>(null);

    const scrollRefs = React.useRef<{ [key: string]: HTMLDivElement | null }>({});

    const filteredTransactions = React.useMemo(() => {
        return transactions
            .filter(t => typeFilter === 'all' || t.type === typeFilter)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [transactions, typeFilter]);

    const groupedTransactions = React.useMemo(() => {
        const groups: { [key: string]: Transaction[] } = {};
        filteredTransactions.forEach(tx => {
            const date = parseISO(tx.date);
            const key = format(date, 'yyyy-MM-dd');
            if (!groups[key]) groups[key] = [];
            groups[key].push(tx);
        });
        return groups;
    }, [filteredTransactions]);

    const monthGroups = React.useMemo(() => {
        const months: { id: string; label: string }[] = [];
        const seen = new Set<string>();

        filteredTransactions.forEach(tx => {
            const date = parseISO(tx.date);
            const id = format(date, 'yyyy-MM');
            if (!seen.has(id)) {
                seen.add(id);
                months.push({
                    id,
                    label: format(date, 'MMMM yyyy')
                });
            }
        });
        return months;
    }, [filteredTransactions]);

    const handleScrollTo = (id: string) => {
        const element = scrollRefs.current[id];
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
            setActiveGroupId(id);
        }
    };

    // Intersection observer to update active group during scroll
    React.useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        const id = entry.target.getAttribute('data-month-id');
                        if (id) setActiveGroupId(id);
                    }
                });
            },
            { threshold: 0.2, rootMargin: '-10% 0px -80% 0px' }
        );

        const currentRefs = scrollRefs.current;
        Object.values(currentRefs).forEach(ref => {
            if (ref) observer.observe(ref);
        });

        return () => observer.disconnect();
    }, [monthGroups]);

    if (loading && transactions.length === 0) {
        return (
            <AppShell>
                <div className="flex items-center justify-center min-h-[50vh]">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                </div>
            </AppShell>
        );
    }

    return (
        <AppShell>
            <div className="flex flex-col lg:flex-row gap-8">
                {/* Main Content */}
                <div className="flex-1 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight">Timeline</h1>
                            <p className="text-muted-foreground">The story of your spending, day by day.</p>
                        </div>

                        <div className="flex gap-2">
                            <Select value={typeFilter} onValueChange={(v: string) => setTypeFilter(v as 'all' | TransactionType)}>
                                <SelectTrigger className="w-[140px] h-10 border-none bg-muted/50 hover:bg-muted font-medium transition-colors">
                                    <Filter className="mr-2 h-4 w-4" />
                                    <SelectValue placeholder="All Types" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Types</SelectItem>
                                    <SelectItem value={TransactionType.INCOME}>Income Only</SelectItem>
                                    <SelectItem value={TransactionType.EXPENSE}>Expenses Only</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="relative">
                        {/* Timeline Line */}
                        <div className="absolute left-[21px] top-4 bottom-0 w-0.5 bg-border/40 ml-px" />

                        <div className="space-y-12">
                            {monthGroups.map((month) => {
                                const monthTransactions = filteredTransactions.filter(t => format(parseISO(t.date), 'yyyy-MM') === month.id);

                                return (
                                    <div
                                        key={month.id}
                                        ref={el => { scrollRefs.current[month.id] = el; }}
                                        data-month-id={month.id}
                                        className="space-y-6"
                                    >
                                        <div className="sticky top-16 md:top-0 z-10 py-2 -mx-2 px-2 bg-background/80 backdrop-blur-sm">
                                            <h2 className="text-sm font-bold uppercase tracking-widest pl-12 bg-clip-text text-transparent bg-linear-to-r from-foreground to-muted-foreground">
                                                {month.label}
                                            </h2>
                                        </div>

                                        <div className="space-y-8">
                                            {Object.entries(groupedTransactions)
                                                .filter(([dateKey]) => format(parseISO(dateKey), 'yyyy-MM') === month.id)
                                                .map(([dateKey, items]) => (
                                                    <div key={dateKey} className="relative pl-12 space-y-3">
                                                        {/* Date Marker */}
                                                        <div className="absolute left-[-11px] top-1.5 w-6 h-6 rounded-full border-4 border-background bg-muted flex items-center justify-center z-1">
                                                            <div className="w-2 h-2 rounded-full bg-primary/40" />
                                                        </div>

                                                        <div className="flex items-center gap-3">
                                                            <span className="text-xs font-bold text-foreground">
                                                                {formatRelativeDate(dateKey)}
                                                            </span>
                                                            <div className="flex-1 h-px bg-border/30" />
                                                        </div>

                                                        <div className="grid gap-3">
                                                            {items.map((tx) => {
                                                                const { Icon, color } = getCategoryStyles(tx.category, customCategories);
                                                                const isIncome = tx.type === TransactionType.INCOME;

                                                                return (
                                                                    <div
                                                                        key={tx.id}
                                                                        className="group flex items-center justify-between p-3 rounded-xl border bg-card hover:bg-muted/30 transition-all hover:shadow-sm"
                                                                    >
                                                                        <div className="flex items-center gap-4 min-w-0">
                                                                            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm" style={{ backgroundColor: color }}>
                                                                                <Icon size={18} />
                                                                            </div>
                                                                            <div className="flex flex-col min-w-0">
                                                                                <span className="font-semibold text-sm truncate group-hover:text-primary transition-colors">{tx.description}</span>
                                                                                <span className="text-[10px] text-muted-foreground truncate opacity-70 font-medium">{tx.category}</span>
                                                                            </div>
                                                                        </div>

                                                                        <div className="flex items-center gap-4">
                                                                            <div className={cn(
                                                                                "text-right font-bold privacy-sensitive text-sm",
                                                                                isIncome ? "text-emerald-500" : "text-foreground"
                                                                            )}>
                                                                                {isIncome ? '+' : '-'}{formatCurrency(tx.amount)}
                                                                            </div>

                                                                            <DropdownMenu>
                                                                                <DropdownMenuTrigger asChild>
                                                                                    <Button variant="ghost" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                                        <MoreHorizontal className="h-4 w-4" />
                                                                                    </Button>
                                                                                </DropdownMenuTrigger>
                                                                                <DropdownMenuContent align="end">
                                                                                    <DropdownMenuLabel>Transaction Options</DropdownMenuLabel>
                                                                                    <DropdownMenuItem onClick={() => navigator.clipboard.writeText(tx.id)}>
                                                                                        Copy Database ID
                                                                                    </DropdownMenuItem>
                                                                                    <DropdownMenuSeparator />
                                                                                    <DropdownMenuItem
                                                                                        className="text-rose-600 focus:text-rose-600 focus:bg-rose-50"
                                                                                        onClick={() => setConfirmId(tx.id)}
                                                                                    >
                                                                                        <Trash2 className="mr-2 h-4 w-4" />
                                                                                        Delete Entry
                                                                                    </DropdownMenuItem>
                                                                                </DropdownMenuContent>
                                                                            </DropdownMenu>
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {filteredTransactions.length === 0 && (
                        <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
                            <div className="w-20 h-20 rounded-full bg-muted/30 flex items-center justify-center text-muted-foreground">
                                <Filter size={32} />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold">No transactions found</h3>
                                <p className="text-muted-foreground">Try adjusting your filters or adding a new transaction.</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Sticky Navigator Widget */}
                <TimelineNavigator
                    groups={monthGroups}
                    activeId={activeGroupId}
                    onScrollTo={handleScrollTo}
                />

                <ConfirmDialog
                    open={!!confirmId}
                    onOpenChange={(open) => !open && setConfirmId(null)}
                    title="Delete Transaction"
                    description="Are you sure you want to delete this transaction from your history? This cannot be undone."
                    confirmText="Delete permanently"
                    variant="destructive"
                    onConfirm={() => {
                        if (confirmId) {
                            deleteTransaction(confirmId);
                            setConfirmId(null);
                        }
                    }}
                />
            </div>
        </AppShell>
    );
}
