'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, History, PieChart, Settings, PlusCircle, Users, Calendar, Layers, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useFinance } from '@/context/FinanceContext';
import { Eye, EyeOff } from 'lucide-react';
import Image from 'next/image';

interface SidebarProps {
    onAddTransaction: () => void;
}

export function Sidebar({ onAddTransaction }: SidebarProps) {
    const pathname = usePathname();
    const { logout, user } = useAuth();
    const { privacyMode, setPrivacyMode } = useFinance();

    const navItems = [
        { label: 'Dashboard', icon: LayoutDashboard, path: '/' },
        { label: 'Planner', icon: Calendar, path: '/calendar' },
        { label: 'Timeline', icon: History, path: '/timeline' },
        { label: 'Debts', icon: Users, path: '/debts' },
        { label: 'Analytics', icon: PieChart, path: '/analytics' },
        { label: 'Management', icon: Layers, path: '/management' },
        { label: 'Settings', icon: Settings, path: '/settings' },
    ];

    return (
        <>
            {/* Desktop Sidebar */}
            <aside className="fixed inset-y-0 left-0 w-64 bg-background border-r hidden md:flex flex-col z-20">
                <div className="h-16 flex items-center justify-between px-4 border-b">
                    <div className="flex items-center gap-2">
                        <Image src="/logo.svg" alt="Lifeline Logo" width={24} height={24} className="dark:invert" />
                        <span className="text-lg font-bold tracking-tight">Lifeline</span>
                    </div>
                    <div className="flex items-center">
                        <Button variant="ghost" size="icon" onClick={() => setPrivacyMode(!privacyMode)} className="h-9 w-9">
                            {privacyMode ? <EyeOff size={18} /> : <Eye size={18} />}
                        </Button>
                        <ThemeToggle />
                    </div>
                </div>

                <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                    {navItems.map((item) => (
                        <Link
                            key={item.path}
                            href={item.path}
                            className={cn(
                                "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all",
                                pathname === item.path
                                    ? "bg-primary/10 text-primary font-medium"
                                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                            )}
                        >
                            <item.icon size={20} />
                            {item.label}
                        </Link>
                    ))}
                </nav>

                <div className="p-4 space-y-4 border-t">
                    <Button onClick={onAddTransaction} className="w-full gap-2 shadow-sm" size="lg">
                        <PlusCircle size={18} />
                        Add Transaction
                    </Button>

                    {user && (
                        <div className="flex items-center justify-between p-2 rounded-xl bg-muted/50 border">
                            <div className="flex items-center gap-3 overflow-hidden">
                                <Avatar className="h-8 w-8 border">
                                    <AvatarImage src={user.image || undefined} />
                                    <AvatarFallback className="bg-primary/20 text-primary text-xs">
                                        {user.name?.split(' ').map((n: string) => n[0]).join('')}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="flex flex-col overflow-hidden">
                                    <span className="text-sm font-semibold truncate">{user.name}</span>
                                    <span className="text-[10px] text-muted-foreground truncate">{user.email}</span>
                                </div>
                            </div>
                            <Button variant="ghost" size="icon" onClick={logout} className="h-8 w-8 text-muted-foreground hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30">
                                <LogOut size={16} />
                            </Button>
                        </div>
                    )}
                </div>
            </aside>

            {/* Mobile Bottom Nav */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-background/80 backdrop-blur-xl border-t z-50 px-2 py-1 safe-area-pb">
                <div className="flex justify-around items-center h-16 relative">
                    {navItems.filter(i => i.path !== '/settings' && i.path !== '/debts' && i.path !== '/timeline').map((item, index) => {
                        const isActive = pathname === item.path;
                        return (
                            <React.Fragment key={item.path}>
                                {/* Spacer for FAB in the middle (after 2nd item) */}
                                {index === 2 && <div className="w-14" />}

                                <Link
                                    href={item.path}
                                    className={cn(
                                        "flex flex-col items-center justify-center w-16 h-full space-y-1 transition-all active:scale-90",
                                        isActive ? "text-primary translate-y-[-2px]" : "text-muted-foreground"
                                    )}
                                >
                                    <div className={cn(
                                        "p-1 rounded-xl transition-all",
                                        isActive ? "bg-primary/10 shadow-sm" : ""
                                    )}>
                                        <item.icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                                    </div>
                                    <span className={cn(
                                        "text-[10px] font-semibold transition-all",
                                        isActive ? "opacity-100" : "opacity-70"
                                    )}>{item.label}</span>
                                </Link>
                            </React.Fragment>
                        );
                    })}

                    <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2">
                        <Button
                            onClick={onAddTransaction}
                            className="w-14 h-14 rounded-2xl shadow-xl shadow-primary/30 p-0 flex items-center justify-center bg-primary hover:bg-primary/90 transition-transform active:scale-95 border-4 border-background"
                        >
                            <PlusCircle size={32} strokeWidth={2.5} />
                        </Button>
                    </div>
                </div>
            </nav>
        </>
    );
}
