import { NextResponse } from 'next/server';
import { analyzeFinances } from '@/services/aiService';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { limiter } from '@/lib/rate-limit';

export async function POST(req: Request) {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Use central limiter (5 requests per min)
    const isAllowed = await limiter.check(5, session.user.id);
    if (!isAllowed) {
        return NextResponse.json({ error: 'Too many requests. Please try again in a minute.' }, { status: 429 });
    }

    try {
        const { transactions } = await req.json();
        if (!transactions) {
            return NextResponse.json({ error: 'Transactions required' }, { status: 400 });
        }

        const result = await analyzeFinances(transactions);
        return NextResponse.json(result);
    } catch (error) {
        console.error("AI API Error:", error);
        return NextResponse.json({ error: 'Failed to analyze finances' }, { status: 500 });
    }
}
