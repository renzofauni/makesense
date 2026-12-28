const crypto = require("node:crypto");

function readCookie(header, name) {
  const item = (header || "").split(";").map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
  return item ? decodeURIComponent(item.slice(name.length + 1)) : "";
}

function equalState(left, right) {
  const a = Buffer.from(left || "");
  const b = Buffer.from(right || "");
  return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
}

function errorPage(res, status, message) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  return res.status(status).send(`<!doctype html><html lang="en"><meta charset="utf-8"><title>Sign-in failed</title><body><p>${message}</p><script>window.close()</script></body></html>`);
}

module.exports = async (req, res) => {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).send("Method not allowed");
  }

  const url = new URL(req.url, "https://dev.makesense.co.nz");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieState = readCookie(req.headers.cookie, "makesense_cms_state");
  res.setHeader("Set-Cookie", "makesense_cms_state=; HttpOnly; Secure; SameSite=Lax; Path=/api/auth; Max-Age=0");

  if (!equalState(state, cookieState)) return errorPage(res, 400, "The sign-in request expired. Close this window and try again.");
  if (!code) return errorPage(res, 400, "GitHub did not return an authorization code.");
  if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET) {
    return errorPage(res, 503, "GitHub OAuth is not configured.");
  }

  try {
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: "https://dev.makesense.co.nz/api/auth/callback",
      }),
    });
    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || !tokenData.access_token) {
      return errorPage(res, 502, "GitHub sign-in could not be completed. Close this window and try again.");
    }

    const payload = JSON.stringify({ token: tokenData.access_token, provider: "github" }).replace(/</g, "\\u003c");
    const message = JSON.stringify(`authorization:github:success:${payload}`).replace(/</g, "\\u003c");
    const html = `<!doctype html>
      <html lang="en"><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>Signing in</title>
      <body><p>Returning to MakeSense CMS...</p><script>
        (function () {
          var expectedOrigin = window.location.origin;
          var message = ${message};
          function receiveMessage(event) {
            if (event.source !== window.opener || event.origin !== expectedOrigin || event.data !== "authorizing:github") return;
            window.opener.postMessage(message, event.origin);
            window.removeEventListener("message", receiveMessage);
            window.close();
          }
          window.addEventListener("message", receiveMessage);
          if (window.opener) window.opener.postMessage("authorizing:github", expectedOrigin);
        })();
      </script></body></html>`;

    res.setHeader("Cache-Control", "no-store, max-age=0");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(200).send(html);
  } catch {
    return errorPage(res, 502, "GitHub sign-in could not be completed. Close this window and try again.");
  }
};
