'use client';

import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { SessionProvider } from 'next-auth/react';
import { FinanceProvider, useFinance } from "@/context/FinanceContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { SWRConfig } from 'swr';
import { api } from "@/services/api";
import { AppLock } from "@/components/AppLock";
import { Toaster } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";
import { usePathname } from 'next/navigation';

function LockWrapper({ children }: { children: React.ReactNode }) {
    const { isLocked, unlock, status } = useAuth();
    const { privacyMode } = useFinance();
    const pathname = usePathname();

    const isPublicPath = ['/login', '/register'].includes(pathname);
    const showLock = isLocked && !isPublicPath && status === 'authenticated';

    if (status === 'loading') {
        return (
            <div className="h-screen w-screen bg-background flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className={cn("min-h-screen relative", privacyMode ? "privacy-mode" : "")}>
            {children}
            {showLock && (
                <div className="fixed inset-0 z-200">
                    <AppLock isLocked={true} onUnlock={unlock} />
                </div>
            )}
            <Toaster position="top-center" richColors />
        </div>
    );
}

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <SessionProvider>
            <SWRConfig value={{ fetcher: api.swrFetcher, revalidateOnFocus: false }}>
                <NextThemesProvider
                    attribute="class"
                    defaultTheme="system"
                    enableSystem
                    disableTransitionOnChange
                >
                    <AuthProvider>
                        <FinanceProvider>
                            <LockWrapper>
                                {children}
                            </LockWrapper>
                        </FinanceProvider>
                    </AuthProvider>
                </NextThemesProvider>
            </SWRConfig>
        </SessionProvider>
    );
}
