/* ==========================================================================
   Account page controller — order history + profile editing
   ========================================================================== */

function statusLabel(status) {
  const map = { created: "Awaiting Payment", paid: "Paid", failed: "Payment Failed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" };
  return map[status] || status;
}
function statusClass(status) {
  if (status === "paid" || status === "delivered" || status === "shipped") return "paid";
  if (status === "failed" || status === "cancelled") return "failed";
  return "created";
}

async function loadOrders(userId) {
  const wrap = document.getElementById("orders-list");
  try {
    const { data: orders, error } = await window.supabaseClient
      .from("orders")
      .select("*, order_items(*)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw error;

    if (!orders.length) {
      wrap.innerHTML = `
        <div class="empty-state">
          <h3>No orders yet</h3>
          <p style="color:var(--ink-soft);">When you place an order, it'll show up here.</p>
          <a href="shop.html" class="btn btn-primary">Start Shopping</a>
        </div>`;
      return;
    }

    wrap.innerHTML = orders
      .map(
        (o) => `
      <div class="order-card">
        <div class="order-card-head">
          <div>
            <strong>Order #${o.id.slice(0, 8).toUpperCase()}</strong>
            <div style="font-size:.8rem; color:var(--ink-soft);">${new Date(o.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</div>
          </div>
          <span class="status-pill ${statusClass(o.status)}">${statusLabel(o.status)}</span>
        </div>
        ${o.order_items
          .map(
            (li) => `
          <div class="mini-line">
            <img src="${resolveImageUrl(li.image_url)}" alt="${escapeHtml(li.product_name)}">
            <div style="flex:1;">
              <div style="font-weight:600; font-size:.9rem;">${escapeHtml(li.product_name)}</div>
              <div class="qty-tag">${li.shade ? escapeHtml(li.shade) + " · " : ""}Qty ${li.quantity}</div>
            </div>
            <div style="font-weight:700; font-size:.88rem;">${formatMoney(li.price * li.quantity)}</div>
          </div>`
          )
          .join("")}
        <div class="summary-row total" style="margin-top:10px;"><span>Total</span><span>${formatMoney(o.total)}</span></div>
      </div>`
      )
      .join("");
  } catch (err) {
    console.error(err);
    wrap.innerHTML = `<p class="center-note">Couldn't load orders. Make sure your Supabase project is connected.</p>`;
  }
}

async function loadProfile(user) {
  document.getElementById("profile-email").value = user.email || "";
  try {
    const { data } = await window.supabaseClient.from("profiles").select("*").eq("id", user.id).single();
    if (data) {
      document.getElementById("profile-name").value = data.full_name || "";
      document.getElementById("profile-phone").value = data.phone || "";
    }
  } catch {
    /* profile row may not exist yet — that's fine */
  }
}

function wireTabs() {
  const links = document.querySelectorAll(".account-nav .nav-link");
  links.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      links.forEach((l) => l.classList.remove("active"));
      link.classList.add("active");
      document.getElementById("orders-panel").style.display = link.dataset.target === "orders-panel" ? "block" : "none";
      document.getElementById("profile-panel").style.display = link.dataset.target === "profile-panel" ? "block" : "none";
    });
  });
}

async function initAccountPage() {
  const user = await Auth.requireAuth("login.html");
  if (!user) return;

  wireTabs();
  loadOrders(user.id);
  loadProfile(user);

  document.getElementById("logout-link").addEventListener("click", (e) => {
    e.preventDefault();
    Auth.signOut();
  });

  document.getElementById("profile-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await window.supabaseClient.from("profiles").upsert({
        id: user.id,
        full_name: document.getElementById("profile-name").value.trim(),
        phone: document.getElementById("profile-phone").value.trim(),
        email: user.email,
      });
      showToast("Profile updated");
    } catch (err) {
      showToast("Couldn't save profile changes");
    }
  });
}

initAccountPage();
