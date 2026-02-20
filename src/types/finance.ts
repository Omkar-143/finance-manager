export enum TransactionType {
    INCOME = 'INCOME',
    EXPENSE = 'EXPENSE',
    ASSET_ADJUSTMENT = 'ASSET_ADJUSTMENT',
}

export enum Category {
    HOUSING = 'Housing',
    MAINTENANCE = 'Maintenance',
    FOOD = 'Food',
    MEDICINES = 'Medicines',
    TRANSPORT = 'Transport',
    UTILITIES = 'Utilities',
    HEALTH = 'Health',
    INSURANCE = 'Insurance',
    ENTERTAINMENT = 'Entertainment',
    SHOPPING = 'Shopping',
    SAVINGS = 'Savings',
    LOAN = 'Loan',
    WORK = 'Work',
    SALARY = 'Salary',
    BONUS = 'Bonus',
    INCOME = 'Income',
    OTHER = 'Other',
}

export interface CustomCategory {
    id: string;
    name: string;
    color: string;
    icon: string;
    type: 'INCOME' | 'EXPENSE' | 'BOTH';
}

export interface Transaction {
    id: string; // Mapped from _id in Mongoose
    date: string; // ISO Date string YYYY-MM-DD
    amount: number;
    type: TransactionType;
    category: Category | string;
    description: string;
    notes?: string;
    isRecurring?: boolean;
    recurringRuleId?: string;
    isDeleted?: boolean;
    createdAt?: Date; // Added for Next.js compatibility
    updatedAt?: Date; // Added for Next.js compatibility
}

export interface BalanceSummary {
    totalBalance: number;
    monthlyIncome: number;
    monthlyExpense: number;
}

export interface Snapshot {
    id: string;
    timestamp: number;
    data: Transaction[];
    note: string;
    trigger: 'manual' | 'auto';
}

export interface FinancialInsight {
    type: 'good' | 'warning' | 'neutral';
    title: string;
    message: string;
}

export interface AIAnalysisResult {
    summary: string;
    savingsTip: string;
    unusualSpending: string[];
}

export enum RecurringFrequency {
    DAILY = 'daily',
    WEEKLY = 'weekly',
    MONTHLY = 'monthly',
    YEARLY = 'yearly',
}

export interface RecurringTransaction {
    id: string;
    userId: string;
    amount: number;
    category: string;
    description: string;
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
    startDate: string;
    nextDueDate: string;
    lastProcessed?: string;
    active: boolean;
    type: 'INCOME' | 'EXPENSE';
}

export interface Budget {
    id?: string;
    categoryId: string; // matches Category enum or CustomCategory name
    limit: number;
    period?: 'MONTHLY' | 'YEARLY';
}

export interface Debt {
    id: string;
    name: string;
    totalAmount: number;
    paidAmount: number;
    type?: 'I_OWE' | 'OWES_ME';
    dueDate?: string;
    notes?: string;
    interestRate?: number;
    isPaidOff: boolean;
    isDeleted?: boolean;
}

export interface MagicParseResult {
    transactions: Omit<Transaction, 'id'>[];
}

export interface SavingsGoal {
    id: string;
    name: string;
    targetAmount: number;
    currentAmount: number;
    color?: string;
    deadline?: string;
    icon?: string;
    isDeleted?: boolean;
}

export interface PaginatedResponse<T> {
    data: T[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}
