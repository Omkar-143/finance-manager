import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Budget from '@/models/Budget';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
    await dbConnect();
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
        const budgets = await Budget.find({ userId: session.user.id, isDeleted: { $ne: true } });
        const formatted = budgets.map(doc => ({
            ...doc.toObject(),
            id: doc._id.toString(),
        }));
        return NextResponse.json(formatted);
    } catch {
        return NextResponse.json({ error: 'Failed to fetch budgets' }, { status: 500 });
    }
}

import { budgetSchema } from '@/lib/validations';

export async function POST(req: Request) {
    await dbConnect();
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
        const body = await req.json();

        // Server-side validation
        const validation = budgetSchema.safeParse(body);
        if (!validation.success) {
            return NextResponse.json({ error: 'Invalid input', details: validation.error.format() }, { status: 400 });
        }

        const { categoryId, limit } = validation.data;

        // Validated data usage
        const budget = await Budget.findOneAndUpdate(
            { categoryId, userId: session.user.id },
            { categoryId, limit, userId: session.user.id },
            { returnDocument: 'after', upsert: true }
        );
        return NextResponse.json({ ...budget.toObject(), id: budget._id.toString() });
    } catch {
        return NextResponse.json({ error: 'Failed to save budget' }, { status: 500 });
    }
}
