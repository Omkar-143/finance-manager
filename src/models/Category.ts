import mongoose, { Schema, Document } from 'mongoose';

export interface ICategory extends Document {
    userId: mongoose.Types.ObjectId;
    id: string; // Manual ID from client if needed, or stick to _id
    name: string;
    color: string;
    icon?: string;
    type: 'INCOME' | 'EXPENSE' | 'BOTH';
    isDeleted: boolean;
}

const CategorySchema: Schema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    id: { type: String, required: true },
    name: { type: String, required: true },
    color: { type: String, required: true },
    icon: { type: String },
    type: { type: String, enum: ['INCOME', 'EXPENSE', 'BOTH'], default: 'EXPENSE' },
    isDeleted: { type: Boolean, default: false },
}, { timestamps: true });

CategorySchema.index({ userId: 1, isDeleted: 1 });

export default mongoose.models.Category || mongoose.model<ICategory>('Category', CategorySchema);
