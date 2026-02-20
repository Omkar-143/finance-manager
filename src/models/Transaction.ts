import mongoose, { Schema, Document } from 'mongoose';

export interface ITransaction extends Document {
    userId: mongoose.Types.ObjectId;
    date: string;
    amount: number;
    type: 'INCOME' | 'EXPENSE';
    category: string;
    description: string;
    notes?: string;
    createdAt: Date;
    updatedAt: Date;
    isDeleted: boolean;
}

const TransactionSchema: Schema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true },
    amount: { type: Number, required: true },
    type: { type: String, enum: ['INCOME', 'EXPENSE', 'ASSET_ADJUSTMENT'], required: true },
    category: { type: String, required: true },
    description: { type: String, required: true },
    notes: { type: String },
    isRecurring: { type: Boolean, default: false },
    recurringRuleId: { type: Schema.Types.ObjectId, ref: 'RecurringTransaction' },
    isDeleted: { type: Boolean, default: false },
}, { timestamps: true });

TransactionSchema.index({ userId: 1, isDeleted: 1 });
TransactionSchema.index({ userId: 1, date: -1 });
TransactionSchema.index({ userId: 1, category: 1, date: -1 });
TransactionSchema.index({ userId: 1, type: 1, date: -1 });

export default mongoose.models.Transaction || mongoose.model<ITransaction>('Transaction', TransactionSchema);
