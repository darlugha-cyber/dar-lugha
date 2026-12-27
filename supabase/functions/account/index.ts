import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const usernamePattern = /^[A-Za-z0-9_]{3,24}$/;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const { action, username, password, recoveryEmail } = await req.json();
    const normalizedUsername = String(username ?? "").trim();

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!;
    const serviceKey = Deno.env.get("DARLUGHA_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !anonKey || !serviceKey) {
      return json({ error: "Configuration serveur incomplète." }, 500);
    }

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const authClient = createClient(supabaseUrl, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    if (action === "signup") {
      if (!usernamePattern.test(normalizedUsername)) {
        return json({ error: "Le pseudo doit contenir 3 à 24 caractères : lettres, chiffres ou _." }, 400);
      }
      if (typeof password !== "string" || password.length < 8) {
        return json({ error: "Le mot de passe doit contenir au moins 8 caractères." }, 400);
      }
      const email = String(recoveryEmail ?? "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ error: "Saisis une adresse e-mail de récupération valide." }, 400);
      }

      const { data: existing } = await admin
        .from("student_profiles")
        .select("user_id")
        .eq("username_normalized", normalizedUsername.toLowerCase())
        .maybeSingle();
      if (existing) return json({ error: "Ce pseudo est déjà utilisé." }, 409);

      const { data, error } = await authClient.auth.signUp({
        email,
        password,
        options: { data: { username: normalizedUsername } },
      });
      if (error) return json({ error: error.message }, 400);
      return json({
        ok: true,
        needsEmailConfirmation: !data.session,
        message: data.session
          ? "Compte créé. Tu peux te connecter."
          : "Compte créé. Vérifie ta boîte mail pour confirmer l'adresse avant de te connecter.",
      });
    }

    if (action === "login") {
      if (!normalizedUsername || typeof password !== "string") {
        return json({ error: "Pseudo et mot de passe requis." }, 400);
      }
      const { data: profile } = await admin
        .from("student_profiles")
        .select("recovery_email")
        .eq("username_normalized", normalizedUsername.toLowerCase())
        .maybeSingle();
      if (!profile?.recovery_email) return json({ error: "Identifiant ou mot de passe incorrect." }, 401);

      const { data, error } = await authClient.auth.signInWithPassword({
        email: profile.recovery_email,
        password,
      });
      if (error || !data.session) return json({ error: "Identifiant ou mot de passe incorrect." }, 401);
      return json({ ok: true, session: data.session });
    }

    if (action === "reset") {
      if (!normalizedUsername) return json({ error: "Saisis ton pseudo." }, 400);
      const { data: profile } = await admin
        .from("student_profiles")
        .select("recovery_email")
        .eq("username_normalized", normalizedUsername.toLowerCase())
        .maybeSingle();

      // Same response whether the account exists or not, to limit account discovery.
      if (profile?.recovery_email) {
        await authClient.auth.resetPasswordForEmail(profile.recovery_email, {
          redirectTo: "https://darlugha-cyber.github.io/dar-lugha/",
        });
      }
      return json({ ok: true, message: "Si ce pseudo existe, un e-mail de récupération a été envoyé." });
    }

    return json({ error: "Action inconnue." }, 400);
  } catch {
    return json({ error: "Requête invalide. Réessaie." }, 400);
  }
});
