'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface TimelineNavigatorProps {
    groups: {
        id: string; // e.g. "2024-05"
        label: string; // e.g. "May 2024"
    }[];
    activeId: string | null;
    onScrollTo: (id: string) => void;
}

export function TimelineNavigator({ groups, activeId, onScrollTo }: TimelineNavigatorProps) {
    return (
        <div className="hidden lg:block sticky top-24 w-48 shrink-0 self-start">
            <div className="space-y-4">
                <div className="px-2">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4">Jump To</h3>
                    <div className="space-y-1">
                        {groups.map((group) => {
                            const isActive = activeId === group.id;
                            return (
                                <Button
                                    key={group.id}
                                    variant={isActive ? "secondary" : "ghost"}
                                    onClick={() => onScrollTo(group.id)}
                                    className={cn(
                                        "w-full justify-between px-3 py-2 h-9 text-sm transition-all group",
                                        isActive
                                            ? "bg-primary/10 text-primary font-medium border-primary/20"
                                            : "text-muted-foreground hover:text-foreground"
                                    )}
                                >
                                    <span className="truncate">{group.label}</span>
                                    {isActive && <ChevronRight size={14} className="shrink-0 ml-2" />}
                                </Button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}
