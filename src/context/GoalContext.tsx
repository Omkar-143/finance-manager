'use client';

import { createContext, useContext, useState, useCallback, ReactNode, useMemo } from 'react';
import { SavingsGoal } from '@/types';
import { api } from '@/services/api';
import { toast } from 'sonner';

interface GoalContextType {
    goals: SavingsGoal[];
    setGoals: (goals: SavingsGoal[]) => void;
    addGoal: (goal: Partial<SavingsGoal>) => Promise<void>;
    updateGoal: (id: string, goal: Partial<SavingsGoal>) => Promise<void>;
    deleteGoal: (id: string) => Promise<void>;
}

const GoalContext = createContext<GoalContextType | undefined>(undefined);

export const GoalProvider = ({ children }: { children: ReactNode }) => {
    const [goals, setGoals] = useState<SavingsGoal[]>([]);

    const addGoal = useCallback(async (goal: Partial<SavingsGoal>) => {
        try {
            const newGoal = await api.goals.create(goal);
            setGoals(prev => [...prev, newGoal]);
            toast.success("Goal added");
        } catch { toast.error("Failed to add goal"); }
    }, []);

    const updateGoal = useCallback(async (id: string, goal: Partial<SavingsGoal>) => {
        try {
            const updated = await api.goals.update(id, goal);
            setGoals(prev => prev.map(g => g.id === id ? updated : g));
            toast.success("Goal updated");
        } catch { toast.error("Failed to update goal"); }
    }, []);

    const deleteGoal = useCallback(async (id: string) => {
        try {
            await api.goals.delete(id);
            setGoals(prev => prev.filter(g => g.id !== id));
            toast.success("Goal deleted");
        } catch { toast.error("Failed to delete goal"); }
    }, []);

    const value = useMemo(() => ({
        goals, setGoals, addGoal, updateGoal, deleteGoal
    }), [goals, addGoal, updateGoal, deleteGoal]);

    return (
        <GoalContext.Provider value={value}>
            {children}
        </GoalContext.Provider>
    );
};

export const useGoal = () => {
    const context = useContext(GoalContext);
    if (!context) throw new Error("useGoal must be used within a GoalProvider");
    return context;
};
