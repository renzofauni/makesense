const crypto = require("node:crypto");

module.exports = (req, res) => {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).send("Method not allowed");
  }

  const clientId = process.env.GITHUB_CLIENT_ID;
  if (!clientId) return res.status(503).send("GitHub OAuth is not configured.");

  const state = crypto.randomBytes(32).toString("hex");
  const callbackUrl = "https://dev.makesense.co.nz/api/auth/callback";
  const authorizeUrl = new URL("https://github.com/login/oauth/authorize");
  authorizeUrl.searchParams.set("client_id", clientId);
  authorizeUrl.searchParams.set("redirect_uri", callbackUrl);
  authorizeUrl.searchParams.set("scope", "public_repo");
  authorizeUrl.searchParams.set("state", state);

  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Set-Cookie", `makesense_cms_state=${state}; HttpOnly; Secure; SameSite=Lax; Path=/api/auth; Max-Age=300`);
  return res.redirect(302, authorizeUrl.toString());
};
