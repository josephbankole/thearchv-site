// site-media-upload: hands out one-use upload links for the site-media bucket (founder, 29 Dec 2026).
// The desks hold a token that can do exactly one thing: ask for a link to ADD one new file. It cannot
// overwrite, list, read the database or delete. The file itself goes straight to Storage, so nothing
// large passes through here. Only the SHA-256 of the token is kept in this code; the token is random
// and lives in ~/.config/archv/keys/site-media-upload.env on the founder's Mac.
import { createClient } from "jsr:@supabase/supabase-js@2";

const BUCKET = "site-media";
const TOKEN_SHA256 = "16f8e00b5176aeb9acdd789b718e53d3e4c30f8a83f964cb29fe1ff185b29db0";
const PATH_RE = /^(?!.*\.\.)[A-Za-z0-9][A-Za-z0-9._-]{0,120}(?:\/[A-Za-z0-9][A-Za-z0-9._-]{0,160}){0,5}\.(?:jpe?g|png|webp|mp4)$/;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json(405, { error: "POST only" });
  const token = req.headers.get("x-upload-token") ?? "";
  // Comparing hashes of the token, so timing says nothing useful about it.
  if (!token || (await sha256(token)) !== TOKEN_SHA256) return json(401, { error: "unauthorised" });

  let path: unknown;
  try {
    path = (await req.json())?.path;
  } catch {
    return json(400, { error: "body must be JSON" });
  }
  if (typeof path !== "string" || path.length > 400 || !PATH_RE.test(path)) return json(400, { error: "bad path" });

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path, { upsert: false });
  if (error || !data) {
    const exists = /exist|duplicate/i.test(error?.message ?? "");
    return json(exists ? 409 : 502, { error: exists ? "already exists" : "could not make an upload link" });
  }
  return json(200, { signedUrl: data.signedUrl, path: data.path });
});
