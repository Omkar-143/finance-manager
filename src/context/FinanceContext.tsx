'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import { api } from '@/services/api';
import { RefreshProvider, useRefresh } from './RefreshContext';
import { TransactionProvider, useTransaction } from './TransactionContext';
import { BudgetProvider, useBudget } from './BudgetContext';
import { DebtProvider, useDebt } from './DebtContext';
import { GoalProvider, useGoal } from './GoalContext';
import { CategoryProvider, useCategory } from './CategoryContext';

interface FinanceMasterContextType {
    loading: boolean;
    privacyMode: boolean;
    setPrivacyMode: (val: boolean) => void;
    refreshData: (shouldProcessRecurring?: boolean) => Promise<void>;
}

const FinanceMasterContext = createContext<FinanceMasterContextType | undefined>(undefined);

/**
 * Orchestrator component that connects modular domain providers.
 * It handles bulk data fetching and distributes it to child providers.
 */
const FinanceOrchestrator = ({ children }: { children: ReactNode }) => {
    const { status } = useSession();
    const { refreshTrigger } = useRefresh();

    // Connect to domain setters
    const { setBudgets } = useBudget();
    const { setDebts } = useDebt();
    const { setGoals } = useGoal();
    const { setCustomCategories } = useCategory();

    const [loading, setLoading] = useState(true);
    const [privacyMode, setPrivacyModeState] = useState(false);

    /**
     * Primary data synchronization function.
     * Fetches all financial entities from the API and updates domain providers.
     */
    const refreshData = useCallback(async (isInitial = false) => {
        if (status !== 'authenticated') return;

        if (isInitial) setLoading(true);

        try {
            const [bgs, dbs, gls, cats] = await Promise.all([
                api.budgets.getAll(),
                api.debts.getAll(),
                api.goals.getAll(),
                api.categories.getAll(),
            ]);

            setBudgets(bgs);
            setDebts(dbs);
            setGoals(gls);
            setCustomCategories(cats);
        } catch (error) {
            console.error('Refresh error:', error);
        } finally {
            setLoading(false);
        }
    }, [status, setBudgets, setDebts, setGoals, setCustomCategories]);

    // Privacy Mode persistence
    const setPrivacyMode = (val: boolean) => {
        setPrivacyModeState(val);
        localStorage.setItem('lifeline_privacy_mode', val.toString());
    };

    useEffect(() => {
        const saved = localStorage.getItem('lifeline_privacy_mode');
        if (saved) setPrivacyModeState(saved === 'true');

        const timer = setTimeout(() => {
            setLoading(false);
        }, 8000);

        return () => clearTimeout(timer);
    }, []);

    // Initial load and auth-based sync
    useEffect(() => {
        if (status === 'authenticated') {
            refreshData(true);
        } else if (status === 'unauthenticated') {
            setLoading(false);
        }
    }, [status, refreshData]);

    // Reactive sync based on global trigger (e.g., after mutations in child providers)
    useEffect(() => {
        if (refreshTrigger > 0) {
            refreshData(false);
        }
    }, [refreshTrigger, refreshData]);

    const value = useMemo(() => ({
        loading,
        privacyMode,
        setPrivacyMode,
        refreshData
    }), [loading, privacyMode, refreshData]);

    return (
        <FinanceMasterContext.Provider value={value}>
            {children}
        </FinanceMasterContext.Provider>
    );
};

/**
 * Modular Provider Tree.
 * Nests domain-specific providers within a master orchestration layer.
 */
export const FinanceProvider = ({ children }: { children: ReactNode }) => {
    return (
        <RefreshProvider>
            <CategoryProvider>
                <GoalProvider>
                    <DebtProvider>
                        <BudgetProvider>
                            <TransactionProvider>
                                <FinanceOrchestrator>
                                    {children}
                                </FinanceOrchestrator>
                            </TransactionProvider>
                        </BudgetProvider>
                    </DebtProvider>
                </GoalProvider>
            </CategoryProvider>
        </RefreshProvider>
    );
};

/**
 * Unified hook to access all financial data and operations.
 */
export const useFinance = () => {
    const master = useContext(FinanceMasterContext);
    const tx = useTransaction();
    const budget = useBudget();
    const debt = useDebt();
    const goal = useGoal();
    const category = useCategory();

    if (!master) {
        throw new Error("useFinance must be used within a FinanceProvider");
    }

    return {
        ...master,
        ...tx,
        ...budget,
        ...debt,
        ...goal,
        ...category
    };
};
