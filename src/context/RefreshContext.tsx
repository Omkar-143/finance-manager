'use client';

import { createContext, useContext, useState, useCallback, ReactNode, useMemo } from 'react';

interface RefreshContextType {
    refreshTrigger: number;
    triggerRefresh: () => void;
}

const RefreshContext = createContext<RefreshContextType | undefined>(undefined);

export const RefreshProvider = ({ children }: { children: ReactNode }) => {
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const triggerRefresh = useCallback(() => {
        setRefreshTrigger(prev => prev + 1);
    }, []);

    const value = useMemo(() => ({ refreshTrigger, triggerRefresh }), [refreshTrigger, triggerRefresh]);

    return (
        <RefreshContext.Provider value={value}>
            {children}
        </RefreshContext.Provider>
    );
};

export const useRefresh = () => {
    const context = useContext(RefreshContext);
    if (!context) throw new Error("useRefresh must be used within a RefreshProvider");
    return context;
};
