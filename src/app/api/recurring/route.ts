import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import RecurringTransaction from '@/models/RecurringTransaction';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
    await dbConnect();
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
        const rules = await RecurringTransaction.find({ userId: session.user.id, isDeleted: { $ne: true } });
        const formatted = rules.map(doc => ({
            ...doc.toObject(),
            id: doc._id.toString(),
        }));
        return NextResponse.json(formatted);
    } catch {
        return NextResponse.json({ error: 'Failed to fetch recurring rules' }, { status: 500 });
    }
}

import { recurringTransactionSchema } from '@/lib/validations';
import { addDays, addWeeks, addMonths, addYears } from 'date-fns';

export async function POST(req: Request) {
    await dbConnect();
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
        const body = await req.json();
        const validation = recurringTransactionSchema.safeParse(body);
        if (!validation.success) {
            return NextResponse.json({ error: 'Invalid input', details: validation.error.format() }, { status: 400 });
        }

        // Fix: Calculate nextDueDate based on frequency
        // User requested that "Next Due" should be calculated by frequency, implying the first occurrence 
        // is one period AFTER the start date (or the start date is the anchor).
        const startDate = new Date(validation.data.startDate);
        let nextDueDate = new Date(startDate);

        switch (validation.data.frequency) {
            case 'daily': nextDueDate = addDays(startDate, 1); break;
            case 'weekly': nextDueDate = addWeeks(startDate, 1); break;
            case 'monthly': nextDueDate = addMonths(startDate, 1); break;
            case 'yearly': nextDueDate = addYears(startDate, 1); break;
        }

        const rule = await RecurringTransaction.create({
            ...validation.data,
            startDate: startDate,
            nextDueDate: nextDueDate,
            userId: session.user.id
        });
        return NextResponse.json({ ...rule.toObject(), id: rule._id.toString() });
    } catch {
        return NextResponse.json({ error: 'Failed to create recurring rule' }, { status: 500 });
    }
}

export async function PUT(req: Request) {
    await dbConnect();
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });

    try {
        const body = await req.json();
        const validation = recurringTransactionSchema.partial().safeParse(body);
        if (!validation.success) {
            return NextResponse.json({ error: 'Invalid input', details: validation.error.format() }, { status: 400 });
        }

        const rule = await RecurringTransaction.findOneAndUpdate(
            { _id: id, userId: session.user.id },
            validation.data,
            { returnDocument: 'after' }
        );
        if (!rule) return NextResponse.json({ error: 'Rule not found or unauthorized' }, { status: 404 });
        return NextResponse.json({ ...rule.toObject(), id: rule._id.toString() });
    } catch {
        return NextResponse.json({ error: 'Failed to update rule' }, { status: 500 });
    }
}

export async function DELETE(req: Request) {
    await dbConnect();
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });

    try {
        const rule = await RecurringTransaction.findOneAndUpdate(
            { _id: id, userId: session.user.id },
            { isDeleted: true },
            { returnDocument: 'after' }
        );
        if (!rule) return NextResponse.json({ error: 'Rule not found or unauthorized' }, { status: 404 });
        return NextResponse.json({ message: 'Deleted successfully' });
    } catch {
        return NextResponse.json({ error: 'Failed to delete rule' }, { status: 500 });
    }
}
