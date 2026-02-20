'use client';

import { AppShell } from '@/components/AppShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { useTheme } from 'next-themes';
import { Moon, Sun, Monitor, Shield, Download, Upload, Trash, Database } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { useFinance } from '@/context/FinanceContext';
import { FileImport } from '@/components/FileImport';
import { api } from '@/services/api';
import * as XLSX from 'xlsx';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

function LockSettings() {
    const { isSetup, lock, user, verifyPin } = useAuth();
    const [openPIN, setOpenPIN] = useState(false);
    const [pin, setPin] = useState('');
    const [error, setError] = useState(false);

    const handleToggle = () => {
        if (!isSetup) {
            lock(); // Triggers the lock screen in setup mode
        } else {
            setOpenPIN(true);
            setPin('');
            setError(false);
        }
    };

    const handleDisable = async () => {
        const isValid = await verifyPin(pin);
        if (!isValid) {
            setError(true);
            toast.error("Incorrect PIN");
            return;
        }

        const identifier = user?.email || user?.name || 'default_user';
        const pinKey = `lifeline_pin_${identifier}`;
        const bioKey = `lifeline_bio_${identifier}`;

        localStorage.removeItem(pinKey);
        localStorage.removeItem(bioKey);

        // Legacy cleanup just in case
        if (pinKey !== 'lifeline_pin_hash') localStorage.removeItem('lifeline_pin_hash');

        toast.success("App Lock disabled");
        setTimeout(() => location.reload(), 500);
    };

    return (
        <>
            <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground mr-2">
                    {isSetup ? 'Enabled' : 'Disabled'}
                </span>
                <Switch
                    checked={isSetup}
                    onCheckedChange={handleToggle}
                />
            </div>

            <ConfirmDialog
                open={openPIN}
                onOpenChange={setOpenPIN}
                title="Verify PIN to Disable"
                description="Please enter your current PIN to disable the App Lock security."
                onConfirm={handleDisable}
                confirmText="Verify & Disable"
            >
                <div className="pt-4">
                    <Input
                        type="password"
                        placeholder="Enter 4-6 digit PIN"
                        value={pin}
                        onChange={(e) => {
                            setPin(e.target.value);
                            setError(false);
                        }}
                        className={cn("text-center text-2xl tracking-[1em]", error && "border-rose-500")}
                        maxLength={6}
                        autoFocus
                    />
                </div>
            </ConfirmDialog>
        </>
    );
}

export default function SettingsPage() {
    const { setTheme, theme } = useTheme();
    const {
        transactions, recurringRules, budgets, goals, debts,
        customCategories, privacyMode, setPrivacyMode,
        refreshData
    } = useFinance();


    const [confirmAction, setConfirmAction] = useState<{
        title: string;
        description: string;
        onConfirm: () => void;
        variant?: 'default' | 'destructive';
    } | null>(null);

    const handleExport = () => {
        const data = {
            transactions,
            recurringRules,
            budgets,
            goals,
            debts,
            customCategories,
            version: '1.0',
            exportedAt: new Date().toISOString()
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `lifeline_backup_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success("Backup exported successfully");
    };

    const handleExportCSV = () => {
        if (!transactions.length) {
            toast.error("No transactions to export");
            return;
        }

        const headers = ["Date", "Description", "Amount", "Category", "Type", "Notes"];
        const rows = transactions.map(t => [
            t.date,
            `"${t.description.replace(/"/g, '""')}"`,
            t.amount,
            t.category,
            t.type,
            `"${(t.notes || '').replace(/"/g, '""')}"`
        ]);

        const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `lifeline_transactions_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success("CSV exported successfully");
    };

    const handleExportExcel = () => {
        if (!transactions.length) {
            toast.error("No transactions to export");
            return;
        }

        const data = transactions.map(t => ({
            Date: t.date,
            Description: t.description,
            Amount: t.amount,
            Category: t.category,
            Type: t.type,
            Notes: t.notes || ''
        }));

        const worksheet = XLSX.utils.json_to_sheet(data);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Transactions");
        XLSX.writeFile(workbook, `lifeline_transactions_${new Date().toISOString().split('T')[0]}.xlsx`);
        toast.success("Excel exported successfully");
    };

    const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (evt) => {
            try {
                const data = JSON.parse(evt.target?.result as string);
                setConfirmAction({
                    title: "Restore Backup",
                    description: `Are you sure you want to restore from this backup dated ${data.exportedAt}? Current data will be merged.`,
                    onConfirm: async () => {
                        await api.system.restore(data);
                        toast.success("Restore complete!");
                        refreshData();
                    }
                });
            } catch {
                toast.error("Failed to parse backup file");
            }
        };
        reader.readAsText(file);
    };

    const handleWipe = async () => {
        setConfirmAction({
            title: "Reset Dashboard",
            description: "This will hide all your data from the dashboard. Your records are not permanently deleted — they remain safely in the database and can be restored. Continue?",
            variant: "destructive",
            onConfirm: async () => {
                await api.system.wipe();
                toast.success("Dashboard reset. Your data is safely archived.");
                setTimeout(() => window.location.reload(), 800);
            }
        });
    };

    return (
        <AppShell>
            <div className="space-y-6 animate-in fade-in duration-500 max-w-4xl mx-auto pb-8">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
                    <p className="text-muted-foreground">Manage your preferences and data.</p>
                </div>

                <div className="space-y-6">
                    {/* Appearance */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Monitor size={20} /> Appearance</CardTitle>
                            <CardDescription>Customize how the app looks.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between">
                                <Label className="flex flex-col gap-1">
                                    <span>Theme</span>
                                    <span className="font-normal text-xs text-muted-foreground">Select your preferred theme.</span>
                                </Label>
                                <div className="flex bg-muted p-1 rounded-lg">
                                    <Button
                                        variant={theme === 'light' ? 'default' : 'ghost'}
                                        size="sm"
                                        onClick={() => setTheme('light')}
                                        className="h-8 w-8 p-0"
                                    >
                                        <Sun size={14} />
                                    </Button>
                                    <Button
                                        variant={theme === 'dark' ? 'default' : 'ghost'}
                                        size="sm"
                                        onClick={() => setTheme('dark')}
                                        className="h-8 w-8 p-0"
                                    >
                                        <Moon size={14} />
                                    </Button>
                                    <Button
                                        variant={theme === 'system' ? 'default' : 'ghost'}
                                        size="sm"
                                        onClick={() => setTheme('system')}
                                        className="h-8 w-8 p-0"
                                    >
                                        <Monitor size={14} />
                                    </Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Privacy & Security */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Shield size={20} /> Privacy & Security</CardTitle>
                            <CardDescription>Manage your data visibility and locks.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="flex items-center justify-between">
                                <Label className="flex flex-col gap-1" htmlFor="privacy-mode">
                                    <span>Privacy Mode</span>
                                    <span className="font-normal text-xs text-muted-foreground">Blur sensitive financial amounts across the app.</span>
                                </Label>
                                <Switch
                                    id="privacy-mode"
                                    checked={privacyMode}
                                    onCheckedChange={setPrivacyMode}
                                />
                            </div>
                            <Separator />
                            <div className="flex items-center justify-between">
                                <Label className="flex flex-col gap-1">
                                    <span>App Lock</span>
                                    <span className="font-normal text-xs text-muted-foreground">Require PIN/Biometrics to access the app.</span>
                                </Label>
                                <LockSettings />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Data Management */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Database size={20} /> Data Management</CardTitle>
                            <CardDescription>Securely backup or restore your financial records.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Export Section */}
                                <div className="p-4 rounded-2xl border bg-muted/30 flex flex-col justify-between gap-4">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2 text-sm font-semibold">
                                            <Download size={16} className="text-primary" />
                                            <span>Export Data</span>
                                        </div>
                                        <p className="text-xs text-muted-foreground">Download your records in JSON, CSV, or Excel format.</p>
                                    </div>
                                    <div className="grid grid-cols-1 gap-2 mt-2">
                                        <Button onClick={handleExport} variant="outline" size="sm" className="w-full bg-background">
                                            JSON Backup
                                        </Button>
                                        <div className="flex gap-2">
                                            <Button onClick={handleExportCSV} variant="outline" size="sm" className="flex-1 bg-background">
                                                CSV
                                            </Button>
                                            <Button onClick={handleExportExcel} variant="outline" size="sm" className="flex-1 bg-background">
                                                Excel
                                            </Button>
                                        </div>
                                    </div>
                                </div>

                                {/* Import Section */}
                                <div className="p-4 rounded-2xl border bg-muted/30 flex flex-col justify-between gap-4">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2 text-sm font-semibold">
                                            <Upload size={16} className="text-primary" />
                                            <span>Import Records</span>
                                        </div>
                                        <p className="text-xs text-muted-foreground">Restore from JSON or use AI to import from CSV/XLSX.</p>
                                    </div>
                                    <div className="flex gap-2 mt-2">
                                        <div className="flex-1">
                                            <Label htmlFor="restore-json" className="cursor-pointer">
                                                <Input
                                                    type="file"
                                                    id="restore-json"
                                                    name="restore-json"
                                                    className="hidden"
                                                    accept=".json"
                                                    onChange={handleRestore}
                                                />
                                                <div className="inline-flex items-center justify-center rounded-md text-xs font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 w-full">
                                                    JSON
                                                </div>
                                            </Label>
                                        </div>
                                        <div className="flex-1">
                                            <FileImport variant="compact" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="p-4 rounded-2xl border border-rose-100 bg-rose-50/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2 text-sm font-semibold text-rose-700">
                                        <Trash size={16} />
                                        <span>Danger Zone</span>
                                    </div>
                                    <p className="text-xs text-rose-600/70">Wipe all transactions and local settings. This action is irreversible.</p>
                                </div>
                                <Button variant="destructive" size="sm" onClick={handleWipe} className="bg-rose-600 hover:bg-rose-700">
                                    Reset All Data
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            <ConfirmDialog
                open={!!confirmAction}
                onOpenChange={(open) => !open && setConfirmAction(null)}
                title={confirmAction?.title || ''}
                description={confirmAction?.description || ''}
                onConfirm={confirmAction?.onConfirm || (() => { })}
                variant={confirmAction?.variant}
            />
        </AppShell>
    );
}
