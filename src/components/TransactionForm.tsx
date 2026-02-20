'use client';

import { useEffect, useState } from 'react';
import { Transaction, TransactionType, Category, RecurringFrequency, CustomCategory, RecurringTransaction } from '@/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarIcon, Loader2, X, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useFinance } from '@/context/FinanceContext';
import { toast } from 'sonner';
import { ICON_LIBRARY, INCOME_CATEGORIES, EXPENSE_CATEGORIES, ASSET_CATEGORIES } from '@/constants';
import { Switch } from '@/components/ui/switch';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";

const transactionSchema = z.object({
    type: z.nativeEnum(TransactionType),
    amount: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0, {
        message: "Amount must be a positive number",
    }),
    category: z.string().min(1, "Category is required"),
    date: z.date(),
    description: z.string().min(1, "Description is required"),
    notes: z.string().optional(),
    isRecurring: z.boolean().default(false),
    frequency: z.nativeEnum(RecurringFrequency).default(RecurringFrequency.MONTHLY),
});

type TransactionFormValues = z.infer<typeof transactionSchema>;

interface TransactionFormProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialData?: Transaction;
    initialRecurringRule?: RecurringTransaction;
}

export function TransactionForm({ open, onOpenChange, initialData, initialRecurringRule }: TransactionFormProps) {
    const { addTransaction, updateTransaction, addRecurringRule, updateRecurringRule, customCategories, addCategory } = useFinance();
    const [isAddingCategory, setIsAddingCategory] = useState(false);
    const [newCatName, setNewCatName] = useState('');
    const [newCatColor, setNewCatColor] = useState('#3b82f6');
    const [newCatIcon, setNewCatIcon] = useState('Tag');

    const form = useForm<TransactionFormValues>({
        resolver: zodResolver(transactionSchema),
        defaultValues: {
            type: TransactionType.EXPENSE,
            amount: '',
            category: Category.FOOD,
            date: new Date(),
            description: '',
            notes: '',
            isRecurring: false,
            frequency: RecurringFrequency.MONTHLY,
        },
    });

    const { reset, setValue, control } = form;
    const currentType = useWatch({ control, name: 'type' });
    const isRecurring = useWatch({ control, name: 'isRecurring' });

    useEffect(() => {
        if (open) {
            if (initialData) {
                reset({
                    type: initialData.type,
                    amount: initialData.amount.toString(),
                    category: initialData.category,
                    date: new Date(initialData.date),
                    description: initialData.description,
                    notes: initialData.notes || '',
                    isRecurring: false,
                    frequency: RecurringFrequency.MONTHLY,
                });
            } else if (initialRecurringRule) {
                reset({
                    type: initialRecurringRule.type.toUpperCase() === 'INCOME' ? TransactionType.INCOME : TransactionType.EXPENSE,
                    amount: initialRecurringRule.amount.toString(),
                    category: initialRecurringRule.category,
                    date: new Date(initialRecurringRule.nextDueDate),
                    description: initialRecurringRule.description,
                    notes: '',
                    isRecurring: true,
                    frequency: initialRecurringRule.frequency as RecurringFrequency,
                });
            } else {
                // Determine default category based on type
                const defaultCategory = currentType === TransactionType.INCOME ? Category.SALARY : Category.FOOD;

                reset({
                    type: currentType || TransactionType.EXPENSE, // Preserve current type if valid
                    amount: '',
                    category: defaultCategory,
                    date: new Date(),
                    description: '',
                    notes: '',
                    isRecurring: false,
                    frequency: RecurringFrequency.MONTHLY,
                });
            }
        }
    }, [initialData, initialRecurringRule, open, reset, currentType]);

    // Separate effect to handle type changes when form is open (not initial load)
    useEffect(() => {
        if (open && !initialData && !initialRecurringRule) {
            let defaultCategory = Category.FOOD; // Default for Expense

            if (currentType === TransactionType.INCOME) {
                defaultCategory = Object.values(Category).includes(Category.SALARY) ? Category.SALARY : Category.INCOME;
            } else if (currentType === TransactionType.ASSET_ADJUSTMENT) {
                defaultCategory = Category.SAVINGS;
            }

            // "Best UX": Always switch to the sensible default for the new type
            setValue('category', defaultCategory);
        }
    }, [currentType, open, initialData, initialRecurringRule, setValue]);

    const onSubmit = async (data: TransactionFormValues) => {
        try {
            const txData = {
                type: data.type,
                amount: parseFloat(data.amount),
                category: data.category,
                date: format(data.date, 'yyyy-MM-dd'),
                description: data.description,
                notes: data.notes
            };

            if (data.isRecurring && !initialData) {
                const recurringData = {
                    frequency: data.frequency,
                    amount: txData.amount,
                    type: txData.type === TransactionType.INCOME ? 'INCOME' : 'EXPENSE',
                    category: txData.category,
                    description: txData.description,
                    startDate: txData.date,
                    nextDueDate: txData.date,
                    active: true
                } as Partial<RecurringTransaction>;

                if (initialRecurringRule) {
                    await updateRecurringRule(initialRecurringRule.id, recurringData);
                } else {
                    await addRecurringRule(recurringData);
                }
            } else {
                if (initialData) {
                    await updateTransaction(initialData.id, txData);
                } else {
                    await addTransaction(txData);
                }
            }
            toast.success(initialData ? "Transaction updated" : (data.isRecurring ? "Recurring rule added" : "Transaction added"));
            onOpenChange(false);
        } catch (error) {
            console.error(error);
            toast.error("Operation failed");
        }
    };

    const handleCreateCategory = async () => {
        if (!newCatName) return;
        const newCat: CustomCategory = {
            id: crypto.randomUUID(),
            name: newCatName,
            color: newCatColor,
            icon: newCatIcon,
            type: currentType === TransactionType.INCOME ? 'INCOME' : (currentType === TransactionType.EXPENSE ? 'EXPENSE' : 'BOTH')
        };
        await addCategory(newCat);
        setValue('category', newCat.name);
        setIsAddingCategory(false);
        setNewCatName('');
    };

    const allCategories = (() => {
        let cats: string[] = [];
        if (currentType === TransactionType.INCOME) {
            cats = [...INCOME_CATEGORIES, ...customCategories.filter(c => c.type === 'INCOME' || c.type === 'BOTH').map(c => c.name)];
        } else if (currentType === TransactionType.EXPENSE) {
            cats = [...EXPENSE_CATEGORIES, ...customCategories.filter(c => c.type === 'EXPENSE' || c.type === 'BOTH').map(c => c.name)];
        } else if (currentType === TransactionType.ASSET_ADJUSTMENT) {
            cats = [...ASSET_CATEGORIES, ...customCategories.filter(c => c.type === 'BOTH').map(c => c.name)];
        } else {
            // Fallback
            cats = Object.values(Category);
        }
        return Array.from(new Set(cats));
    })();

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{initialData ? 'Edit Transaction' : (initialRecurringRule ? 'Edit Recurring Rule' : 'Add Transaction')}</DialogTitle>
                    <DialogDescription>
                        {initialData ? 'Modify the details of your transaction.' : 'Enter the details for your new transaction.'}
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-2">
                        <FormField
                            control={control}
                            name="type"
                            render={({ field }) => (
                                <FormItem>
                                    <div className="grid grid-cols-3 gap-2">
                                        {[TransactionType.EXPENSE, TransactionType.INCOME, TransactionType.ASSET_ADJUSTMENT]
                                            .filter(t => {
                                                // If editing a recurring rule, only show the matching type (Recurring can't be Asset)
                                                if (initialRecurringRule) {
                                                    const ruleType = initialRecurringRule.type.toUpperCase() === 'INCOME' ? TransactionType.INCOME : TransactionType.EXPENSE;
                                                    return t === ruleType;
                                                }
                                                // If just adding/editing regular transaction, show all
                                                return true;
                                            })
                                            .map((t) => (
                                                <Button
                                                    key={t}
                                                    type="button"
                                                    variant={field.value === t ? "default" : "outline"}
                                                    onClick={() => field.onChange(t)}
                                                    className={cn(
                                                        "text-xs sm:text-sm px-2",
                                                        field.value === t && "bg-primary text-primary-foreground",
                                                        // If editing recurring, span full width since it's the only option
                                                        initialRecurringRule && "col-span-3"
                                                    )}
                                                >
                                                    {t === TransactionType.ASSET_ADJUSTMENT ? 'Asset' : t.charAt(0) + t.slice(1).toLowerCase()}
                                                </Button>
                                            ))}
                                    </div>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={control}
                            name="amount"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Amount</FormLabel>
                                    <div className="relative">
                                        <span className="absolute left-3 top-2.5 text-muted-foreground">₹</span>
                                        <FormControl>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                placeholder="0.00"
                                                className="pl-7 text-lg font-bold"
                                                autoFocus={!initialData}
                                                {...field}
                                            />
                                        </FormControl>
                                    </div>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={control}
                                name="date"
                                render={({ field }) => (
                                    <FormItem className="flex flex-col">
                                        <FormLabel>Date</FormLabel>
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <FormControl>
                                                    <Button
                                                        variant={"outline"}
                                                        className={cn(
                                                            "w-full pl-3 text-left font-normal",
                                                            !field.value && "text-muted-foreground"
                                                        )}
                                                    >
                                                        {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                                                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                                    </Button>
                                                </FormControl>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto p-0" align="start">
                                                <Calendar
                                                    mode="single"
                                                    selected={field.value}
                                                    onSelect={field.onChange}
                                                    disabled={(d) => d > new Date() && !isRecurring}
                                                    initialFocus
                                                />
                                            </PopoverContent>
                                        </Popover>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={control}
                                name="category"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Category</FormLabel>
                                        <Select
                                            onValueChange={(val) => {
                                                if (val === 'new_custom_category') {
                                                    setIsAddingCategory(true);
                                                } else {
                                                    field.onChange(val);
                                                }
                                            }}
                                            value={field.value}
                                        >
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select Category" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <div className="max-h-[200px] overflow-y-auto">
                                                    {allCategories.map(cat => (
                                                        <SelectItem key={cat} value={cat}>
                                                            {cat}
                                                        </SelectItem>
                                                    ))}
                                                    <SelectItem value="new_custom_category" className="text-primary font-medium">
                                                        + Create New Category
                                                    </SelectItem>
                                                </div>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        {isAddingCategory && (
                            <div className="p-3 border rounded-lg bg-muted/50 space-y-3">
                                <div className="flex justify-between items-center">
                                    <h4 className="text-sm font-semibold">New Category</h4>
                                    <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => setIsAddingCategory(false)}><X size={14} /></Button>
                                </div>
                                <Input
                                    placeholder="Category Name"
                                    value={newCatName}
                                    onChange={(e) => setNewCatName(e.target.value)}
                                    id="new-category-name"
                                    name="newCategoryName"
                                />
                                <div className="flex gap-2">
                                    <Input
                                        type="color"
                                        className="w-12 p-1"
                                        value={newCatColor}
                                        onChange={(e) => setNewCatColor(e.target.value)}
                                        id="new-category-color"
                                        name="newCategoryColor"
                                    />
                                    <Select value={newCatIcon} onValueChange={setNewCatIcon}>
                                        <SelectTrigger className="flex-1">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <div className="grid grid-cols-4 gap-2 p-2">
                                                {Object.keys(ICON_LIBRARY).map(iconName => {
                                                    const Icon = ICON_LIBRARY[iconName];
                                                    return (
                                                        <div
                                                            key={iconName}
                                                            className={cn("p-2 rounded cursor-pointer hover:bg-accent flex items-center justify-center", newCatIcon === iconName && "bg-accent")}
                                                            onClick={() => setNewCatIcon(iconName)}
                                                        >
                                                            <Icon size={16} />
                                                        </div>
                                                    )
                                                })}
                                            </div>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <Button type="button" size="sm" onClick={handleCreateCategory} disabled={!newCatName} className="w-full">Save Category</Button>
                            </div>
                        )}

                        <FormField
                            control={control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Description</FormLabel>
                                    <FormControl>
                                        <Input
                                            placeholder={
                                                currentType === TransactionType.INCOME ? "e.g. Monthly Salary" :
                                                    currentType === TransactionType.ASSET_ADJUSTMENT ? "e.g. Stock Portfolio Update" :
                                                        "e.g. Grocery Shopping"
                                            }
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={control}
                            name="notes"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Notes (Optional)</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Details..."
                                            className="resize-none h-20"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {(!initialData || initialRecurringRule) && currentType !== TransactionType.ASSET_ADJUSTMENT && (
                            <div className="flex items-center justify-between p-3 border rounded-lg bg-muted/20">
                                <div className="flex items-center gap-2">
                                    <RefreshCw size={18} className="text-muted-foreground" />
                                    <div className="flex flex-col">
                                        <span className="text-sm font-medium">Recurring Payment</span>
                                        <span className="text-xs text-muted-foreground">Automatically add in future</span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4">
                                    {isRecurring && (
                                        <FormField
                                            control={control}
                                            name="frequency"
                                            render={({ field }) => (
                                                <FormItem className="m-0">
                                                    <Select onValueChange={field.onChange} value={field.value}>
                                                        <FormControl>
                                                            <SelectTrigger className="h-8 w-[110px]">
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            {Object.values(RecurringFrequency).map(f => (
                                                                <SelectItem key={f} value={f}>{f}</SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </FormItem>
                                            )}
                                        />
                                    )}
                                    <FormField
                                        control={control}
                                        name="isRecurring"
                                        render={({ field }) => (
                                            <FormItem className="flex items-center space-y-0">
                                                <FormControl>
                                                    <Switch
                                                        checked={field.value}
                                                        onCheckedChange={field.onChange}
                                                        disabled={!!initialRecurringRule}
                                                    />
                                                </FormControl>
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>
                        )}

                        <DialogFooter className="gap-2 pt-2">
                            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                            <Button type="submit" disabled={form.formState.isSubmitting}>
                                {form.formState.isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                {initialData ? 'Update' : 'Save'}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
