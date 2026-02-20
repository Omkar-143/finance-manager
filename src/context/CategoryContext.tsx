'use client';

import { createContext, useContext, useState, useCallback, ReactNode, useMemo } from 'react';
import { CustomCategory } from '@/types';
import { api } from '@/services/api';
import { toast } from 'sonner';

interface CategoryContextType {
    customCategories: CustomCategory[];
    setCustomCategories: (categories: CustomCategory[]) => void;
    addCategory: (category: CustomCategory) => Promise<void>;
    deleteCategory: (id: string) => Promise<void>;
}

const CategoryContext = createContext<CategoryContextType | undefined>(undefined);

export const CategoryProvider = ({ children }: { children: ReactNode }) => {
    const [customCategories, setCustomCategories] = useState<CustomCategory[]>([]);

    const addCategory = useCallback(async (category: CustomCategory) => {
        try {
            const newCat = await api.categories.create(category);
            setCustomCategories(prev => [...prev, newCat]);
            toast.success("Category added");
        } catch { toast.error("Failed to add category"); }
    }, []);

    const deleteCategory = useCallback(async (id: string) => {
        try {
            await api.categories.delete(id);
            setCustomCategories(prev => prev.filter(c => c.id !== id));
            toast.success("Category deleted");
        } catch { toast.error("Failed to delete category"); }
    }, []);

    const value = useMemo(() => ({
        customCategories, setCustomCategories, addCategory, deleteCategory
    }), [customCategories, addCategory, deleteCategory]);

    return (
        <CategoryContext.Provider value={value}>
            {children}
        </CategoryContext.Provider>
    );
};

export const useCategory = () => {
    const context = useContext(CategoryContext);
    if (!context) throw new Error("useCategory must be used within a CategoryProvider");
    return context;
};
