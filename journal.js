function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

function formatDate(value) {
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("en-NZ", { dateStyle: "long" }).format(date);
}

function assetPath(value) {
  if (!value) return "";
  return value.startsWith("/") ? value : `/${value}`;
}

function safeLink(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:", "mailto:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

function renderArticleText(value) {
  return String(value || "").split(/\n\s*\n/).filter(Boolean).map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br />")}</p>`).join("");
}

function renderCard(post) {
  const body = post.body || "";
  const image = assetPath(post.images?.[0]);
  const thumbnail = image
    ? `<img src="${escapeHtml(image)}" alt="" loading="lazy" />`
    : `<div class="journal-card-placeholder" aria-hidden="true"><img src="assets/asterisk-sage.svg" alt="" /></div>`;
  const summary = body.replace(/\s+/g, " ").trim().slice(0, 150);
  const articleUrl = `article.html?slug=${encodeURIComponent(post.slug)}`;
  return `
    <article class="journal-card">
      <a class="journal-card-image" href="${articleUrl}" tabindex="-1" aria-hidden="true">${thumbnail}</a>
      <div class="journal-card-copy">
        <p class="journal-card-date">${escapeHtml(formatDate(post.date))}</p>
        <h2><a href="${articleUrl}">${escapeHtml(post.title)}</a></h2>
        ${summary ? `<p class="journal-card-summary">${escapeHtml(summary)}${body.length > 150 ? "..." : ""}</p>` : ""}
        <a class="journal-card-link" href="${articleUrl}">Read post <span aria-hidden="true">→</span></a>
      </div>
    </article>
  `;
}

async function loadPosts() {
  try {
    const response = await fetch("/content/journal.json", { cache: "no-store" });
    if (!response.ok) return [];
    const content = await response.json();
    return Array.isArray(content.posts) ? content.posts.filter((post) => post.published && post.title && post.slug) : [];
  } catch {
    return [];
  }
}

const journalGrid = document.querySelector("#journal-grid");
const articleRoot = document.querySelector("#article-content");

loadPosts().then((posts) => {
  posts.sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  if (journalGrid) {
    journalGrid.innerHTML = posts.length
      ? posts.map(renderCard).join("")
      : '<div class="journal-empty"><p class="kicker"><span></span>More soon</p><h2>Good ideas take a little space.</h2></div>';
  }

  if (!articleRoot) return;
  const slug = new URLSearchParams(window.location.search).get("slug");
  const post = posts.find((item) => item.slug === slug);
  if (!post) {
    articleRoot.innerHTML = '<section class="article-missing"><p class="kicker"><span></span>Journal</p><h1>This post is not here.</h1><a class="pill pill-outline pill-large" href="blog.html">Back to journal</a></section>';
    return;
  }

  document.title = `${post.title} | MakeSense Journal`;
  const links = (post.links || []).map((link) => {
    const href = safeLink(link.url);
    if (!href || !link.label) return "";
    return `<a class="article-resource" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(link.label)}</span><span aria-hidden="true">↗</span></a>`;
  }).join("");
  const images = (post.images || []).map((image, index) => {
    const src = assetPath(image);
    return src ? `<figure><img src="${escapeHtml(src)}" alt="${escapeHtml(post.title)}, image ${index + 1}" loading="lazy" /></figure>` : "";
  }).join("");

  articleRoot.innerHTML = `
    <article class="journal-article">
      <a class="article-back" href="blog.html">← Journal</a>
      <p class="journal-card-date">${escapeHtml(formatDate(post.date))}</p>
      <h1>${escapeHtml(post.title)}</h1>
      <div class="article-body">${renderArticleText(post.body)}</div>
      ${links ? `<section class="article-resources"><h2>Links</h2>${links}</section>` : ""}
      ${images ? `<section class="article-gallery" aria-label="Image gallery">${images}</section>` : ""}
    </article>
  `;
});
