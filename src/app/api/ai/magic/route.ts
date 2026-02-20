import { NextResponse } from 'next/server';
import { parseMagicInput } from '@/services/aiService';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function POST(req: Request) {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!process.env.MISTRAL_API_KEY) {
        return NextResponse.json({ error: 'AI features are not configured. Please add MISTRAL_API_KEY to your environment.' }, { status: 503 });
    }

    try {
        const { text, image } = await req.json();
        if (!text && !image) {
            return NextResponse.json({ error: 'Text or Image required' }, { status: 400 });
        }

        const result = await parseMagicInput(text || '', image);
        return NextResponse.json(result);
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to parse input';
        console.error("AI Magic API Error:", message);
        return NextResponse.json({ error: message }, { status: 422 });
    }
}
