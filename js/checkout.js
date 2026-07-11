/* ==========================================================================
   Checkout controller
   Flow:
     1. Require an authenticated user (orders are linked to auth.uid()).
     2. Collect + validate shipping address.
     3. Create an "orders" row (status = created) and its "order_items".
     4. Call the create-razorpay-order Edge Function to open a Razorpay order
        (this is where the amount is verified server-side against the DB row,
        so the browser can never manipulate the amount charged).
     5. Open Razorpay Checkout. On success, call verify-razorpay-payment,
        which checks the signature server-side and marks the order paid.
     6. Clear the cart and redirect to order-success.html.
   ========================================================================== */

function renderCheckoutSummary() {
  const items = Cart.getItems();
  if (!items.length) {
    window.location.href = "cart.html";
    return;
  }
  document.getElementById("checkout-lines").innerHTML = items
    .map(
      (i) => `
    <div class="mini-line">
      <img src="${resolveImageUrl(i.image)}" alt="${escapeHtml(i.name)}">
      <div style="flex:1;">
        <div style="font-weight:600; font-size:.92rem;">${escapeHtml(i.name)}</div>
        <div class="qty-tag">${i.shade ? escapeHtml(i.shade) + " · " : ""}Qty ${i.qty}</div>
      </div>
      <div style="font-weight:700; font-size:.9rem;">${formatMoney(i.price * i.qty)}</div>
    </div>`
    )
    .join("");
  document.getElementById("sum-subtotal").textContent = formatMoney(Cart.subtotal());
  document.getElementById("sum-shipping").textContent = Cart.shipping() === 0 ? "Free" : formatMoney(Cart.shipping());
  document.getElementById("sum-total").textContent = formatMoney(Cart.total());
}

function getShippingAddress() {
  const form = document.getElementById("shipping-form");
  if (!form.reportValidity()) return null;
  return {
    full_name: document.getElementById("full_name").value.trim(),
    phone: document.getElementById("phone").value.trim(),
    line1: document.getElementById("line1").value.trim(),
    line2: document.getElementById("line2").value.trim(),
    city: document.getElementById("city").value.trim(),
    state: document.getElementById("state").value.trim(),
    postal_code: document.getElementById("postal_code").value.trim(),
    email: document.getElementById("email").value.trim(),
  };
}

function setPaying(isPaying) {
  const btn = document.getElementById("pay-btn");
  const label = document.getElementById("pay-btn-label");
  btn.disabled = isPaying;
  label.innerHTML = isPaying ? `<span class="spinner"></span> Processing…` : "Pay Now";
}

function showPayError(message) {
  const el = document.getElementById("pay-error");
  el.textContent = message;
  el.style.display = "block";
}

async function createOrderRow(user, address) {
  const items = Cart.getItems();
  const subtotal = Cart.subtotal();
  const shipping = Cart.shipping();
  const total = Cart.total();

  const { data: order, error } = await window.supabaseClient
    .from("orders")
    .insert({
      user_id: user.id,
      email: address.email,
      status: "created",
      subtotal,
      shipping,
      total,
      currency: window.APP_CONFIG.CURRENCY,
      shipping_address: address,
    })
    .select()
    .single();
  if (error) throw error;

  const orderItems = items.map((i) => ({
    order_id: order.id,
    product_id: i.id,
    product_name: i.name,
    shade: i.shade,
    price: i.price,
    quantity: i.qty,
    image_url: i.image,
  }));

  const { error: itemsError } = await window.supabaseClient.from("order_items").insert(orderItems);
  if (itemsError) throw itemsError;

  return order;
}

async function startPayment() {
  document.getElementById("pay-error").style.display = "none";
  const address = getShippingAddress();
  if (!address) return;

  setPaying(true);
  try {
    const user = await Auth.getUser();
    if (!user) {
      window.location.href = "login.html?next=checkout.html";
      return;
    }

    const order = await createOrderRow(user, address);

    // Ask the Edge Function to open a Razorpay order for this order's total.
    // The function re-reads the amount from the DB, so it can't be tampered with client-side.
    const { data: rpData, error: rpError } = await window.supabaseClient.functions.invoke(
      "create-razorpay-order",
      { body: { order_id: order.id } }
    );
    if (rpError) throw rpError;

    const options = {
      key: window.APP_CONFIG.RAZORPAY_KEY_ID,
      amount: rpData.amount,
      currency: rpData.currency,
      name: "AMÁ Beauty",
      description: `Order #${order.id.slice(0, 8)}`,
      order_id: rpData.razorpay_order_id,
      prefill: {
        name: address.full_name,
        email: address.email,
        contact: address.phone,
      },
      theme: { color: "#A2506B" },
      handler: async function (response) {
        try {
          const { data: verifyData, error: verifyError } = await window.supabaseClient.functions.invoke(
            "verify-razorpay-payment",
            {
              body: {
                order_id: order.id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              },
            }
          );
          if (verifyError || !verifyData?.verified) throw verifyError || new Error("Verification failed");

          Cart.clear();
          window.location.href = `order-success.html?order_id=${order.id}`;
        } catch (err) {
          console.error(err);
          showPayError("We received your payment but couldn't confirm it automatically. Contact support with your order ID: " + order.id);
        }
      },
      modal: {
        ondismiss: function () {
          setPaying(false);
        },
      },
    };

    const rzp = new Razorpay(options);
    rzp.on("payment.failed", function (resp) {
      setPaying(false);
      showPayError(`Payment failed: ${resp.error.description || "please try again."}`);
    });
    rzp.open();
  } catch (err) {
    console.error(err);
    setPaying(false);
    showPayError(err.message || "Something went wrong starting your payment. Please try again.");
  }
}

async function initCheckoutPage() {
  const user = await Auth.getUser();
  if (!user) {
    document.getElementById("auth-gate").style.display = "block";
    document.getElementById("checkout-content").style.display = "none";
    return;
  }
  document.getElementById("auth-gate").style.display = "none";
  document.getElementById("checkout-content").style.display = "block";

  // Prefill email if known.
  const emailField = document.getElementById("email");
  if (user.email) emailField.value = user.email;

  renderCheckoutSummary();
  document.getElementById("pay-btn").addEventListener("click", startPayment);
}

document.addEventListener("DOMContentLoaded", initCheckoutPage);
