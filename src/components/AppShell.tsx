'use client';

import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { TransactionForm } from '@/components/TransactionForm';
import { useFinance } from '@/context/FinanceContext';
import { Settings, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';

export function AppShell({ children }: { children: React.ReactNode }) {
    const [isTxModalOpen, setIsTxModalOpen] = useState(false);
    const { privacyMode, setPrivacyMode } = useFinance();

    return (
        <div className={`min-h-screen bg-background text-foreground pb-24 md:pb-0 md:pl-64 transition-colors duration-300 ${privacyMode ? 'privacy-mode' : ''}`}>
            <Sidebar onAddTransaction={() => setIsTxModalOpen(true)} />

            {/* Mobile Sticky Header */}
            <div className="md:hidden sticky top-0 z-30 w-full bg-background/80 backdrop-blur-xl border-b px-6 h-16 flex items-center justify-between transition-all duration-300">
                <div className="flex items-center gap-2">
                    <Image src="/logo.svg" alt="Lifeline Logo" width={24} height={24} className="dark:invert" />
                    <span className="text-lg font-bold tracking-tight">Lifeline</span>
                </div>
                <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setPrivacyMode(!privacyMode)} className="h-9 w-9">
                        {privacyMode ? <EyeOff size={18} /> : <Eye size={18} />}
                    </Button>
                    <ThemeToggle />
                    <Link href="/settings" className="p-2 text-muted-foreground hover:text-primary transition-colors">
                        <Settings size={22} />
                    </Link>
                </div>
            </div>

            <main className="max-w-7xl mx-auto p-4 md:p-8">
                {children}
            </main>

            {isTxModalOpen && (
                <TransactionForm
                    open={isTxModalOpen}
                    onOpenChange={setIsTxModalOpen}
                />
            )}
        </div>
    );
}
