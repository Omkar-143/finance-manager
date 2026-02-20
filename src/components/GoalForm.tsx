import React, { useEffect, useState } from 'react';
import { SavingsGoal } from '@/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useFinance } from '@/context/FinanceContext';
import { toast } from 'sonner';
import { Loader2, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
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

interface GoalFormProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialData?: SavingsGoal;
}

const COLORS = [
    '#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#71717a'
];

const goalSchema = z.object({
    name: z.string().min(1, 'Goal name is required'),
    targetAmount: z.coerce.number().positive('Target amount must be positive'),
    currentAmount: z.coerce.number().min(0, 'Current amount cannot be negative'),
    color: z.string().optional(),
    deadline: z.string().optional(),
});

type GoalFormValues = z.infer<typeof goalSchema>;

export function GoalForm({ open, onOpenChange, initialData }: GoalFormProps) {
    const { addGoal, updateGoal, deleteGoal } = useFinance();
    const [loading, setLoading] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

    const form = useForm<GoalFormValues>({
        resolver: zodResolver(goalSchema),
        defaultValues: {
            name: '',
            targetAmount: 0,
            currentAmount: 0,
            color: COLORS[0],
            deadline: '',
        },
    });

    useEffect(() => {
        if (open) {
            if (initialData) {
                form.reset({
                    name: initialData.name,
                    targetAmount: initialData.targetAmount,
                    currentAmount: initialData.currentAmount,
                    color: initialData.color || COLORS[0],
                    deadline: initialData.deadline || '',
                });
            } else {
                form.reset({
                    name: '',
                    targetAmount: 0,
                    currentAmount: 0,
                    color: COLORS[0],
                    deadline: '',
                });
            }
        }
    }, [initialData, open, form]);

    const onSubmit = async (values: GoalFormValues) => {
        setLoading(true);
        try {
            if (initialData) {
                await updateGoal(initialData.id, values);
                toast.success("Goal updated successfully");
            } else {
                await addGoal(values);
                toast.success("Goal created successfully");
            }
            onOpenChange(false);
        } catch (error) {
            console.error(error);
            toast.error("Failed to save goal");
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (initialData) {
            await deleteGoal(initialData.id);
            toast.success("Goal deleted");
            onOpenChange(false);
        }
    };

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
                    <DialogHeader>
                        <DialogTitle>{initialData ? 'Edit Savings Goal' : 'New Savings Goal'}</DialogTitle>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                            <FormField
                                control={form.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Goal Name</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g. New Car" id="goal-name" autoComplete="off" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <div className="grid grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="targetAmount"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Target (₹)</FormLabel>
                                            <FormControl>
                                                <Input type="number" placeholder="e.g. 150000" id="target-amount" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="currentAmount"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Saved (₹)</FormLabel>
                                            <FormControl>
                                                <Input type="number" placeholder="e.g. 5000" id="current-amount" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <FormField
                                control={form.control}
                                name="color"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Theme Color</FormLabel>
                                        <div className="flex gap-2">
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
                                            <FormControl>
                                                <Input
                                                    type="color"
                                                    className="w-10 h-8 p-1 ml-auto"
                                                    id="goal-color"
                                                    {...field}
                                                />
                                            </FormControl>
                                        </div>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="deadline"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Deadline (Optional)</FormLabel>
                                        <FormControl>
                                            <Input type="date" id="goal-deadline" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <DialogFooter className="gap-2 pt-4">
                                {initialData && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        className="text-rose-500 hover:text-rose-600 hover:bg-rose-50"
                                        onClick={() => setIsDeleteDialogOpen(true)}
                                    >
                                        <Trash2 size={18} />
                                    </Button>
                                )}
                                <Button type="submit" className="flex-1" disabled={loading}>
                                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                    {initialData ? 'Update Goal' : 'Create Goal'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={isDeleteDialogOpen}
                onOpenChange={setIsDeleteDialogOpen}
                title="Delete Goal?"
                description="Are you sure you want to delete this savings goal? This action cannot be undone."
                variant="destructive"
                onConfirm={handleDelete}
            />
        </>
    );
}
