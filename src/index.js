export default {
  async fetch(request, env) {
async function signSession(password, expiry) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(String(expiry))
  );

  return btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function checkSession(request, password) {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(/pp_session=([^;]+)/);
  if (!match) return false;

  const parts = match[1].split(".");
  if (parts.length !== 2) return false;

  const expiry = Number(parts[0]);
  if (!Number.isFinite(expiry) || expiry < Date.now()) return false;

  const expected = await signSession(password, expiry);
  return parts[1] === expected;
}

const page = `<!doctype html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ProjectPilot AI</title>
<style>
body{font-family:Arial;background:#101827;color:white;margin:0;padding:25px}
main{max-width:600px;margin:50px auto;background:#1d293b;padding:25px;border-radius:14px}
input,button{box-sizing:border-box;width:100%;padding:14px;margin:9px 0;border-radius:8px;border:0}
button{background:#3478f6;color:white;font-weight:bold}
small{color:#bdc9d9}
</style>
</head>
<body>
<main>
<h1>ProjectPilot AI</h1>
<p>Private AI Agent Dashboard</p>
<section id="login">
<h3>Admin Login</h3>
<input id="password" type="password" placeholder="Admin Password">
<button onclick="login()">Login</button>
</section>
<section id="dashboard" hidden>
<h3>Welcome, Admin</h3>
<p>ProjectPilot AI Agent</p>
<button onclick="runAgent()">Run AI Agent</button>
<button onclick="logout()">Logout</button>
<p id="status">Ready</p>
</section>
</main>
<script>
async function call(path,body){
 const r=await fetch(path,{
  method:body?"POST":"GET",
  headers:{"Content-Type":"application/json"},
  body:body?JSON.stringify(body):undefined
 });
 const data=await r.json();
 if(!r.ok) throw new Error(data.error||"Request failed");
 return data;
}
async function login(){
 try{
  await call("/api/login",{password:document.getElementById("password").value});
  location.reload();
 }catch(e){alert(e.message)}
}
async function logout(){
 await call("/api/logout",{});
 location.reload();
}
async function runAgent(){
 const s=document.getElementById("status");
 s.textContent="Starting Agent...";
 try{
  const result=await call("/api/agent/run",{});
  s.textContent=result.message;
 }catch(e){s.textContent="Error: "+e.message}
}
(async()=>{
 try{
  await call("/api/me");
  document.getElementById("login").hidden=true;
  document.getElementById("dashboard").hidden=false;
 }catch(e){}
})();
</script>
</body>
</html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const headers = {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    };

    if (request.method === "GET" && url.pathname === "/") {
      return new Response(page, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          "X-Frame-Options": "DENY",
          "Referrer-Policy": "no-referrer"
        }
      });
    }

    if (request.method === "GET" && url.pathname === "/api/health") {
      return Response.json({
        ok: true,
        name: "ProjectPilot AI",
        status: "Worker is running"
      });
    }

    if (!env.DASHBOARD_PASSWORD || !env.GITHUB_TOKEN) {
      return Response.json({ error: "Worker secrets are missing" }, { status: 500 });
    }

    if (["/api/login", "/api/logout", "/api/agent/run"].includes(url.pathname)) {
      if (request.headers.get("Origin") !== url.origin) {
        return Response.json({ error: "Invalid request origin" }, { status: 403 });
      }
    }

    if (request.method === "POST" && url.pathname === "/api/login") {
      const body = await request.json().catch(() => ({}));
      if (body.password !== env.DASHBOARD_PASSWORD) {
        return Response.json({ error: "Incorrect password" }, { status: 401 });
      }

      const expiry = Date.now() + 8 * 60 * 60 * 1000;
      const signature = await signSession(env.DASHBOARD_PASSWORD, expiry);

      return Response.json({ ok: true }, {
        headers: {
          ...headers,
          "Set-Cookie": pp_session=${expiry}.${signature}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800
        }
      });
    }

    const authenticated = await checkSession(request, env.DASHBOARD_PASSWORD);

    if (request.method === "GET" && url.pathname === "/api/me") {
      return authenticated
        ? Response.json({ authenticated: true })
        : Response.json({ error: "Login required" }, { status: 401 });
    }

    if (request.method === "POST" && url.pathname === "/api/logout") {
      return Response.json({ ok: true }, {
        headers: {
          ...headers,
          "Set-Cookie": "pp_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"
        }
      });
    }

    if (request.method === "POST" && url.pathname === "/api/agent/run") {
      if (!authenticated) {
        return Response.json({ error: "Login required" }, { status: 401 });
      }

      const response = await fetch(
        "https://api.github.com/repos/jtrawatconnect-hub/lead-tool/actions/workflows/projectpilot-agent.yml/dispatches",
        {
          method: "POST",
          headers: {
            "Authorization": Bearer ${env.GITHUB_TOKEN},
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "ProjectPilot-Cloudflare"
          },
          body: JSON.stringify({ ref: "main" })
        }
      );

      if (response.status !== 204) {
        return Response.json({
          error: "GitHub could not start the Agent. Check token permissions and workflow."
        }, { status: 502 });
      }

      return Response.json({
        ok: true,
        message: "Agent workflow start request accepted. Check GitHub Actions."
      });
    }

    return Response.json({ error: "Not found" }, { status: 404 });
  }
};

