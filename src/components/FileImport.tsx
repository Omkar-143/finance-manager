'use client';

import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Upload, Check, Loader2 } from 'lucide-react';
import { api } from '@/services/api';
import { toast } from 'sonner';
import { useFinance } from '@/context/FinanceContext';
import { TransactionType } from '@/types';
import { DataTable } from './ui/data-table';
import { cn } from '@/lib/utils';
import { Input } from './ui/input';
import { Label } from '@/components/ui/label';

interface Mapping {
    date: string | null;
    amount: string | null;
    description: string | null;
    category: string | null;
    type: string | null;
}

interface FileImportProps {
    variant?: 'default' | 'compact';
}

export function FileImport({ variant = 'default' }: FileImportProps) {
    const { addTransaction, refreshData } = useFinance();
    type FileRow = Record<string, unknown>; // Use unknown for safer record access

    const [isParsing, setIsParsing] = useState(false);
    const [isMapping, setIsMapping] = useState(false);
    const [mapping, setMapping] = useState<Mapping | null>(null);
    const [previewData, setPreviewData] = useState<FileRow[]>([]);
    const [allData, setAllData] = useState<FileRow[]>([]);
    const [fileName, setFileName] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setFileName(file.name);
        setIsParsing(true);
        setMapping(null);
        setPreviewData([]);

        const reader = new FileReader();
        reader.onload = async (evt) => {
            try {
                const bstr = evt.target?.result;
                const wb = XLSX.read(bstr, { type: 'binary', cellDates: true });
                const wsname = wb.SheetNames[0];
                const ws = wb.Sheets[wsname];
                const data = XLSX.utils.sheet_to_json(ws);

                if (data.length === 0) {
                    toast.error("File is empty");
                    setIsParsing(false);
                    return;
                }

                setAllData(data as FileRow[]);
                setPreviewData((data as FileRow[]).slice(0, 5));

                // Get headers
                const headers = Object.keys(data[0] as object);

                // Request AI Mapping
                setIsMapping(true);
                const aiMapping = await api.ai.mapFile(headers, (data as FileRow[]).slice(0, 3));
                setMapping(aiMapping as unknown as Mapping);
                toast.success("AI suggests column mappings!");

            } catch (err) {
                console.error(err);
                toast.error("Failed to parse file");
            } finally {
                setIsParsing(false);
                setIsMapping(false);
            }
        };
        reader.readAsBinaryString(file);
    };

    const handleImport = async () => {
        if (!mapping || !allData.length) return;

        try {
            const transactionsToImport = allData.map(row => {
                const dateVal = mapping.date ? row[mapping.date] : new Date().toISOString();
                const amountVal = mapping.amount ? parseFloat(String(row[mapping.amount]).replace(/[$,]/g, '')) : 0;
                const descVal = mapping.description ? row[mapping.description] : 'Imported Transaction';
                const catVal = mapping.category ? row[mapping.category] : 'Other';
                const typeVal = mapping.type ? (String(row[mapping.type]).toUpperCase().includes('INC') ? TransactionType.INCOME : TransactionType.EXPENSE) : TransactionType.EXPENSE;

                if (isNaN(amountVal)) return null;

                return {
                    date: new Date(dateVal as string | number | Date).toISOString().split('T')[0],
                    amount: Math.abs(amountVal),
                    description: String(descVal),
                    category: String(catVal),
                    type: typeVal,
                };
            }).filter(tx => tx !== null);

            if (transactionsToImport.length > 0) {
                const result = await api.transactions.bulkCreate(transactionsToImport as any);
                toast.success(result.message || `Successfully imported ${result.count} transactions!`);
                refreshData(); // Ensure UI is in sync
            }

            // Reset
            setMapping(null);
            setFileName(null);
            setAllData([]);
        } catch (err) {
            console.error(err);
            toast.error("Import failed. Please check your data format.");
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-4">
                <Label htmlFor="file-upload" className="cursor-pointer w-full">
                    <Input
                        type="file"
                        id="file-upload"
                        name="file-upload"
                        accept=".csv,.xlsx,.xls"
                        className="hidden"
                        ref={fileInputRef}
                        onChange={handleFileUpload}
                    />
                    <div className={cn(
                        "inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-4 py-2 w-full",
                        variant === 'compact' && "text-xs px-3",
                        (isParsing || isMapping) && "opacity-50 cursor-not-allowed"
                    )}>
                        {isParsing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className={cn("mr-2 h-4 w-4", variant === 'compact' && "h-3 w-3")} />}
                        {fileName ? fileName : (variant === 'compact' ? "CSV / Excel" : "Upload CSV/Excel")}
                    </div>
                </Label>

                {mapping && (
                    <Button onClick={handleImport} size={variant === 'compact' ? 'sm' : 'default'} className="bg-emerald-600 hover:bg-emerald-700 whitespace-nowrap">
                        <Check className="mr-2 h-4 w-4" /> {variant === 'compact' ? 'Confirm' : `Confirm Import (${allData.length})`}
                    </Button>
                )}
            </div>

            {isMapping && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground animate-pulse">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    AI is analyzing abbreviations and mapping columns...
                </div>
            )}

            {mapping && (
                <Card className="border-emerald-100 bg-emerald-50/50">
                    <CardHeader className="py-3">
                        <CardTitle className="text-sm flex items-center gap-2 text-emerald-700">
                            <Check size={16} /> AI Mapping Success
                        </CardTitle>
                        <CardDescription className="text-xs">
                            We&apos;ve matched your file columns to our system.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid grid-cols-2 lg:grid-cols-5 gap-2 pb-3">
                        {Object.entries(mapping).map(([internal, external]) => (
                            <div key={internal} className="flex flex-col p-2 bg-white rounded border border-emerald-100">
                                <span className="text-[10px] font-bold uppercase text-muted-foreground">{internal}</span>
                                <span className="text-xs truncate font-medium">{external || '—'}</span>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            )}

            {previewData.length > 0 && (
                <div className="space-y-2">
                    <h3 className="text-sm font-semibold">Preview (First 5 rows)</h3>
                    <DataTable
                        columns={Object.keys(previewData[0]).map(h => ({
                            accessorKey: h,
                            header: h,
                            cell: ({ row }: { row: { getValue: (k: string) => unknown } }) => <span className="text-xs truncate max-w-[150px]">{String(row.getValue(h))}</span>
                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        })) as any[]}
                        data={previewData}
                    />
                </div>
            )}
        </div>
    );
}
