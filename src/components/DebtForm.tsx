'use client';

import React, { useEffect, useState } from 'react';
import { Debt } from '@/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { useFinance } from '@/context/FinanceContext';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

interface DebtFormProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialData?: Debt;
}

export function DebtForm({ open, onOpenChange, initialData }: DebtFormProps) {
    const { addDebt, updateDebt } = useFinance();
    const [name, setName] = useState('');
    const [totalAmount, setTotalAmount] = useState('');
    const [type, setType] = useState<'OWES_ME' | 'I_OWE'>('OWES_ME');
    const [dueDate, setDueDate] = useState('');
    const [notes, setNotes] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!open) return;

        if (initialData) {
            setName(initialData.name);
            setTotalAmount(initialData.totalAmount.toString());
            setType(initialData.type as 'OWES_ME' | 'I_OWE');
            setDueDate(initialData.dueDate || '');
            setNotes(initialData.notes || '');
        } else {
            setName('');
            setTotalAmount('');
            setType('OWES_ME');
            setDueDate('');
            setNotes('');
        }
    }, [initialData, open]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name || !totalAmount) {
            toast.error("Please fill in all required fields");
            return;
        }

        setLoading(true);
        try {
            if (initialData) {
                await updateDebt(initialData.id, {
                    name,
                    totalAmount: Number(totalAmount),
                    type,
                    dueDate,
                    notes
                });
            } else {
                await addDebt({
                    name,
                    totalAmount: Number(totalAmount),
                    paidAmount: 0,
                    type,
                    dueDate,
                    notes,
                    isPaidOff: false
                });
            }
            toast.success(initialData ? "Record updated" : "Debt record added");
            onOpenChange(false);
        } catch (error) {
            console.error(error);
            toast.error("Failed to save record");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
                <DialogHeader>
                    <DialogTitle>{initialData ? 'Edit Record' : 'Add Debt Record'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <Button
                            type="button"
                            variant={type === 'OWES_ME' ? 'default' : 'outline'}
                            className={cn(
                                "h-auto py-3 px-4 flex flex-col items-center justify-center gap-1",
                                type === 'OWES_ME' ? "bg-emerald-600 hover:bg-emerald-700" : "hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200"
                            )}
                            onClick={() => setType('OWES_ME')}
                        >
                            <span className="font-bold">I Lent</span>
                            <span className="text-[10px] opacity-70 font-normal">Someone owes me</span>
                        </Button>
                        <Button
                            type="button"
                            variant={type === 'I_OWE' ? 'default' : 'outline'}
                            className={cn(
                                "h-auto py-3 px-4 flex flex-col items-center justify-center gap-1",
                                type === 'I_OWE' ? "bg-rose-600 hover:bg-rose-700" : "hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
                            )}
                            onClick={() => setType('I_OWE')}
                        >
                            <span className="font-bold">I Borrowed</span>
                            <span className="text-[10px] opacity-70 font-normal">I owe someone</span>
                        </Button>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="person-name">Person Name</Label>
                        <Input
                            id="person-name"
                            name="personName"
                            autoComplete="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={type === 'OWES_ME' ? "e.g. John Doe (borrower)" : "e.g. Jane Smith (lender)"}
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="debt-amount">Amount (₹)</Label>
                        <Input
                            id="debt-amount"
                            name="totalAmount"
                            type="number"
                            value={totalAmount}
                            onChange={(e) => setTotalAmount(e.target.value)}
                            placeholder="e.g. 1000"
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="debt-due-date">Due Date (Optional)</Label>
                        <Input
                            id="debt-due-date"
                            name="dueDate"
                            type="date"
                            value={dueDate}
                            onChange={(e) => setDueDate(e.target.value)}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="debt-notes">Notes (Optional)</Label>
                        <Textarea
                            id="debt-notes"
                            name="notes"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="e.g. Lent for dinner bill split..."
                            className="resize-none"
                        />
                    </div>

                    <DialogFooter>
                        <Button type="submit" className="w-full" disabled={loading}>
                            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                            Save Record
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
