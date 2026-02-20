'use client';

import { createContext, useContext, useState, useCallback, ReactNode, useMemo, useEffect } from 'react';
import useSWR from 'swr';
import { Transaction, RecurringTransaction, PaginatedResponse } from '@/types';
import { api } from '@/services/api';
import { toast } from 'sonner';
import { useRefresh } from './RefreshContext';
import { useSession } from 'next-auth/react';

interface TransactionContextType {
    transactions: Transaction[];
    pagination: { total: number; page: number; limit: number; totalPages: number };
    recurringRules: RecurringTransaction[];
    loading: boolean;
    page: number;
    setPage: (page: number) => void;
    addTransaction: (tx: Partial<Transaction>) => Promise<void>;
    updateTransaction: (id: string, tx: Partial<Transaction>) => Promise<void>;
    deleteTransaction: (id: string) => Promise<void>;
    addRecurringRule: (rule: Partial<RecurringTransaction>) => Promise<void>;
    updateRecurringRule: (id: string, rule: Partial<RecurringTransaction>) => Promise<void>;
    deleteRecurringRule: (id: string) => Promise<void>;
}

const TransactionContext = createContext<TransactionContextType | undefined>(undefined);

export const TransactionProvider = ({ children }: { children: ReactNode }) => {
    const { status } = useSession();
    const { refreshTrigger } = useRefresh();
    const [page, setPage] = useState(1);
    const limit = 50;

    const { data: txResponse, error: txError, isLoading: txLoading, mutate: mutateTxs } = useSWR<PaginatedResponse<Transaction>>(
        status === 'authenticated' ? `/transactions?page=${page}&limit=${limit}` : null
    );

    const { data: rulesData, error: rulesError, isLoading: rulesLoading, mutate: mutateRules } = useSWR<RecurringTransaction[]>(
        status === 'authenticated' ? '/recurring' : null
    );

    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 50, totalPages: 1 });
    const [recurringRules, setRecurringRules] = useState<RecurringTransaction[]>([]);

    useEffect(() => {
        if (txResponse) {
            setTransactions(txResponse.data);
            setPagination(txResponse.pagination);
        }
    }, [txResponse]);

    useEffect(() => {
        if (rulesData) {
            setRecurringRules(rulesData);
        }
    }, [rulesData]);

    useEffect(() => {
        if (refreshTrigger > 0) {
            mutateTxs();
            mutateRules();
        }
    }, [refreshTrigger, mutateTxs, mutateRules]);

    const loading = txLoading || rulesLoading;

    const addTransaction = useCallback(async (tx: Partial<Transaction>) => {
        try {
            await api.transactions.create(tx);
            mutateTxs();
            toast.success("Transaction added");
        } catch { toast.error("Failed to add transaction"); }
    }, [mutateTxs]);

    const updateTransaction = useCallback(async (id: string, tx: Partial<Transaction>) => {
        try {
            await api.transactions.update(id, tx);
            mutateTxs();
            toast.success("Transaction updated");
        } catch { toast.error("Failed to update transaction"); }
    }, [mutateTxs]);

    const deleteTransaction = useCallback(async (id: string) => {
        try {
            await api.transactions.delete(id);
            mutateTxs();
            toast.success("Transaction deleted");
        } catch { toast.error("Failed to delete transaction"); }
    }, [mutateTxs]);

    const addRecurringRule = useCallback(async (rule: Partial<RecurringTransaction>) => {
        try {
            await api.recurring.create(rule);
            mutateRules();
            toast.success("Recurring rule added");
        } catch { toast.error("Failed to add recurring rule"); }
    }, [mutateRules]);

    const updateRecurringRule = useCallback(async (id: string, rule: Partial<RecurringTransaction>) => {
        try {
            await api.recurring.update(id, rule);
            mutateRules();
            toast.success("Recurring rule updated");
        } catch { toast.error("Failed to update recurring rule"); }
    }, [mutateRules]);

    const deleteRecurringRule = useCallback(async (id: string) => {
        try {
            await api.recurring.delete(id);
            mutateRules();
            toast.success("Recurring rule deleted");
        } catch { toast.error("Failed to delete recurring rule"); }
    }, [mutateRules]);


    const value = useMemo(() => ({
        transactions, pagination, recurringRules, loading, page,
        setPage,
        addTransaction, updateTransaction, deleteTransaction,
        addRecurringRule, updateRecurringRule, deleteRecurringRule
    }), [transactions, pagination, recurringRules, loading, page, setPage, addTransaction, updateTransaction, deleteTransaction, addRecurringRule, updateRecurringRule, deleteRecurringRule]);

    return (
        <TransactionContext.Provider value={value}>
            {children}
        </TransactionContext.Provider>
    );
};

export const useTransaction = () => {
    const context = useContext(TransactionContext);
    if (!context) throw new Error("useTransaction must be used within a TransactionProvider");
    return context;
};
