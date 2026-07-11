// ==========================================================================
// Edge Function: razorpay-webhook  (optional but recommended)
//
// A safety net in case the browser closes before verify-razorpay-payment
// runs (e.g. user closes tab right after paying). Configure this URL in
// Razorpay Dashboard -> Settings -> Webhooks, subscribed to
// "payment.captured" and "payment.failed", and set the same secret below.
//
// Webhook URL: https://YOUR-PROJECT-REF.functions.supabase.co/razorpay-webhook
// Deploy:  supabase functions deploy razorpay-webhook --no-verify-jwt
// Secrets: supabase secrets set RAZORPAY_WEBHOOK_SECRET=...
// ==========================================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

async function hmacSha256Hex(key: string, message: string) {
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", cryptoKey, enc.encode(message));
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req) => {
  try {
    const rawBody = await req.text();
    const signatureHeader = req.headers.get("x-razorpay-signature") || "";
    const secret = Deno.env.get("RAZORPAY_WEBHOOK_SECRET")!;

    const expected = await hmacSha256Hex(secret, rawBody);
    if (expected !== signatureHeader) {
      return new Response("Invalid signature", { status: 400 });
    }

    const payload = JSON.parse(rawBody);
    const event = payload.event;
    const entity = payload.payload?.payment?.entity;
    if (!entity) return new Response("ok", { status: 200 });

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const razorpayOrderId = entity.order_id;
    const { data: order } = await supabaseAdmin
      .from("orders")
      .select("*")
      .eq("razorpay_order_id", razorpayOrderId)
      .single();

    if (!order) return new Response("ok", { status: 200 });

    if (event === "payment.captured" && order.status !== "paid") {
      await supabaseAdmin
        .from("orders")
        .update({
          status: "paid",
          razorpay_payment_id: entity.id,
          updated_at: new Date().toISOString(),
        })
        .eq("id", order.id);
    } else if (event === "payment.failed" && order.status === "created") {
      await supabaseAdmin
        .from("orders")
        .update({ status: "failed", updated_at: new Date().toISOString() })
        .eq("id", order.id);
    }

    return new Response("ok", { status: 200 });
  } catch (err) {
    console.error(err);
    return new Response("error", { status: 500 });
  }
});
