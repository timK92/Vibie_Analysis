module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST')
    return res.status(405).json({ error: 'Method not allowed' });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey)
    return res.status(500).json({
      error: 'ANTHROPIC_API_KEY not set. Vercel → Project → Settings → Environment Variables → add ANTHROPIC_API_KEY → Redeploy.'
    });

  // Parse body — Vercel usually does this automatically but be explicit
  let payload = req.body;
  if (typeof payload === 'string') {
    try { payload = JSON.parse(payload); }
    catch (e) { return res.status(400).json({ error: 'Bad JSON body: ' + e.message }); }
  }
  if (!payload || !payload.messages)
    return res.status(400).json({ error: 'Missing messages in request body.' });

  try {
    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify(payload)
    });

    // Read as text first so a non-JSON response doesn't silently crash
    const text = await upstream.text();
    let data;
    try { data = JSON.parse(text); }
    catch (_) { return res.status(500).json({ error: 'Anthropic returned non-JSON', raw: text.slice(0, 300) }); }

    return res.status(upstream.status).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message, type: err.constructor.name });
  }
};
