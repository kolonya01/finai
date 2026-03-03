import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const bodySize = JSON.stringify(body).length;
        console.log(`[API /chat] Incoming body size: ${(bodySize / 1024).toFixed(2)} KB`);
        const { prompt, systemContext, modelName, images } = body;

        if (!prompt || !modelName) {
            return NextResponse.json({ error: 'Missing prompt or modelName' }, { status: 400 });
        }

        const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

        if (!OPENROUTER_API_KEY) {
            return NextResponse.json({ error: 'OpenRouter API key is missing' }, { status: 500 });
        }

        const messages: any[] = [];

        if (systemContext) {
            messages.push({ role: 'system', content: systemContext });
        }

        // Build user content array for multimodal requests
        const userContent: any[] = [{ type: 'text', text: prompt }];

        if (images && Array.isArray(images) && images.length > 0) {
            images.forEach((imgBase64: string) => {
                // Determine format
                const isDataUrl = imgBase64.startsWith('data:');
                const url = isDataUrl ? imgBase64 : `data:image/jpeg;base64,${imgBase64}`;
                userContent.push({
                    type: 'image_url',
                    image_url: { url }
                });
            });
        }

        messages.push({ role: 'user', content: userContent });

        // Direct OpenRouter API call with streaming
        const openRouterRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                'HTTP-Referer': 'http://localhost:3000',
                'X-Title': 'FINAI Assistant',
            },
            body: JSON.stringify({
                model: modelName,
                messages,
                stream: true,
            }),
        });

        if (!openRouterRes.ok) {
            const errorText = await openRouterRes.text();
            console.error('OpenRouter error:', errorText);
            return NextResponse.json({ error: 'OpenRouter API error' }, { status: openRouterRes.status });
        }

        // Transform SSE stream to the 0: format the client expects
        const reader = openRouterRes.body?.getReader();
        if (!reader) {
            return NextResponse.json({ error: 'No stream available' }, { status: 500 });
        }

        const encoder = new TextEncoder();
        const decoder = new TextDecoder();

        const stream = new ReadableStream({
            async start(controller) {
                let buffer = '';
                try {
                    while (true) {
                        const { done, value } = await reader.read();
                        if (done) break;

                        buffer += decoder.decode(value, { stream: true });
                        const lines = buffer.split('\n');
                        buffer = lines.pop() || '';

                        for (const line of lines) {
                            if (line.startsWith('data: ')) {
                                const data = line.substring(6).trim();
                                if (data === '[DONE]') continue;

                                try {
                                    const parsed = JSON.parse(data);
                                    const content = parsed.choices?.[0]?.delta?.content;
                                    if (content) {
                                        // Send in the 0:"text" format the client expects
                                        controller.enqueue(encoder.encode(`0:${JSON.stringify(content)}\n`));
                                    }
                                } catch (e) {
                                    // Skip malformed chunks
                                }
                            }
                        }
                    }
                } catch (e) {
                    console.error('Stream error:', e);
                } finally {
                    controller.close();
                }
            }
        });

        return new Response(stream, {
            headers: {
                'Content-Type': 'text/plain; charset=utf-8',
                'Transfer-Encoding': 'chunked',
            },
        });

    } catch (error) {
        console.error('API Route Error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
