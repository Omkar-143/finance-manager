import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Transaction from '@/models/Transaction';
import Budget from '@/models/Budget';
import Category from '@/models/Category';
import Debt from '@/models/Debt';
import RecurringTransaction from '@/models/RecurringTransaction';
import SavingsGoal from '@/models/SavingsGoal';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

import { backupSchema } from '@/lib/validations';

export async function POST(req: Request) {
    await dbConnect();
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const userId = session.user.id;

    try {
        const data = await req.json();

        // Validate backup file structure
        const validation = backupSchema.safeParse(data);
        if (!validation.success) {
            return NextResponse.json({ error: 'Invalid backup file', details: validation.error.format() }, { status: 400 });
        }

        const results: Record<string, number> = {};

        const validData = validation.data;

        const collections = [
            { name: 'transactions', model: Transaction, data: validData.transactions },
            { name: 'budgets', model: Budget, data: validData.budgets },
            { name: 'customCategories', model: Category, data: validData.customCategories },
            { name: 'debts', model: Debt, data: validData.debts },
            { name: 'recurringRules', model: RecurringTransaction, data: validData.recurringRules },
            { name: 'goals', model: SavingsGoal, data: validData.goals },
        ];

        for (const col of collections) {
            if (col.data && col.data.length > 0) {
                const ops = col.data.map((item: Record<string, unknown>) => {
                    const cleanItem: Record<string, unknown> = { ...item };
                    delete cleanItem._id;
                    delete cleanItem.createdAt;
                    delete cleanItem.updatedAt;
                    delete cleanItem.userId;
                    return {
                        updateOne: {
                            filter: { id: item.id || item._id, userId },
                            update: { $set: { ...cleanItem, userId } },
                            upsert: true
                        }
                    };
                });
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const res = await (col.model as any).bulkWrite(ops);
                results[col.name] = res.upsertedCount + res.modifiedCount;
            }
        }

        return NextResponse.json({ message: 'Bulk restore successful', results });
    } catch (error) {
        console.error('Restore Error:', error);
        const message = error instanceof Error ? error.message : 'Internal Server Error';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
