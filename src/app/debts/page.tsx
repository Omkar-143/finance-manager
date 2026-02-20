'use client';

import { useState } from 'react';
import { Plus, MoreHorizontal, Edit2, Trash2 } from 'lucide-react';
import { formatCurrency, cn } from '@/lib/utils';
import { Debt } from '@/types';
import { toast } from 'sonner';
import { useFinance } from '@/context/FinanceContext';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle
} from '@/components/ui/card';
import { AppShell } from '@/components/AppShell';
import { DataTable } from '@/components/ui/data-table';
import { ColumnDef } from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
import { DebtForm } from '@/components/DebtForm';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export default function DebtsPage() {
    const { debts, deleteDebt } = useFinance();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [selectedDebt, setSelectedDebt] = useState<Debt | undefined>(undefined);
    const [deleteId, setDeleteId] = useState<string | null>(null);

    const columns: ColumnDef<Debt>[] = [
        {
            accessorKey: "name",
            header: "Person",
            cell: ({ row }) => (
                <div className="flex items-center gap-2">
                    <div className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs",
                        row.original.type === 'OWES_ME' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                    )}>
                        {row.original.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="font-medium">{row.original.name}</span>
                </div>
            )
        },
        {
            accessorKey: "type",
            header: "Type",
            cell: ({ row }) => (
                <Badge variant={row.original.type === 'OWES_ME' ? 'outline' : 'destructive'} className={cn(
                    row.original.type === 'OWES_ME' ? 'border-emerald-500 text-emerald-600' : ''
                )}>
                    {row.original.type === 'OWES_ME' ? 'Lent' : 'Borrowed'}
                </Badge>
            )
        },
        {
            accessorKey: "totalAmount",
            header: "Amount",
            cell: ({ row }) => (
                <span className="font-bold privacy-sensitive">
                    {formatCurrency(row.original.totalAmount)}
                </span>
            )
        },
        {
            accessorKey: "dueDate",
            header: "Due Date",
            cell: ({ row }) => (
                <span className="text-sm text-muted-foreground">
                    {row.original.dueDate ? new Date(row.original.dueDate).toLocaleDateString() : '—'}
                </span>
            )
        },
        {
            id: "actions",
            cell: ({ row }) => {
                const debt = row.original;
                return (
                    <div className="flex items-center justify-end gap-2">
                        {/* Desktop Actions */}
                        <div className="hidden md:flex items-center gap-1">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-primary"
                                onClick={() => { setSelectedDebt(debt); setIsFormOpen(true); }}
                            >
                                <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-rose-600"
                                onClick={() => setDeleteId(debt.id)}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>

                        {/* Mobile Actions */}
                        <div className="md:hidden">
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                        <span className="sr-only">Open menu</span>
                                        <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                    <DropdownMenuItem onClick={() => { setSelectedDebt(debt); setIsFormOpen(true); }}>
                                        <Edit2 className="mr-2 h-4 w-4" /> Edit
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                        className="text-rose-600"
                                        onClick={() => setDeleteId(debt.id)}
                                    >
                                        <Trash2 className="mr-2 h-4 w-4" /> Delete
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </div>
                );
            },
        },
    ];

    const totalLent = debts.filter(d => d.type === 'OWES_ME').reduce((acc: number, d: Debt) => acc + d.totalAmount, 0);
    const totalBorrowed = debts.filter(d => d.type === 'I_OWE').reduce((acc: number, d: Debt) => acc + d.totalAmount, 0);

    return (
        <AppShell>
            <div className="space-y-6 animate-in fade-in duration-500">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Debt Manager</h1>
                        <p className="text-muted-foreground">Track who owes you and who you owe.</p>
                    </div>
                    <Button onClick={() => { setSelectedDebt(undefined); setIsFormOpen(true); }}>
                        <Plus size={18} className="mr-2" />
                        Add Record
                    </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card className="bg-emerald-50 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-emerald-700 dark:text-emerald-400 text-lg">You are Owed</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-bold text-emerald-800 dark:text-emerald-300 privacy-sensitive">{formatCurrency(totalLent)}</p>
                        </CardContent>
                    </Card>
                    <Card className="bg-rose-50 dark:bg-rose-950/20 border-rose-100 dark:border-rose-900">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-rose-700 dark:text-rose-400 text-lg">You Owe</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-3xl font-bold text-rose-800 dark:text-rose-300 privacy-sensitive">{formatCurrency(totalBorrowed)}</p>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>All Records</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <DataTable
                            columns={columns}
                            data={debts}
                            searchKey="name"
                            searchPlaceholder="Search by name..."
                        />
                    </CardContent>
                </Card>

                <DebtForm
                    open={isFormOpen}
                    onOpenChange={setIsFormOpen}
                    initialData={selectedDebt}
                />

                <ConfirmDialog
                    open={!!deleteId}
                    onOpenChange={(open) => !open && setDeleteId(null)}
                    title="Delete Record?"
                    description="Are you sure you want to delete this debt record? This action cannot be undone."
                    variant="destructive"
                    onConfirm={() => {
                        if (deleteId) {
                            deleteDebt(deleteId);
                            setDeleteId(null);
                            toast.success("Record deleted");
                        }
                    }}
                />
            </div>
        </AppShell>
    );
}
