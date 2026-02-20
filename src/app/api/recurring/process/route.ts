import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { processRecurringTransactions } from '@/services/recurringService';

export const dynamic = 'force-dynamic';

export async function POST() {
    await dbConnect();
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
        const userId = session.user.id;
        const result = await processRecurringTransactions(userId);

        return NextResponse.json({
            message: 'Recurring transactions processed',
            ...result
        });
    } catch (error) {
        console.error("Recurring Process Error:", error);
        return NextResponse.json({ error: 'Failed to process recurring rules' }, { status: 500 });
    }
}
