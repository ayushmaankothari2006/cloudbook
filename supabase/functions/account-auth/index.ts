import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};

const USERNAME_RE = /^[a-z0-9_.-]{3,32}$/;

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  if (!supabaseUrl || !serviceRoleKey || !anonKey) {
    return jsonResponse({ error: "Server auth configuration missing" }, 500);
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = await req.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }

  const action = String(payload.action || "").trim();
  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (action === "check_username") {
    const username = String(payload.username || "").trim().toLowerCase();
    if (!USERNAME_RE.test(username)) {
      return jsonResponse({
        available: false,
        reason: "Username must be 3-32 characters using letters, numbers, dots, underscores, or hyphens.",
      });
    }

    const { data, error } = await adminClient
      .from("profiles")
      .select("id")
      .eq("username", username)
      .limit(1);

    if (error) {
      return jsonResponse({ available: false, error: "Could not verify username" }, 500);
    }
    return jsonResponse({ available: !data || data.length === 0 });
  }

  if (action === "login") {
    const identifier = String(payload.identifier || "").trim().toLowerCase();
    const password = String(payload.password || "");
    if (!identifier || !password) {
      return jsonResponse({ error: "Please enter both your username/email and password." }, 400);
    }

    let email = identifier;
    if (!identifier.includes("@")) {
      const { data: profile, error: profErr } = await adminClient
        .from("profiles")
        .select("email")
        .eq("username", identifier)
        .maybeSingle();

      if (profErr || !profile?.email) {
        return jsonResponse({ error: "Invalid username or password." }, 401);
      }
      email = String(profile.email).trim().toLowerCase();
    }

    const tokenRes = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    const tokenJson = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenJson?.access_token || !tokenJson?.refresh_token) {
      const msg = String(tokenJson?.error_description || tokenJson?.msg || tokenJson?.message || "Invalid username or password.");
      if (/email not confirmed/i.test(msg)) {
        return jsonResponse({ error: "Email not confirmed", code: "email_not_confirmed", email }, 403);
      }
      return jsonResponse({ error: msg }, 401);
    }

    return jsonResponse({
      session: {
        access_token: tokenJson.access_token,
        refresh_token: tokenJson.refresh_token,
        expires_in: tokenJson.expires_in,
        token_type: tokenJson.token_type,
      },
      user: tokenJson.user || null,
    });
  }

  return jsonResponse({ error: "Unsupported action" }, 400);
});
