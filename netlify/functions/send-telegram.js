import { getStore } from "@netlify/blobs";

export async function handler(event) {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "Method not allowed" };
  try {
    const order = JSON.parse(event.body || "{}");
    const orderId = "ORD-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
    const store = getStore("lux-orders");
    await store.set("order:" + orderId, JSON.stringify(order));
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ok: true, orderId: orderId })
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ok: false, error: err.message })
    };
  }
}
