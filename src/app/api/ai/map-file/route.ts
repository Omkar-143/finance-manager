import { NextResponse } from 'next/server';
import { mapFileHeaders } from '@/services/aiService';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function POST(req: Request) {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    try {
        const { headers, sampleData } = await req.json();

        if (!headers || !sampleData) {
            return NextResponse.json({ error: "Headers and sample data required" }, { status: 400 });
        }

        const mapping = await mapFileHeaders(headers, sampleData);
        return NextResponse.json(mapping);
    } catch (error) {
        console.error("AI Mapping Route Error:", error);
        const message = error instanceof Error ? error.message : "Internal Server Error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
