import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Transaction from '@/models/Transaction';
import Budget from '@/models/Budget';
import Category from '@/models/Category';
import Debt from '@/models/Debt';
import SavingsGoal from '@/models/SavingsGoal';
import RecurringTransaction from '@/models/RecurringTransaction';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function POST() {
    await dbConnect();
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const userId = session.user.id;

    try {
        // Soft Wipe: Mark all user's records as isDeleted: true
        await Promise.all([
            Transaction.updateMany({ userId }, { isDeleted: true }),
            Budget.updateMany({ userId }, { isDeleted: true }),
            Category.updateMany({ userId }, { isDeleted: true }),
            Debt.updateMany({ userId }, { isDeleted: true }),
            SavingsGoal.updateMany({ userId }, { isDeleted: true }),
            RecurringTransaction.updateMany({ userId }, { isDeleted: true }),
        ]);

        return NextResponse.json({ message: 'User data soft-wiped successfully' });
    } catch (error) {
        console.error("Wipe Error:", error);
        return NextResponse.json({ error: 'Failed to wipe data' }, { status: 500 });
    }
}
