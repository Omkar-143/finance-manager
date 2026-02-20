import mongoose, { Schema, Document } from 'mongoose';

export interface IRecurringTransaction extends Document {
    userId: mongoose.Schema.Types.ObjectId;
    amount: number;
    category: string;
    description: string;
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
    startDate: Date;
    nextDueDate: Date;
    lastProcessed?: Date;
    active: boolean;
    type: 'INCOME' | 'EXPENSE';
    isDeleted?: boolean;
}

const RecurringTransactionSchema: Schema = new Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true },
    category: { type: String, required: true },
    description: { type: String, required: true },
    frequency: { type: String, enum: ['daily', 'weekly', 'monthly', 'yearly'], required: true },
    startDate: { type: Date, required: true },
    nextDueDate: { type: Date, required: true },
    lastProcessed: { type: Date },
    active: { type: Boolean, default: true },
    type: { type: String, enum: ['INCOME', 'EXPENSE'], required: true },
    isDeleted: { type: Boolean, default: false },
}, { timestamps: true });

RecurringTransactionSchema.index({ userId: 1, isDeleted: 1 });

export default mongoose.models.RecurringTransaction || mongoose.model<IRecurringTransaction>('RecurringTransaction', RecurringTransactionSchema);
