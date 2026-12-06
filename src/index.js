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
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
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
<title>ProjectPilot AI Dashboard</title>
<style>
*{box-sizing:border-box}
body{font-family:Arial;background:#101827;color:white;margin:0;padding:20px}
main{max-width:750px;margin:25px auto;background:#1d293b;padding:22px;border-radius:14px}
h1{color:#fff}
h2{font-size:19px;margin-top:25px}
input,button{width:100%;padding:13px;margin:8px 0;border-radius:8px;border:0}
button{background:#3478f6;color:white;font-weight:bold;cursor:pointer}
button.secondary{background:#34445b}
button:disabled{opacity:.5}
#report{background:#101827;padding:15px;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6;max-height:550px;overflow:auto}
.item{background:#26364c;padding:12px;border-radius:8px;margin:8px 0}
small{color:#bdc9d9}
.hidden{display:none}
</style>
</head>
<body>
<main>
<h1>ProjectPilot AI</h1>
<p>Private AI Agent Dashboard</p>

<section id="login">
<h2>Admin Login</h2>
<input id="password" type="password" placeholder="Admin Password">
<button onclick="login()">Login</button>
</section>

<section id="dashboard" class="hidden">
<h2>Welcome, Admin</h2>

<button onclick="runAgent()">Run AI Agent</button>
<button class="secondary" onclick="loadReports()">Refresh Reports</button>

<p id="status">Ready</p>

<h2>Latest AI Report</h2>
<button class="secondary" onclick="loadLatest()">View Latest Report</button>

<h2>Report History</h2>
<div id="history">Loading reports...</div>

<h2>Report Viewer</h2>
<div id="report">Select a report to view it.</div>

<button class="secondary" onclick="logout()">Logout</button>
</section>
</main>

<script>
async function call(path, body) {
  const r = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: {"Content-Type":"application/json"},
    body: body ? JSON.stringify(body) : undefined
  });

  const data = await r.json();

  if (!r.ok) throw new Error(data.error || "Request failed");
  return data;
}

async function login() {
  try {
    await call("/api/login", {
      password: document.getElementById("password").value
    });
    location.reload();
  } catch(e) {
    alert(e.message);
  }
}

async function logout() {
  try {
    await call("/api/logout", {});
    location.reload();
  } catch(e) {
    alert(e.message);
  }
}

async function runAgent() {
  const status = document.getElementById("status");
  status.textContent = "Starting Agent...";

  try {
    const result = await call("/api/agent/run", {});
    status.textContent = result.message;
  } catch(e) {
    status.textContent = "Error: " + e.message;
  }
}

async function loadReports() {
  const history = document.getElementById("history");
  history.textContent = "Loading reports...";

  try {
    const data = await call("/api/reports");

    history.replaceChildren();

    if (!data.reports.length) {
      history.textContent = "No reports found yet.";
      return;
    }

    data.reports.forEach(item => {
      const button = document.createElement("button");
      button.className = "secondary";
      button.textContent = item.name;
      button.onclick = () => openReport(item.path);
      history.appendChild(button);
    });

    document.getElementById("status").textContent =
      data.reports.length + " reports found";
  } catch(e) {
    history.textContent = "Error: " + e.message;
  }
}

async function openReport(path) {
  const viewer = document.getElementById("report");
  viewer.textContent = "Loading report...";

  try {
    const data = await call(
      "/api/report?path=" + encodeURIComponent(path)
    );
    viewer.textContent = data.content;
  } catch(e) {
    viewer.textContent = "Error: " + e.message;
  }
}

async function loadLatest() {
  try {
    const data = await call("/api/reports");

    if (!data.reports.length) {
      document.getElementById("report").textContent =
        "No reports found yet.";
      return;
    }

    await openReport(data.reports[0].path);
  } catch(e) {
    document.getElementById("report").textContent = e.message;
  }
}

(async function() {
  try {
    await call("/api/me");
    document.getElementById("login").classList.add("hidden");
    document.getElementById("dashboard").classList.remove("hidden");
    await loadReports();
  } catch(e) {
    document.getElementById("login").classList.remove("hidden");
  }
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
      return Response.json(
        { error: "Worker secrets are missing" },
        { status: 500, headers }
      );
    }

    if (
      ["POST"].includes(request.method) &&
      ["/api/login", "/api/logout", "/api/agent/run"].includes(url.pathname)
    ) {
      if (request.headers.get("Origin") !== url.origin) {
        return Response.json(
          { error: "Invalid request origin" },
          { status: 403, headers }
        );
      }
    }

    if (request.method === "POST" && url.pathname === "/api/login") {
      const body = await request.json().catch(() => ({}));

      if (body.password !== env.DASHBOARD_PASSWORD) {
        return Response.json(
          { error: "Incorrect password" },
          { status: 401, headers }
        );
      }

      const expiry = Date.now() + 8 * 60 * 60 * 1000;
      const signature = await signSession(
        env.DASHBOARD_PASSWORD,
        expiry
      );

      return Response.json({ ok: true }, {
        headers: {
          ...headers,
          "Set-Cookie": `pp_session=${expiry}.${signature}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`
        }
      });
    }

    const authenticated = await checkSession(
      request,
      env.DASHBOARD_PASSWORD
    );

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

    if (!authenticated) {
      return Response.json(
        { error: "Login required" },
        { status: 401, headers }
      );
    }

    const githubHeaders = {
      "Authorization": `Bearer ${env.GITHUB_TOKEN}`,
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "ProjectPilot-Cloudflare"
    };

    if (request.method === "GET" && url.pathname === "/api/reports") {
      const response = await fetch(
        "https://api.github.com/repos/jtrawatconnect-hub/lead-tool/contents/reports?ref=main",
        { headers: githubHeaders }
      );

      if (!response.ok) {
        return Response.json(
          { error: "Could not load reports from GitHub. Check token permissions and reports folder." },
          { status: 502, headers }
        );
      }

      const files = await response.json();

      if (!Array.isArray(files)) {
        return Response.json(
          { error: "Reports folder response was invalid" },
          { status: 502, headers }
        );
      }

      const reports = files
        .filter(file =>
          file.type === "file" &&
          /^AGENT_REPORT_[\d_-]+\.md$/.test(file.name)
        )
        .map(file => ({
          name: file.name,
          path: file.path
        }))
        .sort((a, b) => b.name.localeCompare(a.name));

      return Response.json({ reports }, { headers });
    }

    if (request.method === "GET" && url.pathname === "/api/report") {
      const path = url.searchParams.get("path") || "";

      if (!/^reports\/AGENT_REPORT_[\d_-]+\.md$/.test(path)) {
        return Response.json(
          { error: "Invalid report path" },
          { status: 400, headers }
        );
      }

      const response = await fetch(
        "https://api.github.com/repos/jtrawatconnect-hub/lead-tool/contents/" +
        path.split("/").map(encodeURIComponent).join("/") +
        "?ref=main",
        { headers: githubHeaders }
      );

      if (!response.ok) {
        return Response.json(
          { error: "Could not open this report" },
          { status: 502, headers }
        );
      }

      const file = await response.json();

      if (!file.content || file.encoding !== "base64") {
        return Response.json(
          { error: "Report content is unavailable" },
          { status: 502, headers }
        );
      }

      const binary = atob(file.content.replace(/\s/g, ""));
      const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
      const content = new TextDecoder().decode(bytes);

      return Response.json({ name: file.name, content }, { headers });
    }

    if (request.method === "POST" && url.pathname === "/api/agent/run") {
      const response = await fetch(
        "https://api.github.com/repos/jtrawatconnect-hub/lead-tool/actions/workflows/projectpilot-agent.yml/dispatches",
        {
          method: "POST",
          headers: githubHeaders,
          body: JSON.stringify({ ref: "main" })
        }
      );

      if (response.status !== 204) {
        return Response.json(
          { error: "GitHub could not start the Agent. Check token permissions and workflow." },
          { status: 502, headers }
        );
      }

      return Response.json({
        ok: true,
        message: "Agent workflow start request accepted. Check GitHub Actions."
      }, { headers });
    }

    return Response.json(
      { error: "Not found" },
      { status: 404, headers }
    );
  }
};
