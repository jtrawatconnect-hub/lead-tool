const OWNER = "jtrawatconnect-hub";
const REPO = "lead-tool";
const WORKFLOW = "projectpilot-agent.yml";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });

function base64url(bytes) {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64url(value) {
  value = value.replace(/-/g, "+").replace(/_/g, "/");
  while (value.length % 4) value += "=";
  const binary = atob(value);
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}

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
  return `${expiry}.${base64url(new Uint8Array(signature))}`;
}

async function checkSession(request, password) {
  try {
    const cookie = request.headers.get("Cookie") || "";
    const match = cookie.match(/(?:^|;\s*)pp_session=([^;]+)/);
    if (!match) return false;

    const parts = match[1].split(".");
    if (parts.length !== 2) return false;

    const expiry = Number(parts[0]);
    if (!Number.isFinite(expiry) || expiry < Date.now()) return false;

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    return await crypto.subtle.verify(
      "HMAC",
      key,
      fromBase64url(parts[1]),
      new TextEncoder().encode(String(expiry))
    );
  } catch {
    return false;
  }
}

function sameOrigin(request) {
  const origin = request.headers.get("Origin");
  return !origin || origin === new URL(request.url).origin;
}

function page() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ProjectPilot AI Dashboard</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#101827;color:#edf2f7;font-family:Arial,sans-serif;padding:18px}
main{max-width:850px;margin:25px auto}
.card{background:#1d293b;border:1px solid #35445b;border-radius:13px;padding:18px;margin:14px 0}
h1{font-size:25px}h2{font-size:19px;margin-top:0}
input,button{padding:12px;border-radius:8px;border:0;font-size:15px}
input{width:100%;margin:8px 0;background:#edf2f7;color:#111}
button{background:#2878e8;color:white;font-weight:bold;cursor:pointer;margin:5px 5px 5px 0}
button:disabled{opacity:.5;cursor:not-allowed}
.muted{color:#aebbd0;font-size:13px}
.status{font-size:19px;font-weight:bold}
.bar{height:10px;background:#34445b;border-radius:10px;overflow:hidden;margin:12px 0}
.fill{height:100%;width:0;background:#28bd83;transition:width .3s}
.step{padding:9px;border-bottom:1px solid #35445b;font-size:14px;overflow-wrap:anywhere}
pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#111c2b;padding:13px;border-radius:8px;min-height:80px}
.hidden{display:none}
a{color:#8ab4ff}
</style>
</head>
<body>
<main>
<h1>ProjectPilot AI Dashboard</h1>
<p class="muted">Private Admin Panel</p>

<section id="login" class="card">
<h2>Admin Login</h2>
<input id="password" type="password" placeholder="Dashboard password" autocomplete="current-password">
<button id="loginBtn" type="button">Login</button>
<p id="loginMsg" class="muted"></p>
</section>

<section id="dashboard" class="hidden">
<div class="card">
<h2>AI Agent Control</h2>
<button id="runBtn" type="button">Run AI Agent</button>
<button id="refreshBtn" type="button">Refresh</button>
<p id="actionMsg" class="muted"></p>
</div>

<div class="card">
<h2>Live Agent Progress</h2>
<div id="agentStatus" class="status">Checking status...</div>
<div class="bar"><div id="progress" class="fill"></div></div>
<p id="runInfo" class="muted">Loading latest run...</p>
<div id="steps"></div>
<p class="muted">Automatic refresh every 8 seconds</p>
</div>

<div class="card">
<h2>Latest AI Report</h2>
<button id="refreshReportsBtn" type="button">Refresh Reports</button>
<div id="latestReport" class="muted">Loading...</div>
</div>

<div class="card">
<h2>Report History</h2>
<div id="reports">Loading...</div>
</div>

<div class="card">
<h2>Report Viewer</h2>
<pre id="viewer">Select a report to view it.</pre>
</div>

<div class="card" style="text-align:center">
<button id="logoutBtn" type="button">Logout</button>
</div>
</section>
</main>

<script>
const $ = id => document.getElementById(id);

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed (" + response.status + ")");
  return data;
}

async function login() {
  $("loginMsg").textContent = "Logging in...";
  $("loginBtn").disabled = true;
  try {
    await api("/api/login", {
      method: "POST",
      body: JSON.stringify({ password: $("password").value })
    });
    $("password").value = "";
    await showDashboard();
  } catch (e) {
    $("loginMsg").textContent = e.message;
  } finally {
    $("loginBtn").disabled = false;
  }
}

async function showDashboard() {
  $("login").classList.add("hidden");
  $("dashboard").classList.remove("hidden");
  await refreshAll();
}

async function logout() {
  try { await api("/api/logout", { method: "POST" }); } catch {}
  $("dashboard").classList.add("hidden");
  $("login").classList.remove("hidden");
  $("loginMsg").textContent = "Logged out.";
}

async function runAgent() {
  $("runBtn").disabled = true;
  $("actionMsg").textContent = "Starting AI Agent...";
  try {
    await api("/api/agent/run", { method: "POST", body: "{}" });
    $("actionMsg").textContent = "Agent start request accepted. Progress will update automatically.";
    await loadStatus();
  } catch (e) {
    $("actionMsg").textContent = e.message;
  } finally {
    $("runBtn").disabled = false;
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[c]));
}

async function loadStatus() {
  try {
    const d = await api("/api/agent/status");
    if (!d.run) {
      $("agentStatus").textContent = "No workflow run found";
      $("runInfo").textContent = d.diagnostic || "Run AI Agent to start a new run.";
      $("progress").style.width = "0%";
      $("steps").innerHTML = "";
      return;
    }

    const r = d.run;
    const status = r.conclusion || r.status || "unknown";
    $("agentStatus").textContent =
      status === "completed" ? "Completed: " + (r.conclusion || "") :
      status === "in_progress" ? "Agent is running..." :
      status === "queued" ? "Agent is queued..." : status;

    $("runInfo").textContent =
      "Run ID: " + r.id +
      " | Run #: " + (r.run_number || "-") +
      " | Branch: " + (r.branch || "-") +
      " | Event: " + (r.event || "-") +
      " | Started: " + (r.run_started_at || r.created_at || "Unknown") +
      " | Updated: " + (r.updated_at || "Unknown");

    if (r.html_url) {
      const link = document.createElement("a");
      link.href = r.html_url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Open this GitHub Actions run";
      link.style.display = "inline-block";
      link.style.marginTop = "8px";
      $("runInfo").appendChild(document.createTextNode(" | "));
      $("runInfo").appendChild(link);
    }

    const jobs = d.jobs || [];
    let allSteps = [];
    jobs.forEach(job => {
      allSteps.push({
        name: job.name,
        status: job.status,
        conclusion: job.conclusion,
        isJob: true
      });
      (job.steps || []).forEach(step => allSteps.push(step));
    });

    const completed = allSteps.filter(s =>
      s.status === "completed" || s.conclusion
    ).length;
    const total = allSteps.length;
    const percent = total ? Math.round(completed / total * 100) : 0;
    $("progress").style.width = percent + "%";

    $("steps").innerHTML = allSteps.length
      ? allSteps.map(s =>
          '<div class="step">' +
          (s.conclusion === "success" ? "✓ " :
           s.status === "in_progress" ? "⏳ " :
           s.conclusion === "failure" ? "✕ " : "○ ") +
          (s.isJob ? "JOB: " : "") +
          escapeHTML(s.name) + " — " +
          escapeHTML(s.conclusion || s.status || "waiting") +
          "</div>"
        ).join("")
      : '<p class="muted">Workflow steps will appear here.</p>';
  } catch (e) {
    $("agentStatus").textContent = "Status unavailable";
    $("runInfo").textContent = e.message;
  }
}

async function viewReport(name) {
  $("viewer").textContent = "Loading report: " + name;
  try {
    const d = await api("/api/report?name=" + encodeURIComponent(name));
    $("viewer").textContent = d.content || "Empty report";
    $("viewer").scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (e) {
    $("viewer").textContent = "Could not open report: " + e.message;
  }
}

async function loadReports() {
  $("reports").textContent = "Loading reports...";
  try {
    const d = await api("/api/reports");
    const files = d.files || [];
    if (!files.length) {
      $("reports").textContent = "No reports found yet.";
      $("latestReport").textContent = "No report available.";
      return;
    }

    // Build buttons with event listeners; avoids broken inline onclick quoting.
    $("reports").replaceChildren();
    files.forEach(f => {
      const row = document.createElement("div");
      row.className = "step";
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Open";
      button.addEventListener("click", () => viewReport(f.name));
      const filename = document.createElement("span");
      filename.textContent = " " + f.name;
      row.append(button, filename);
      $("reports").appendChild(row);
    });

    $("latestReport").replaceChildren();
    const latestButton = document.createElement("button");
    latestButton.type = "button";
    latestButton.textContent = "Open latest report: " + files[0].name;
    latestButton.addEventListener("click", () => viewReport(files[0].name));
    $("latestReport").appendChild(latestButton);
  } catch (e) {
    $("reports").textContent = e.message;
    $("latestReport").textContent = e.message;
  }
}

async function refreshAll() {
  await Promise.all([loadStatus(), loadReports()]);
}

$("loginBtn").addEventListener("click", login);
$("password").addEventListener("keydown", e => {
  if (e.key === "Enter") login();
});
$("runBtn").addEventListener("click", runAgent);
$("refreshBtn").addEventListener("click", refreshAll);
$("logoutBtn").addEventListener("click", logout);
$("refreshReportsBtn").addEventListener("click", loadReports);

(async function init() {
  try {
    const d = await api("/api/me");
    if (d.authenticated) await showDashboard();
  } catch {}
})();

setInterval(() => {
  if (!$("dashboard").classList.contains("hidden")) loadStatus();
}, 8000);
</script>
</body>
</html>`;
}

async function github(path, token, options = {}) {
  const response = await fetch("https://api.github.com" + path, {
    ...options,
    headers: {
      "Authorization": "Bearer " + token,
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "ProjectPilot-AI",
      ...(options.headers || {})
    }
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "GitHub API error: " + response.status);
  }
  return data;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    if (path === "/api/health" && method === "GET") {
      return json({ ok: true, name: "ProjectPilot AI API" });
    }

    if (path === "/" && method === "GET") {
      return new Response(page(), {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store"
        }
      });
    }

    if (!env.DASHBOARD_PASSWORD) {
      return json({ error: "DASHBOARD_PASSWORD secret is missing" }, 500);
    }

    if (path === "/api/login" && method === "POST") {
      if (!sameOrigin(request)) return json({ error: "Invalid origin" }, 403);
      try {
        const body = await request.json();
        if (body.password !== env.DASHBOARD_PASSWORD) {
          return json({ error: "Incorrect password" }, 401);
        }

        const expiry = Date.now() + 24 * 60 * 60 * 1000;
        const session = await signSession(env.DASHBOARD_PASSWORD, expiry);
        return new Response(JSON.stringify({ ok: true }), {
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": "no-store",
            "Set-Cookie": "pp_session=" + session +
              "; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=86400"
          }
        });
      } catch {
        return json({ error: "Login failed" }, 400);
      }
    }

    if (path === "/api/me" && method === "GET") {
      const authenticated = await checkSession(request, env.DASHBOARD_PASSWORD);
      return json({ authenticated });
    }

    if (path === "/api/logout" && method === "POST") {
      if (!sameOrigin(request)) return json({ error: "Invalid origin" }, 403);
      return new Response(JSON.stringify({ ok: true }), {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
          "Set-Cookie": "pp_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"
        }
      });
    }

    const authenticated = await checkSession(request, env.DASHBOARD_PASSWORD);
    if (!authenticated) return json({ error: "Unauthorized. Please login." }, 401);

    if (!env.GITHUB_TOKEN) {
      return json({ error: "GITHUB_TOKEN secret is missing" }, 500);
    }

    try {
      if (path === "/api/agent/run" && method === "POST") {
        if (!sameOrigin(request)) return json({ error: "Invalid origin" }, 403);
        await github(
          `/repos/${OWNER}/${REPO}/actions/workflows/${WORKFLOW}/dispatches`,
          env.GITHUB_TOKEN,
          {
            method: "POST",
            body: JSON.stringify({ ref: "main" })
          }
        );
        return json({ ok: true, message: "Agent workflow dispatched" });
      }

      if (path === "/api/agent/status" && method === "GET") {
        const data = await github(
          `/repos/${OWNER}/${REPO}/actions/workflows/${WORKFLOW}/runs?per_page=20`,
          env.GITHUB_TOKEN
        );

        const runs = data.workflow_runs || [];
        const run = runs.find(item => item.event === "workflow_dispatch") || runs[0];
        if (!run) {
          return json({
            run: null,
            jobs: [],
            diagnostic: "GitHub returned no runs for this workflow. Check Actions read permission and workflow filename."
          });
        }

        const jobsData = await github(
          `/repos/${OWNER}/${REPO}/actions/runs/${run.id}/jobs?per_page=100`,
          env.GITHUB_TOKEN
        );

        return json({
          run: {
            id: run.id,
            run_number: run.run_number,
            run_attempt: run.run_attempt,
            name: run.name,
            event: run.event,
            branch: run.head_branch,
            status: run.status,
            conclusion: run.conclusion,
            created_at: run.created_at,
            run_started_at: run.run_started_at,
            updated_at: run.updated_at,
            html_url: run.html_url
          },
          jobs: (jobsData.jobs || []).map(job => ({
            name: job.name,
            status: job.status,
            conclusion: job.conclusion,
            started_at: job.started_at,
            completed_at: job.completed_at,
            steps: job.steps || []
          }))
        });
      }

      if (path === "/api/reports" && method === "GET") {
        const files = await github(
          `/repos/${OWNER}/${REPO}/contents/reports?ref=main`,
          env.GITHUB_TOKEN
        );

        const reports = Array.isArray(files)
          ? files
              .filter(f => f.type === "file" && f.name.endsWith(".md"))
              .sort((a, b) => b.name.localeCompare(a.name))
              .map(f => ({ name: f.name, updated_at: f.updated_at }))
          : [];

        return json({ files: reports });
      }

      if (path === "/api/report" && method === "GET") {
        const name = url.searchParams.get("name") || "";
        if (
          !name.startsWith("AGENT_REPORT_") ||
          !name.endsWith(".md") ||
          name.includes("/") ||
          name.includes("..")
        ) {
          return json({ error: "Invalid report name" }, 400);
        }

        const data = await github(
          `/repos/${OWNER}/${REPO}/contents/reports/${encodeURIComponent(name)}?ref=main`,
          env.GITHUB_TOKEN
        );

        const base64 = (data.content || "").replace(/\s/g, "");
        const binary = atob(base64);
        const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
        const decoded = new TextDecoder("utf-8").decode(bytes);
        return json({ name, content: decoded });
      }

      return json({ error: "Not found" }, 404);
    } catch (error) {
      return json({ error: error.message || "Server error" }, 500);
    }
  }
};
