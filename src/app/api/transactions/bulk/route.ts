import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Transaction from '@/models/Transaction';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { transactionSchema } from '@/lib/validations';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
    await dbConnect();
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
        const body = await req.json();

        // Expecting an array of transactions
        const bulkSchema = z.array(transactionSchema);
        const validation = bulkSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json({
                error: 'Invalid input array',
                details: validation.error.format()
            }, { status: 400 });
        }

        const transactionsData = validation.data.map((tx: any) => ({
            ...tx,
            userId: session.user.id
        }));

        // Use insertMany for efficient bulk insertion
        const results = await Transaction.insertMany(transactionsData);

        return NextResponse.json({
            message: `Successfully imported ${results.length} transactions`,
            count: results.length
        });
    } catch (error) {
        console.error("Bulk Transaction API Error:", error);
        return NextResponse.json({ error: 'Failed to process bulk transactions' }, { status: 500 });
    }
}
