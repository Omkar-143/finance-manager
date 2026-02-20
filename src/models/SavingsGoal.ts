import mongoose, { Schema, Document } from 'mongoose';

export interface ISavingsGoal extends Document {
    userId: mongoose.Types.ObjectId;
    name: string;
    targetAmount: number;
    currentAmount: number;
    deadline?: string;
    icon?: string;
    color?: string;
    isDeleted: boolean;
}

const SavingsGoalSchema: Schema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    targetAmount: { type: Number, required: true },
    currentAmount: { type: Number, default: 0 },
    deadline: { type: String },
    icon: { type: String },
    color: { type: String },
    isDeleted: { type: Boolean, default: false },
}, { timestamps: true });

SavingsGoalSchema.index({ userId: 1, isDeleted: 1 });

export default mongoose.models.SavingsGoal || mongoose.model<ISavingsGoal>('SavingsGoal', SavingsGoalSchema);
