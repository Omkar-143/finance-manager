'use client';

import { useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useFinance } from '@/context/FinanceContext';
import { Trash2, RefreshCw, Tag, Plus, MoreHorizontal, History, ArrowRight, Pencil } from 'lucide-react';
import Link from 'next/link';
import { formatCurrency, cn } from '@/lib/utils';
import { format } from 'date-fns';
import { RecurringTransaction } from '@/types';
import { toast } from 'sonner';
import { DataTable } from '@/components/ui/data-table';
import { ColumnDef } from '@tanstack/react-table';
import { Switch } from '@/components/ui/switch';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CategoryForm } from '@/components/CategoryForm';
import { TransactionForm } from '@/components/TransactionForm';

export default function ManagementPage() {
    const {
        recurringRules, deleteRecurringRule, updateRecurringRule,
        customCategories, deleteCategory
    } = useFinance();

    const [deleteRuleId, setDeleteRuleId] = useState<string | null>(null);
    const [deleteCatId, setDeleteCatId] = useState<string | null>(null);
    const [isCategoryFormOpen, setIsCategoryFormOpen] = useState(false);

    // Edit state
    const [editRule, setEditRule] = useState<RecurringTransaction | null>(null);
    const [isEditRuleOpen, setIsEditRuleOpen] = useState(false);

    const handleEditRule = (rule: RecurringTransaction) => {
        setEditRule(rule);
        setIsEditRuleOpen(true);
    };

    const handleToggleRule = async (id: string, currentStatus: boolean) => {
        try {
            await updateRecurringRule(id, { active: !currentStatus });
            toast.success(`Rule ${!currentStatus ? 'activated' : 'deactivated'}`);
        } catch {
            toast.error("Failed to update rule");
        }
    };

    const recurringColumns: ColumnDef<RecurringTransaction>[] = [
        {
            accessorKey: "description",
            header: "Description",
            cell: ({ row }) => (
                <div className="flex items-center gap-3">
                    <div className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center",
                        row.original.active ? 'bg-emerald-100 text-emerald-600' : 'bg-muted text-muted-foreground'
                    )}>
                        <RefreshCw size={14} className={row.original.active ? 'animate-spin-slow' : ''} />
                    </div>
                    <span className="font-medium">{row.original.description}</span>
                </div>
            )
        },
        {
            accessorKey: "frequency",
            header: "Frequency",
        },
        {
            accessorKey: "nextDueDate",
            header: "Next Due",
            cell: ({ row }) => {
                const date = new Date(row.original.nextDueDate);
                return <span>{format(date, 'PPP')}</span>;
            }
        },
        {
            accessorKey: "amount",
            header: "Amount",
            cell: ({ row }) => (
                <span className="font-bold text-emerald-600 privacy-sensitive">
                    {formatCurrency(row.original.amount)}
                </span>
            )
        },
        {
            accessorKey: "active",
            header: "Status",
            cell: ({ row }) => (
                <Switch
                    checked={row.original.active}
                    onCheckedChange={() => handleToggleRule(row.original.id, row.original.active)}
                />
            )
        },
        {
            id: "actions",
            cell: ({ row }) => {
                const rule = row.original;
                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem
                                onClick={() => handleEditRule(rule)}
                            >
                                <Pencil className="mr-2 h-4 w-4" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                className="text-rose-600"
                                onClick={() => setDeleteRuleId(rule.id)}
                            >
                                <Trash2 className="mr-2 h-4 w-4" /> Delete
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                );
            },
        },
    ];

    return (
        <AppShell>
            <div className="space-y-6 animate-in fade-in duration-500">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Link href="/timeline">
                        <Card className="hover:bg-muted/50 transition-colors cursor-pointer border-dashed">
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-base font-medium flex items-center gap-2">
                                    <History className="h-4 w-4 text-primary" />
                                    Timeline History
                                </CardTitle>
                                <ArrowRight className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm text-muted-foreground">View your complete transaction history in a chronological timeline.</p>
                            </CardContent>
                        </Card>
                    </Link>
                </div>

                <Tabs defaultValue="recurring" className="space-y-4">
                    <TabsList>
                        <TabsTrigger value="recurring" className="flex items-center gap-2">
                            <RefreshCw size={16} /> Recurring Rules
                        </TabsTrigger>
                        <TabsTrigger value="categories" className="flex items-center gap-2">
                            <Tag size={16} /> Custom Categories
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="recurring">
                        <Card>
                            <CardHeader>
                                <CardTitle>Active Automations</CardTitle>
                                <CardDescription>Rules that automatically create transactions at set intervals.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <DataTable
                                    columns={recurringColumns}
                                    data={recurringRules}
                                    searchKey="description"
                                    searchPlaceholder="Search rules..."
                                />
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="categories">
                        <Card>
                            <CardHeader>
                                <CardTitle>My Categories</CardTitle>
                                <CardDescription>Personalized categories for your spending and income.</CardDescription>
                            </CardHeader>
                            <CardContent className="p-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {customCategories.map(cat => (
                                        <div key={cat.id} className="flex items-center justify-between p-3 rounded-xl border bg-card shadow-sm group hover:shadow-md transition-all">
                                            <div className="flex items-center gap-3">
                                                <div
                                                    className="w-10 h-10 rounded-lg flex items-center justify-center text-white"
                                                    style={{ backgroundColor: cat.color }}
                                                >
                                                    <Tag size={18} />
                                                </div>
                                                <div>
                                                    <p className="font-medium">{cat.name}</p>
                                                    <p className="text-[10px] uppercase text-muted-foreground tracking-wider">{cat.type}</p>
                                                </div>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="text-rose-500 opacity-0 group-hover:opacity-100"
                                                onClick={() => setDeleteCatId(cat.id)}
                                            >
                                                <Trash2 size={16} />
                                            </Button>
                                        </div>
                                    ))}
                                    <Button
                                        variant="outline"
                                        onClick={() => setIsCategoryFormOpen(true)}
                                        className="border-dashed h-full min-h-[66px] rounded-xl flex flex-col gap-1 items-center justify-center text-muted-foreground hover:text-primary hover:border-primary transition-all"
                                    >
                                        <Plus size={20} />
                                        <span className="text-xs">Add Category</span>
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>

                <CategoryForm
                    open={isCategoryFormOpen}
                    onOpenChange={setIsCategoryFormOpen}
                />

                {/* Edit Recurring Rule Form */}
                {editRule && (
                    <TransactionForm
                        open={isEditRuleOpen}
                        onOpenChange={(open) => {
                            setIsEditRuleOpen(open);
                            if (!open) setEditRule(null);
                        }}
                        initialRecurringRule={editRule}
                    />
                )}

                <ConfirmDialog
                    open={!!deleteRuleId}
                    onOpenChange={(open) => !open && setDeleteRuleId(null)}
                    title="Delete Rule?"
                    description="Are you sure you want to delete this recurring automation? Future transactions will not be created."
                    variant="destructive"
                    onConfirm={() => {
                        if (deleteRuleId) {
                            deleteRecurringRule(deleteRuleId);
                            setDeleteRuleId(null);
                        }
                    }}
                />

                <ConfirmDialog
                    open={!!deleteCatId}
                    onOpenChange={(open) => !open && setDeleteCatId(null)}
                    title="Delete Category?"
                    description="Are you sure you want to delete this custom category? Transactions already assigned to it will retain the category name but lose the custom styling."
                    variant="destructive"
                    onConfirm={() => {
                        if (deleteCatId) {
                            deleteCategory(deleteCatId);
                            setDeleteCatId(null);
                        }
                    }}
                />
            </div>
        </AppShell>
    );
}
