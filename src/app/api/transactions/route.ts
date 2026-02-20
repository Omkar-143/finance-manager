import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Transaction from '@/models/Transaction';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
    await dbConnect();
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const skip = (page - 1) * limit;

    try {
        const [transactions, total] = await Promise.all([
            Transaction.find({
                userId: session.user.id,
                isDeleted: { $ne: true }
            })
                .sort({ date: -1 })
                .skip(skip)
                .limit(limit),
            Transaction.countDocuments({
                userId: session.user.id,
                isDeleted: { $ne: true }
            })
        ]);

        const formatted = transactions.map(doc => ({
            ...doc.toObject(),
            id: doc._id.toString(),
        }));

        return NextResponse.json({
            data: formatted,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch {
        return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 });
    }
}

import { transactionSchema } from '@/lib/validations';

export async function POST(req: Request) {
    await dbConnect();
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
        const body = await req.json();
        const validation = transactionSchema.safeParse(body);
        if (!validation.success) {
            return NextResponse.json({ error: 'Invalid input', details: validation.error.format() }, { status: 400 });
        }

        const transaction = await Transaction.create({
            ...validation.data,
            userId: session.user.id
        });
        return NextResponse.json({ ...transaction.toObject(), id: transaction._id.toString() });
    } catch {
        return NextResponse.json({ error: 'Failed to create transaction' }, { status: 500 });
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
        const validation = transactionSchema.partial().safeParse(body);
        if (!validation.success) {
            return NextResponse.json({ error: 'Invalid input', details: validation.error.format() }, { status: 400 });
        }

        const transaction = await Transaction.findOneAndUpdate(
            { _id: id, userId: session.user.id },
            validation.data,
            { returnDocument: 'after' }
        );
        if (!transaction) return NextResponse.json({ error: 'Transaction not found or unauthorized' }, { status: 404 });
        return NextResponse.json({ ...transaction.toObject(), id: transaction._id.toString() });
    } catch {
        return NextResponse.json({ error: 'Failed to update transaction' }, { status: 500 });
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
        const transaction = await Transaction.findOneAndUpdate(
            { _id: id, userId: session.user.id },
            { isDeleted: true },
            { returnDocument: 'after' }
        );
        if (!transaction) return NextResponse.json({ error: 'Transaction not found or unauthorized' }, { status: 404 });
        return NextResponse.json({ message: 'Deleted successfully' });
    } catch {
        return NextResponse.json({ error: 'Failed to delete transaction' }, { status: 500 });
    }
}
