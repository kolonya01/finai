import { generateText } from 'ai';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { prompt, systemContext } = body;

        if (!prompt) {
            return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
        }

        const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
        if (!OPENROUTER_API_KEY) {
            return NextResponse.json({ error: 'OpenRouter API key is missing' }, { status: 500 });
        }

        const openrouter = createOpenRouter({
            apiKey: OPENROUTER_API_KEY,
        });

        const messages: any[] = [];
        if (systemContext) {
            messages.push({ role: 'system', content: systemContext });
        }
        messages.push({ role: 'user', content: prompt });

        const result = await generateText({
            model: openrouter('arcee-ai/trinity-large-preview:free'),
            messages,
        });

        return NextResponse.json({ result: result.text });

    } catch (error: any) {
        console.error('Summarize API Error:', error?.message || error);
        return NextResponse.json({ error: error?.message || 'Internal server error' }, { status: 500 });
    }
}
