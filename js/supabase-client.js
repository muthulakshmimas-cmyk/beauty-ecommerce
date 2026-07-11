/* ==========================================================================
   Supabase client singleton
   Loaded via CDN in every page:
   <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js"></script>
   ========================================================================== */

window.supabaseClient = window.supabase.createClient(
  window.APP_CONFIG.SUPABASE_URL,
  window.APP_CONFIG.SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

/** Resolve a stored image path/url to a public Supabase Storage URL. */
function resolveImageUrl(path) {
  if (!path) return "https://placehold.co/600x600/F1E8D8/A2506B?text=AM%C3%81";
  if (path.startsWith("http")) return path;
  const { data } = window.supabaseClient
    .storage
    .from(window.APP_CONFIG.PRODUCT_IMAGE_BUCKET)
    .getPublicUrl(path);
  return data.publicUrl;
}

function formatMoney(amount) {
  const n = Number(amount || 0);
  return `${window.APP_CONFIG.CURRENCY_SYMBOL}${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

function showToast(message, ms = 2600) {
  let toast = document.getElementById("global-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "global-toast";
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => toast.classList.remove("show"), ms);
}

function qs(name) {
  return new URLSearchParams(window.location.search).get(name);
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str ?? "";
  return div.innerHTML;
}
