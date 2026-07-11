/* ==========================================================================
   Auth helpers — Supabase email/password auth
   ========================================================================== */

const Auth = {
  async getSession() {
    const { data } = await window.supabaseClient.auth.getSession();
    return data.session;
  },

  async getUser() {
    const { data } = await window.supabaseClient.auth.getUser();
    return data.user;
  },

  async signUp({ email, password, fullName }) {
    const { data, error } = await window.supabaseClient.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    if (error) throw error;

    // Create a profile row (id matches auth.users id). Safe to ignore if
    // a DB trigger already does this — see supabase/schema.sql.
    if (data.user) {
      await window.supabaseClient
        .from("profiles")
        .upsert({ id: data.user.id, full_name: fullName, email }, { onConflict: "id" });
    }
    return data;
  },

  async signIn({ email, password }) {
    const { data, error } = await window.supabaseClient.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  },

  async signOut() {
    await window.supabaseClient.auth.signOut();
    window.location.href = "index.html";
  },

  /** Redirect to login if no session; returns the user if present. */
  async requireAuth(redirectTo = "login.html") {
    const session = await this.getSession();
    if (!session) {
      window.location.href = `${redirectTo}?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
      return null;
    }
    return session.user;
  },
};

window.Auth = Auth;
