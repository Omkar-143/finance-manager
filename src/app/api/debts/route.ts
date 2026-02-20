import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Debt from '@/models/Debt';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
    await dbConnect();
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
        const debts = await Debt.find({ userId: session.user.id, isDeleted: { $ne: true } });
        const formatted = debts.map(doc => ({
            ...doc.toObject(),
            id: doc._id.toString(),
        }));
        return NextResponse.json(formatted);
    } catch {
        return NextResponse.json({ error: 'Failed to fetch debts' }, { status: 500 });
    }
}

import { debtSchema } from '@/lib/validations';

export async function POST(req: Request) {
    await dbConnect();
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
        const body = await req.json();
        const validation = debtSchema.safeParse(body);
        if (!validation.success) {
            return NextResponse.json({ error: 'Invalid input', details: validation.error.format() }, { status: 400 });
        }

        const debt = await Debt.create({
            ...validation.data,
            userId: session.user.id
        });
        return NextResponse.json({ ...debt.toObject(), id: debt._id.toString() });
    } catch {
        return NextResponse.json({ error: 'Failed to create debt' }, { status: 500 });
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
        const debt = await Debt.findOneAndUpdate(
            { _id: id, userId: session.user.id },
            body,
            { returnDocument: 'after' }
        );
        if (!debt) return NextResponse.json({ error: 'Debt not found or unauthorized' }, { status: 404 });
        return NextResponse.json({ ...debt.toObject(), id: debt._id.toString() });
    } catch {
        return NextResponse.json({ error: 'Failed to update debt' }, { status: 500 });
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
        const debt = await Debt.findOneAndUpdate(
            { _id: id, userId: session.user.id },
            { isDeleted: true },
            { returnDocument: 'after' }
        );
        if (!debt) return NextResponse.json({ error: 'Debt not found or unauthorized' }, { status: 404 });
        return NextResponse.json({ message: 'Deleted successfully' });
    } catch {
        return NextResponse.json({ error: 'Failed to delete debt' }, { status: 500 });
    }
}
