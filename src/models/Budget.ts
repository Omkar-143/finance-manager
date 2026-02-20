import mongoose, { Schema, Document } from 'mongoose';

export interface IBudget extends Document {
    userId: mongoose.Types.ObjectId;
    categoryId: string; // e.g., 'Food'
    limit: number;
    period: 'MONTHLY' | 'YEARLY';
    isDeleted: boolean;
}

const BudgetSchema: Schema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    categoryId: { type: String, required: true },
    limit: { type: Number, required: true },
    period: { type: String, enum: ['MONTHLY', 'YEARLY'], default: 'MONTHLY' },
    isDeleted: { type: Boolean, default: false },
}, { timestamps: true });

BudgetSchema.index({ userId: 1, isDeleted: 1 });
BudgetSchema.index({ userId: 1, categoryId: 1 }, { unique: true });

export default mongoose.models.Budget || mongoose.model<IBudget>('Budget', BudgetSchema);
