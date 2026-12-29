exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }
  try {
    const { text } = JSON.parse(event.body || "{}");
    const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    const CHANNEL = "@site2vetement";

    if (!TOKEN) {
      return { statusCode: 500, body: JSON.stringify({ ok: false, error: 'Token manquant' }) };
    }

    const res = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: CHANNEL, text, parse_mode: 'HTML' })
    });
    const data = await res.json();
    return { statusCode: data.ok ? 200 : 400, body: JSON.stringify(data) };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ ok: false, error: err.message }) };
  }
};
