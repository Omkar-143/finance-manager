'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useFinance } from '@/context/FinanceContext';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';

interface CategoryFormProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const COLORS = [
    '#ef4444', '#f97316', '#f59e0b', '#10b981', '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#d946ef', '#ec4899', '#71717a'
];

const categorySchema = z.object({
    name: z.string().min(1, 'Category name is required'),
    type: z.enum(['INCOME', 'EXPENSE', 'BOTH']),
    color: z.string().min(1, 'Color is required'),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

export function CategoryForm({ open, onOpenChange }: CategoryFormProps) {
    const { addCategory } = useFinance();
    const [loading, setLoading] = useState(false);

    const form = useForm<CategoryFormValues>({
        resolver: zodResolver(categorySchema),
        defaultValues: {
            name: '',
            type: 'EXPENSE',
            color: COLORS[0],
        },
    });

    const onSubmit = async (values: CategoryFormValues) => {
        setLoading(true);
        try {
            await addCategory({
                id: Math.random().toString(36).substr(2, 9),
                name: values.name,
                type: values.type,
                color: values.color,
                icon: 'Tag'
            });
            form.reset();
            toast.success("Category created successfully");
            onOpenChange(false);
        } catch (error) {
            console.error(error);
            toast.error("Failed to create category");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
                <DialogHeader>
                    <DialogTitle>Add Custom Category</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Category Name</FormLabel>
                                    <FormControl>
                                        <Input
                                            placeholder={form.watch('type') === 'INCOME' ? "e.g. Freelance Client" : "e.g. Online Subscriptions"}
                                            id="category-name"
                                            autoComplete="off"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="type"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Type</FormLabel>
                                    <div className="flex gap-2">
                                        <Button
                                            type="button"
                                            variant={field.value === 'EXPENSE' ? 'default' : 'outline'}
                                            className="flex-1"
                                            onClick={() => field.onChange('EXPENSE')}
                                        >
                                            Expense
                                        </Button>
                                        <Button
                                            type="button"
                                            variant={field.value === 'INCOME' ? 'default' : 'outline'}
                                            className="flex-1"
                                            onClick={() => field.onChange('INCOME')}
                                        >
                                            Income
                                        </Button>
                                    </div>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="color"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Theme Color</FormLabel>
                                    <div className="flex flex-wrap gap-2 pt-1">
                                        {COLORS.map((c) => (
                                            <Button
                                                key={c}
                                                type="button"
                                                variant="outline"
                                                className={cn(
                                                    "w-8 h-8 rounded-full border-2 p-0 transition-transform hover:scale-110",
                                                    field.value === c ? "border-primary ring-2 ring-primary/20" : "border-transparent"
                                                )}
                                                style={{ backgroundColor: c }}
                                                onClick={() => field.onChange(c)}
                                                aria-label={`Select color ${c}`}
                                            />
                                        ))}
                                    </div>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <DialogFooter className="pt-4">
                            <Button type="submit" className="w-full" disabled={loading}>
                                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                Create Category
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
