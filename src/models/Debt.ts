import mongoose, { Schema, Document } from 'mongoose';

export interface IDebt extends Document {
    userId: mongoose.Types.ObjectId;
    name: string;
    totalAmount: number;
    paidAmount: number;
    type: 'I_OWE' | 'OWES_ME';
    dueDate?: string;
    interestRate?: number;
    notes?: string;
    isPaidOff: boolean;
    isDeleted: boolean;
}

const DebtSchema: Schema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    totalAmount: { type: Number, required: true },
    paidAmount: { type: Number, default: 0 },
    type: { type: String, enum: ['I_OWE', 'OWES_ME'], required: true, default: 'OWES_ME' },
    dueDate: { type: String },
    interestRate: { type: Number },
    notes: { type: String },
    isPaidOff: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
}, { timestamps: true });

DebtSchema.index({ userId: 1, isDeleted: 1 });

export default mongoose.models.Debt || mongoose.model<IDebt>('Debt', DebtSchema);
