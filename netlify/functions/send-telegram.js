exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }
  try {
    const { text } = JSON.parse(event.body || "{}");
    const TOKEN = "9028394901:AAH1KKsz1iBptqYK1ajA5rI-MAfJkKOrrcU";
    const CHANNEL = "@site2vetement";

    const res = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: CHANNEL,
        text: text,
        parse_mode: 'HTML'
      })
    });
    const data = await res.json();
    return { statusCode: data.ok ? 200 : 400, body: JSON.stringify(data) };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ ok: false, error: err.message }) };
  }
};
