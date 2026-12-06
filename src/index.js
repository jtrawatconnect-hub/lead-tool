export default {
  async fetch(request, env) {
const SESSION_COOKIE = "pp_session";
const SESSION_SECONDS = 60 * 60 * 24;
const encoder = new TextEncoder();

function toBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function sign(value, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "HMAC", key, encoder.encode(value)
  );
  return toBase64Url(new Uint8Array(signature));
}

async function createSession(secret) {
  const expiry = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const signature = await sign(String(expiry), secret);
  return `${expiry}.${signature}`;
}

async function validSession(request, secret) {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(/(?:^|;\s*)pp_session=([^;]+)/);
  if (!match) return false;

  const parts = match[1].split(".");
  if (parts.length !== 2) return false;

  const expiry = Number(parts[0]);
  if (!Number.isFinite(expiry) || expiry <= Math.floor(Date.now() / 1000)) {
    return false;
  }

  const expected = await sign(String(expiry), secret);
  return parts[1] === expected;
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...extraHeaders
    }
  });
}

function html(content, status = 200) {
  return new Response(content, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8"
    }
  });
}

function dashboardPage() {
  return String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ProjectPilot AI Admin</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#0b1020;color:#edf2ff;font:16px system-ui,Arial,sans-serif;min-height:100vh;display:grid;place-items:center;padding:20px}
.card{width:min(100%,440px);background:#151d33;border:1px solid #2c3958;border-radius:18px;padding:28px;box-shadow:0 18px 55px #0006}
h1{margin:0 0 8px;font-size:25px}
.muted{color:#aab6d1;margin:0 0 22px}
.field{display:block;margin:16px 0 8px}
input{width:100%;padding:13px;border-radius:10px;border:1px solid #425171;background:#0d1427;color:white;font-size:16px}
button{width:100%;padding:13px;border:0;border-radius:10px;background:#5278f5;color:white;font-weight:700;font-size:16px;margin-top:14px}
button.secondary{background:#303d5c}
button:disabled{opacity:.55}
#status{margin-top:16px;line-height:1.5;overflow-wrap:anywhere}
.hidden{display:none}
.tag{display:inline-block;padding:5px 9px;border-radius:20px;background:#203b35;color:#8ff0c5;font-size:13px;margin:8px 0 12px}
</style>
</head>
<body>
<main class="card">
<h1>ProjectPilot AI</h1>
<p class="muted">Private Admin Dashboard</p>

<section id="login">
<label class="field" for="password">Admin password</label>
<input id="password" type="password" autocomplete="current-password" placeholder="Enter dashboard password">
<button id="loginBtn">Admin Login</button>
</section>

<section id="panel" class="hidden">
<span class="tag">Authenticated</span>
<p>You are signed in to the ProjectPilot AI dashboard.</p>
<button id="runBtn">Run AI Agent</button>
<button id="logoutBtn" class="secondary">Log out</button>
</section>

<p id="status" role="status"></p>
</main>

<script>
const login=document.getElementById('login');
const panel=document.getElementById('panel');
const statusBox=document.getElementById('status');
const password=document.getElementById('password');

function showStatus(message){
  statusBox.textContent=message;
}

async function refresh(){
  try{
    const response=await fetch('/api/me');
    const data=await response.json();
    login.classList.toggle('hidden',!!data.authenticated);
    panel.classList.toggle('hidden',!data.authenticated);
  }catch(e){
    showStatus('Could not connect to the Worker. Please refresh.');
  }
}

document.getElementById('loginBtn').addEventListener('click',async()=>{
  const button=document.getElementById('loginBtn');
  button.disabled=true;
  showStatus('Signing in...');

  try{
    const response=await fetch('/api/login',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({password:password.value})
    });

    const data=await response.json();
    if(!response.ok) throw new Error(data.error||'Login failed');

    password.value='';
    showStatus('Login successful.');
    await refresh();
  }catch(e){
    showStatus(e.message);
  }finally{
    button.disabled=false;
  }
});

password.addEventListener('keydown',e=>{
  if(e.key==='Enter') document.getElementById('loginBtn').click();
});

document.getElementById('runBtn').addEventListener('click',async()=>{
  const button=document.getElementById('runBtn');
  button.disabled=true;
  showStatus('Sending request to GitHub Actions...');

  try{
    const response=await fetch('/api/agent/run',{method:'POST'});
    const data=await response.json();

    if(!response.ok) throw new Error(data.error||'Could not start the agent');

    showStatus('AI Agent workflow triggered successfully. Check GitHub Actions for progress.');
  }catch(e){
    showStatus(e.message);
  }finally{
    button.disabled=false;
  }
});

document.getElementById('logoutBtn').addEventListener('click',async()=>{
  try{
    await fetch('/api/logout',{method:'POST'});
  }finally{
    showStatus('Logged out.');
    await refresh();
  }
});

refresh();
</script>
</body>
</html>`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": url.origin,
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Vary": "Origin"
        }
      });
    }

    if (url.pathname === "/api/health") {
      return json({
        ok: true,
        name: "ProjectPilot AI",
        status: "Worker is running"
      });
    }

    if (url.pathname === "/" && request.method === "GET") {
      return html(dashboardPage());
    }

    if (url.pathname === "/api/login" && request.method === "POST") {
      if (!env.DASHBOARD_PASSWORD) {
        return json({ error: "DASHBOARD_PASSWORD secret is not configured" }, 500);
      }

      if (origin && origin !== url.origin) {
        return json({ error: "Invalid request origin" }, 403);
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "Invalid JSON body" }, 400);
      }

      if (typeof body.password !== "string" ||
          body.password !== env.DASHBOARD_PASSWORD) {
        return json({ error: "Incorrect admin password" }, 401);
      }

      const session = await createSession(env.DASHBOARD_PASSWORD);

      return json({ ok: true }, 200, {
        "Set-Cookie": `${SESSION_COOKIE}=${session}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_SECONDS}`
      });
    }

    if (url.pathname === "/api/logout" && request.method === "POST") {
      if (origin && origin !== url.origin) {
        return json({ error: "Invalid request origin" }, 403);
      }

      return json({ ok: true }, 200, {
        "Set-Cookie": `${SESSION_COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`
      });
    }

    if (url.pathname === "/api/me" && request.method === "GET") {
      if (!env.DASHBOARD_PASSWORD) {
        return json({
          authenticated: false,
          error: "Dashboard password is not configured"
        }, 500);
      }

      return json({
        authenticated: await validSession(request, env.DASHBOARD_PASSWORD)
      });
    }

    if (url.pathname === "/api/agent/run" && request.method === "POST") {
      if (origin && origin !== url.origin) {
        return json({ error: "Invalid request origin" }, 403);
      }

      if (!env.DASHBOARD_PASSWORD ||
          !(await validSession(request, env.DASHBOARD_PASSWORD))) {
        return json({ error: "Please log in first" }, 401);
      }

      if (!env.GITHUB_TOKEN) {
        return json({ error: "GITHUB_TOKEN secret is not configured" }, 500);
      }

      const githubResponse = await fetch(
        "https://api.github.com/repos/jtrawatconnect-hub/lead-tool/actions/workflows/projectpilot-agent.yml/dispatches",
        {
          method: "POST",
          headers: {
            "Accept": "application/vnd.github+json",
            "Authorization": `Bearer ${env.GITHUB_TOKEN}`,
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "ProjectPilot-AI-Dashboard",
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ ref: "main" })
        }
      );

      if (githubResponse.status !== 204) {
        const details = await githubResponse.text();

        return json({
          error: `GitHub workflow dispatch failed (${githubResponse.status})`,
          details: details.slice(0, 500)
        }, 502);
      }

      return json({
        ok: true,
        message: "AI Agent workflow triggered"
      });
    }

    return json({ error: "Not found" }, 404);
  }
};







}
};
