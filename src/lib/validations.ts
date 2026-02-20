import * as z from 'zod';

export const budgetSchema = z.object({
    categoryId: z.string().min(1, 'Category is required'),
    limit: z.coerce.number().positive('Monthly limit must be positive'),
});

export type BudgetFormValues = z.infer<typeof budgetSchema>;

const typeEnum = z.preprocess(
    (val) => (typeof val === 'string' ? val.toUpperCase() : val),
    z.enum(['INCOME', 'EXPENSE', 'ASSET_ADJUSTMENT'])
);

const recurringTypeEnum = z.preprocess(
    (val) => (typeof val === 'string' ? val.toUpperCase() : val),
    z.enum(['INCOME', 'EXPENSE'])
);

export const transactionSchema = z.object({
    amount: z.number().positive(),
    description: z.string().min(1),
    date: z.string(),
    type: typeEnum,
    category: z.string().min(1),
});

export const goalSchema = z.object({
    name: z.string().min(1),
    targetAmount: z.coerce.number().positive(),
    currentAmount: z.coerce.number().min(0),
    deadline: z.string().optional(),
    color: z.string().optional(),
});

export const debtSchema = z.object({
    name: z.string().min(1),
    totalAmount: z.coerce.number().positive(),
    paidAmount: z.coerce.number().min(0),
    type: z.enum(['I_OWE', 'OWES_ME']),
    interestRate: z.coerce.number().min(0).optional(),
    dueDate: z.string().optional(),
    notes: z.string().optional(),
});

export const recurringTransactionSchema = z.object({
    amount: z.coerce.number().positive(),
    category: z.string().min(1),
    description: z.string().min(1),
    frequency: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
    startDate: z.string(),
    type: recurringTypeEnum,
    active: z.boolean().optional(),
});

export const categorySchema = z.object({
    name: z.string().min(1),
    type: z.enum(['INCOME', 'EXPENSE', 'BOTH']),
    color: z.string(),
    icon: z.string(),
});

export const backupSchema = z.object({
    transactions: z.array(transactionSchema).optional(),
    budgets: z.array(budgetSchema).optional(),
    debts: z.array(debtSchema).optional(),
    goals: z.array(goalSchema).optional(),
    recurringRules: z.array(recurringTransactionSchema).optional(),
    customCategories: z.array(categorySchema).optional(),
});
