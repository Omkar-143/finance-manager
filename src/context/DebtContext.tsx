'use client';

import { createContext, useContext, useState, useCallback, ReactNode, useMemo } from 'react';
import { Debt } from '@/types';
import { api } from '@/services/api';
import { toast } from 'sonner';

interface DebtContextType {
    debts: Debt[];
    setDebts: (debts: Debt[]) => void;
    addDebt: (debt: Partial<Debt>) => Promise<void>;
    updateDebt: (id: string, debt: Partial<Debt>) => Promise<void>;
    deleteDebt: (id: string) => Promise<void>;
}

const DebtContext = createContext<DebtContextType | undefined>(undefined);

export const DebtProvider = ({ children }: { children: ReactNode }) => {
    const [debts, setDebts] = useState<Debt[]>([]);

    const addDebt = useCallback(async (debt: Partial<Debt>) => {
        try {
            const newDebt = await api.debts.create(debt);
            setDebts(prev => [...prev, newDebt]);
            toast.success("Debt added");
        } catch { toast.error("Failed to add debt"); }
    }, []);

    const updateDebt = useCallback(async (id: string, debt: Partial<Debt>) => {
        try {
            const updated = await api.debts.update(id, debt);
            setDebts(prev => prev.map(d => d.id === id ? updated : d));
            toast.success("Debt updated");
        } catch { toast.error("Failed to update debt"); }
    }, []);

    const deleteDebt = useCallback(async (id: string) => {
        try {
            await api.debts.delete(id);
            setDebts(prev => prev.filter(d => d.id !== id));
            toast.success("Debt deleted");
        } catch { toast.error("Failed to delete debt"); }
    }, []);

    const value = useMemo(() => ({
        debts, setDebts, addDebt, updateDebt, deleteDebt
    }), [debts, addDebt, updateDebt, deleteDebt]);

    return (
        <DebtContext.Provider value={value}>
            {children}
        </DebtContext.Provider>
    );
};

export const useDebt = () => {
    const context = useContext(DebtContext);
    if (!context) throw new Error("useDebt must be used within a DebtProvider");
    return context;
};
