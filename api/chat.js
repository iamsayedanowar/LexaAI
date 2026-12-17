const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

/**
 * Vercel Serverless Function proxy for OpenRouter chat completions.
 * Keeps OPENROUTER_API_KEY strictly server-side so it is never bundled into the frontend.
 */
export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ error: { message: 'Method not allowed' } });
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
        return res.status(500).json({
            error: { message: 'OPENROUTER_API_KEY is not configured on the server.' }
        });
    }

    const { model, messages, temperature } = req.body || {};
    if (typeof model !== 'string' || !model.trim() || !Array.isArray(messages)) {
        return res.status(400).json({
            error: { message: 'Invalid request payload: expected model string and messages array.' }
        });
    }

    const controller = new AbortController();
    const handleClose = () => {
        if (!res.writableEnded) {
            controller.abort();
        }
    };
    res.on('close', handleClose);

    try {
        const referer = req.headers.origin || req.headers.referer || 'https://lexaai.vercel.app';

        const upstream = await fetch(OPENROUTER_API_URL, {
            method: 'POST',
            signal: controller.signal,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
                'HTTP-Referer': referer,
                'X-Title': 'LexaAI'
            },
            body: JSON.stringify({
                model,
                messages,
                ...(typeof temperature === 'number' ? { temperature } : {})
            })
        });

        const rawText = await upstream.text();
        let data;
        try {
            data = JSON.parse(rawText);
        } catch {
            data = {
                error: {
                    message: rawText || `OpenRouter API Error: ${upstream.status} ${upstream.statusText}`
                }
            };
        }

        return res.status(upstream.status).json(data);
    } catch (err) {
        if (err.name === 'AbortError') {
            return res.status(499).json({ error: { message: 'Request aborted by client.' } });
        }
        return res.status(502).json({
            error: { message: err.message || 'Failed to reach OpenRouter API.' }
        });
    } finally {
        res.off('close', handleClose);
    }
}
