import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const usernamePattern = /^[A-Za-z0-9_]{3,24}$/;
const accountEmail = (username: string) => `${username.trim().toLowerCase()}@accounts.dar-lugha.invalid`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const { action, username, password } = await req.json();
    const normalizedUsername = String(username ?? "").trim();
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!;
    const serviceKey = Deno.env.get("DARLUGHA_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !anonKey || !serviceKey) return json({ error: "Configuration serveur incomplète." }, 500);
    const admin = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const authClient = createClient(supabaseUrl, anonKey, { auth: { autoRefreshToken: false, persistSession: false } });

    if (action === "signup") {
      if (!usernamePattern.test(normalizedUsername)) return json({ error: "L’identifiant doit contenir 3 à 24 caractères : lettres, chiffres ou _." }, 400);
      if (typeof password !== "string" || password.length < 8) return json({ error: "Le mot de passe doit contenir au moins 8 caractères." }, 400);
      const { data: existing, error: lookupError } = await admin.from("student_profiles").select("user_id").eq("username_normalized", normalizedUsername.toLowerCase()).maybeSingle();
      if (lookupError) {
        console.error("DARLUGHA_SIGNUP_PROFILE_LOOKUP", { message: lookupError.message, code: lookupError.code, details: lookupError.details, hint: lookupError.hint });
        return json({ error: "La base des comptes ne répond pas correctement. Consulte les logs de la fonction account pour le diagnostic." }, 500);
      }
      if (existing) return json({ error: "Cet identifiant est déjà utilisé." }, 409);
      const { data, error } = await admin.auth.admin.createUser({
        email: accountEmail(normalizedUsername),
        password,
        email_confirm: true,
        user_metadata: { username: normalizedUsername },
      });
      if (error) return json({ error: error.message || "Impossible de créer ce compte." }, 400);
      return json({ ok: true, message: "Compte créé. Tu peux maintenant te connecter." });
    }

    if (action === "login") {
      if (!normalizedUsername || typeof password !== "string") return json({ error: "Identifiant et mot de passe requis." }, 400);
      const { data: profile, error: profileError } = await admin.from("student_profiles").select("recovery_email").eq("username_normalized", normalizedUsername.toLowerCase()).maybeSingle();
      if (profileError) {
        console.error("DARLUGHA_LOGIN_PROFILE_LOOKUP", { message: profileError.message, code: profileError.code, details: profileError.details, hint: profileError.hint });
        return json({ error: "La base des comptes est inaccessible. Consulte les logs de la fonction account pour le diagnostic." }, 500);
      }
      if (!profile) return json({ error: "Identifiant ou mot de passe incorrect." }, 401);
      // Older accounts keep working; new accounts use an internal address generated from the username.
      const email = profile.recovery_email || accountEmail(normalizedUsername);
      const { data, error } = await authClient.auth.signInWithPassword({ email, password });
      if (error || !data.session) return json({ error: "Identifiant ou mot de passe incorrect." }, 401);
      return json({ ok: true, session: data.session });
    }
    return json({ error: "Action inconnue." }, 400);
  } catch (error) {
    console.error("DARLUGHA_ACCOUNT_UNHANDLED", error instanceof Error ? { message: error.message, stack: error.stack } : error);
    return json({ error: "Erreur interne du serveur. Consulte les logs de la fonction account." }, 500);
  }
});