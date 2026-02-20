'use client';

import { Transaction, TransactionType } from '@/types';
import { useTransaction } from '@/context/TransactionContext';
import { AppShell } from '@/components/AppShell';
import { DataTable } from '@/components/ui/data-table';
import { ColumnDef } from '@tanstack/react-table';
import { formatCurrency, formatDate, getCategoryStyles } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { useFinance } from '@/context/FinanceContext';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';

export default function TransactionsPage() {
    const {
        transactions,
        pagination,
        page,
        setPage,
        loading    } = useTransaction();
    const { customCategories } = useFinance();

    const columns: ColumnDef<Transaction>[] = [
        {
            accessorKey: "date",
            header: "Date",
            cell: ({ row }) => formatDate(row.original.date),
        },
        {
            accessorKey: "description",
            header: "Description",
        },
        {
            accessorKey: "category",
            header: "Category",
            cell: ({ row }) => {
                const { color } = getCategoryStyles(row.original.category, customCategories);
                return (
                    <Badge variant="outline" style={{ borderColor: color, color }}>
                        {row.original.category}
                    </Badge>
                );
            },
        },
        {
            accessorKey: "type",
            header: "Type",
            cell: ({ row }) => {
                const isIncome = row.original.type === TransactionType.INCOME;
                return (
                    <div className="flex items-center gap-1">
                        {isIncome ? <ArrowDownLeft size={14} className="text-emerald-500" /> : <ArrowUpRight size={14} className="text-rose-500" />}
                        <span className={isIncome ? "text-emerald-600 font-medium" : "text-rose-600 font-medium"}>
                            {row.original.type}
                        </span>
                    </div>
                );
            }
        },
        {
            accessorKey: "amount",
            header: "Amount",
            cell: ({ row }) => (
                <span className="font-bold privacy-sensitive">
                    {formatCurrency(row.original.amount)}
                </span>
            ),
        }
    ];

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
            <div className="space-y-6 animate-in fade-in duration-500">
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Transactions</h1>
                        <p className="text-muted-foreground">Manage and track your financial history.</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <Card className="bg-muted/30">
                        <CardHeader className="py-3">
                            <p className="text-xs font-medium text-muted-foreground uppercase">Showing</p>
                        </CardHeader>
                        <CardContent className="py-2">
                            <p className="text-2xl font-bold">{transactions.length} of {pagination.total}</p>
                        </CardContent>
                    </Card>
                </div>

                <div className="rounded-xl border bg-card shadow-sm">
                    <DataTable
                        columns={columns}
                        data={transactions}
                        pageCount={pagination.totalPages}
                        pageIndex={page - 1}
                        pageSize={50}
                        onPaginationChange={(idx) => setPage(idx + 1)}
                        searchKey="description"
                    />
                </div>
            </div>
        </AppShell>
    );
}
