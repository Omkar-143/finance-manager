'use client';

import { createContext, useContext, useState, useCallback, ReactNode, useMemo } from 'react';
import { Budget } from '@/types';
import { api } from '@/services/api';
import { toast } from 'sonner';
import { useRefresh } from './RefreshContext';

interface BudgetContextType {
    budgets: Budget[];
    setBudgets: (budgets: Budget[]) => void;
    updateBudget: (budget: Budget) => Promise<void>;
}

const BudgetContext = createContext<BudgetContextType | undefined>(undefined);

export const BudgetProvider = ({ children }: { children: ReactNode }) => {
    const { triggerRefresh } = useRefresh();
    const [budgets, setBudgets] = useState<Budget[]>([]);

    const updateBudget = useCallback(async (budget: Budget) => {
        try {
            const updated = await api.budgets.upsert(budget);
            setBudgets(prev => {
                const existing = prev.filter(b => b.categoryId !== budget.categoryId);
                return [...existing, updated];
            });
            toast.success("Budget updated");
            triggerRefresh();
        } catch { toast.error("Failed to update budget"); }
    }, [triggerRefresh]);

    const value = useMemo(() => ({
        budgets, setBudgets, updateBudget
    }), [budgets, updateBudget]);

    return (
        <BudgetContext.Provider value={value}>
            {children}
        </BudgetContext.Provider>
    );
};

export const useBudget = () => {
    const context = useContext(BudgetContext);
    if (!context) throw new Error("useBudget must be used within a BudgetProvider");
    return context;
};
