import { connectLambda, getStore } from "@netlify/blobs";

const PAYPAL_EMAIL = "elfakiryanis35@icloud.com";

export async function handler(event) { connectLambda(event);
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "Method not allowed" };
  try {
    let bodyText = event.body || "";
    if (event.isBase64Encoded) {
      bodyText = Buffer.from(bodyText, "base64").toString("utf8");
    }

    const verifyRes = await fetch("https://ipnpb.paypal.com/cgi-bin/webscr", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "cmd=_notify-validate&" + bodyText
    });
    const verifyText = await verifyRes.text();
    if (verifyText !== "VERIFIED") {
      console.warn("IPN non vérifié:", verifyText);
      return { statusCode: 200, body: "INVALID" };
    }

    const params = new URLSearchParams(bodyText);
    const status = params.get("payment_status");
    const receiverEmail = params.get("receiver_email");
    const mcCurrency = params.get("mc_currency");
    const mcGross = params.get("mc_gross");
    const payerEmail = params.get("payer_email");
    const txnId = params.get("txn_id");
    const custom = params.get("custom");

    if (status !== "Completed") { console.log("Paiement non complété:", status); return { statusCode: 200, body: "OK" }; }
    if ((receiverEmail || "").toLowerCase() !== PAYPAL_EMAIL.toLowerCase()) { console.warn("Mauvais destinataire:", receiverEmail); return { statusCode: 200, body: "OK" }; }
    if (mcCurrency !== "EUR") { console.warn("Mauvaise devise:", mcCurrency); return { statusCode: 200, body: "OK" }; }

    const store = getStore("lux-orders");
    const already = await store.get("txn:" + txnId);
    if (already) { console.log("Txn déjà traitée:", txnId); return { statusCode: 200, body: "OK" }; }

    let order = null;
    if (custom) {
      try {
        const raw = await store.get("order:" + custom);
        if (raw) order = JSON.parse(raw);
      } catch (e) { console.warn("Commande introuvable:", custom); }
    }

    let text = "💰 <b>PAIEMENT REÇU</b>\n\n";
    text += "💵 Montant : <b>" + mcGross + " " + mcCurrency + "</b>\n";
    text += "📧 Payeur : " + (payerEmail || "?") + "\n";
    text += "🔖 Transaction : " + txnId + "\n";
    if (order) {
      text += "\n👤 <b>Client :</b> " + order.name + "\n";
      text += "📍 <b>Adresse :</b> " + order.address + "\n";
      if (order.user) text += "📧 <b>Compte :</b> " + order.user + "\n";
      text += "\n📦 <b>Articles :</b>\n";
      (order.items || []).forEach(function(it) {
        const sub = (it.price * it.qty).toFixed(2);
        text += "• " + it.title + " (" + it.size + "/" + it.color + ") x" + it.qty + " = " + sub + " €\n";
      });
      text += "\n💰 <b>Total : " + Number(order.total || 0).toFixed(2) + " €</b>";
    }

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (!botToken || !chatId) {
      console.error("TELEGRAM_BOT_TOKEN ou TELEGRAM_CHAT_ID manquant");
      return { statusCode: 200, body: "OK" };
    }
    const tgRes = await fetch("https://api.telegram.org/bot" + botToken + "/sendMessage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: text, parse_mode: "HTML" })
    });
    const tgData = await tgRes.json();
    if (!tgData.ok) console.error("Telegram error:", tgData);

    await store.set("txn:" + txnId, "1");

    return { statusCode: 200, body: "OK" };
  } catch (err) {
    console.error("IPN error:", err);
    return { statusCode: 200, body: "ERROR" };
  }
}
