/* ==========================================================================
   AMÁ Beauty — App configuration
   Fill these in with your own project values.
   SUPABASE_ANON_KEY and RAZORPAY_KEY_ID are PUBLIC keys — safe for the browser.
   Never put your Razorpay Key Secret or Supabase Service Role key in this file.
   ========================================================================== */

window.APP_CONFIG = {
  SUPABASE_URL: "https://YOUR-PROJECT-REF.supabase.co",
  SUPABASE_ANON_KEY: "YOUR-SUPABASE-ANON-PUBLIC-KEY",

  // Public Razorpay key id (starts with rzp_test_ or rzp_live_)
  RAZORPAY_KEY_ID: "rzp_test_YOUR_KEY_ID",

  // Storage bucket used for product images (see supabase/storage.sql)
  PRODUCT_IMAGE_BUCKET: "product-images",

  // Simple flat shipping fee in INR. Set to 0 for free shipping.
  SHIPPING_FEE: 49,
  FREE_SHIPPING_THRESHOLD: 999,

  CURRENCY: "INR",
  CURRENCY_SYMBOL: "₹",
};
