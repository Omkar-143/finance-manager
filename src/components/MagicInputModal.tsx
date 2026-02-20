import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Sparkles, Loader2, Image as ImageIcon, Check, ArrowLeft, X } from 'lucide-react';
import { api } from '@/services/api';
import { toast } from 'sonner';
import { Transaction } from '@/types';
import { cn, formatCurrency } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';

interface MagicInputModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess: (transactions: Omit<Transaction, 'id'>[]) => void;
}

export function MagicInputModal({ open, onOpenChange, onSuccess }: MagicInputModalProps) {
    const [text, setText] = useState('');
    const [loading, setLoading] = useState(false);
    const [imageBase64, setImageBase64] = useState<string | undefined>(undefined);
    const [previewData, setPreviewData] = useState<Omit<Transaction, 'id'>[] | null>(null);

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (evt) => {
            setImageBase64(evt.target?.result as string);
            toast.info("Image attached successfully");
        };
        reader.readAsDataURL(file);
    };

    const handleProcess = async () => {
        if (!text.trim() && !imageBase64) return;
        setLoading(true);
        try {
            const result = await api.ai.magic(text, imageBase64);
            if (result && result.transactions) {
                const mapped: Omit<Transaction, 'id'>[] = result.transactions.map(t => ({
                    ...t,
                    description: t.description || 'Magic Transaction',
                    notes: t.notes || 'AI Generated'
                }));
                setPreviewData(mapped);
            }
        } catch (error) {
            console.error(error);
            const message = error instanceof Error ? error.message : 'Failed to process input.';
            toast.error(message, {
                description: 'Try clearer text or a higher-quality image.',
                duration: 6000,
            });
        } finally {
            setLoading(false);
        }
    };

    const handleConfirm = () => {
        if (previewData) {
            onSuccess(previewData);
            toast.success(`Generated ${previewData.length} transaction(s)!`);
            handleClose();
        }
    };

    const handleClose = () => {
        setText('');
        setImageBase64(undefined);
        setPreviewData(null);
        onOpenChange(false);
    };

    const removePreviewItem = (index: number) => {
        if (!previewData) return;
        const newData = [...previewData];
        newData.splice(index, 1);
        if (newData.length === 0) {
            setPreviewData(null); // Go back to input if empty
        } else {
            setPreviewData(newData);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(val) => !val && handleClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Sparkles className="text-primary" size={20} />
                        {previewData ? 'Review Transactions' : 'Magic Input'}
                    </DialogTitle>
                    <div className="sr-only">Magic Input Interface</div>
                </DialogHeader>

                {previewData ? (
                    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-5">
                        <p className="text-sm text-muted-foreground">
                            I found <strong>{previewData.length}</strong> transaction{previewData.length > 1 && 's'}.
                            Please review before adding.
                        </p>

                        <ScrollArea className="h-[250px] pr-4 -mr-4">
                            <div className="space-y-3">
                                {previewData.map((t, i) => (
                                    <div key={i} className="flex flex-col p-3 bg-muted/40 rounded-lg border relative group">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => removePreviewItem(i)}
                                            className="absolute top-2 right-2 h-6 w-6 text-muted-foreground hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            <X size={14} />
                                        </Button>
                                        <div className="flex justify-between items-start mb-1">
                                            <span className="font-semibold text-sm">{t.description}</span>
                                            <span className={cn(
                                                "font-mono font-bold text-sm",
                                                t.type === 'INCOME' ? "text-emerald-600" : "text-rose-600"
                                            )}>
                                                {t.type === 'INCOME' ? '+' : '-'}{formatCurrency(t.amount)}
                                            </span>
                                        </div>
                                        <div className="flex gap-2 text-xs text-muted-foreground">
                                            <Badge variant="outline" className="text-[10px] py-0 px-1.5 h-auto font-normal">
                                                {t.category}
                                            </Badge>
                                            <span>{t.date}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </ScrollArea>

                        <DialogFooter className="flex gap-2 sm:justify-between">
                            <Button variant="outline" onClick={() => setPreviewData(null)} size="sm">
                                <ArrowLeft size={16} className="mr-2" /> Back
                            </Button>
                            <Button onClick={handleConfirm} size="sm" className="bg-emerald-600 hover:bg-emerald-700">
                                <Check size={16} className="mr-2" /> Confirm All
                            </Button>
                        </DialogFooter>
                    </div>
                ) : (
                    <div className="space-y-4 py-2">
                        <p className="text-sm text-muted-foreground">
                            Paste a receipt text, SMS, or describe your spending. AI will categorize it for you.
                        </p>
                        <Textarea
                            placeholder="e.g. Paid 300 for coffee and 1000 for groceries at D-Mart yesterday."
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            className="min-h-[150px] resize-none"
                            id="magic-input-text"
                            name="magicInputText"
                        />
                        <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                                <Label htmlFor="receipt-image">
                                    <Input
                                        type="file"
                                        id="receipt-image"
                                        className="hidden"
                                        accept="image/*"
                                        capture="environment"
                                        onChange={handleImageUpload}
                                    />
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        asChild
                                        className={cn(
                                            "cursor-pointer",
                                            imageBase64 && "bg-emerald-500 hover:bg-emerald-600 border-emerald-500"
                                        )}
                                    >
                                        <div>
                                            <ImageIcon size={18} className={imageBase64 ? "text-white" : "text-muted-foreground"} />
                                        </div>
                                    </Button>
                                </Label>
                                {imageBase64 && (
                                    <span className="text-xs font-medium text-emerald-600 flex items-center gap-1">
                                        <Sparkles size={12} /> Image Ready
                                    </span>
                                )}
                            </div>
                            <div className="flex gap-2">
                                <Button variant="ghost" onClick={handleClose}>Cancel</Button>
                                <Button onClick={handleProcess} disabled={loading || (!text && !imageBase64)}>
                                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                                    {loading ? 'Processing...' : 'Magic Analysis'}
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
