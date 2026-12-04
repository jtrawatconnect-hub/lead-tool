export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const headers = {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers });
    }

    if (url.pathname === "/api/health") {
      return Response.json({
        ok: true,
        name: "ProjectPilot AI",
        status: "Worker is running"
      }, { headers });
    }

    return Response.json({
      name: "ProjectPilot AI",
      message: "Welcome to ProjectPilot AI API",
      health: "/api/health"
    }, { headers });
  }
};
