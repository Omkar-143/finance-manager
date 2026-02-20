'use client';

import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFinance } from '@/context/FinanceContext';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';

import { budgetSchema, BudgetFormValues } from '@/lib/validations';

interface BudgetFormProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialData?: { categoryId: string; limit: number };
    availableCategories: string[];
}

export function BudgetForm({ open, onOpenChange, initialData, availableCategories }: BudgetFormProps) {
    const { updateBudget } = useFinance();
    const [loading, setLoading] = useState(false);

    const form = useForm<BudgetFormValues>({
        resolver: zodResolver(budgetSchema),
        defaultValues: {
            categoryId: '',
            limit: 0,
        },
    });

    useEffect(() => {
        if (open) {
            if (initialData) {
                form.reset({
                    categoryId: initialData.categoryId,
                    limit: initialData.limit,
                });
            } else {
                form.reset({
                    categoryId: '',
                    limit: 0,
                });
            }
        }
    }, [initialData, open, form]);

    const onSubmit = async (values: BudgetFormValues) => {
        setLoading(true);
        try {
            await updateBudget({
                categoryId: values.categoryId,
                limit: values.limit
            });
            toast.success("Budget updated");
            onOpenChange(false);
        } catch (error) {
            console.error(error);
            toast.error("Failed to update budget");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-sm" aria-describedby={undefined}>
                <DialogHeader>
                    <DialogTitle>{initialData ? 'Edit Budget' : 'Set Monthly Budget'}</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                        <FormField
                            control={form.control}
                            name="categoryId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Category</FormLabel>
                                    <Select
                                        onValueChange={field.onChange}
                                        value={field.value}
                                        disabled={!!initialData}
                                    >
                                        <FormControl>
                                            <SelectTrigger id="budget-category">
                                                <SelectValue placeholder="Select Category" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent className="max-h-[200px]">
                                            {availableCategories.map(c => (
                                                <SelectItem key={c} value={c}>{c}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="limit"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Monthly Limit (₹)</FormLabel>
                                    <FormControl>
                                        <Input type="number" placeholder="e.g. 5000" id="budget-limit" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <DialogFooter className="pt-4">
                            <Button type="submit" className="w-full" disabled={loading}>
                                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                Save Budget
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
