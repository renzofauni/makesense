# MakeSense Website

A lightweight static website for MakeSense. The site has Home, Expertise, Contact, and Journal pages and is hosted on Vercel.

## Pages

- `index.html` - Home
- `services.html` - Services
- `contact.html` - Contact
- `blog.html` - Journal listing
- `article.html` - Journal post view
- `admin/index.html` - GitHub-backed journal CMS

## Local Preview

```bash
npm run dev
```

Open `http://localhost:4173`.

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel, choose **New Project** and import the repository.
3. Leave the framework preset as **Other** or **Static**.
4. Leave the build command empty.
5. Set the output directory to `.`.
6. Deploy.

The included `vercel.json` enables clean URLs, so `/services`, `/contact`, and `/blog` resolve to their pages after deployment.

## Notes

- The site is intentionally static, so there are no paid hosting requirements.
- The contact form currently uses `mailto:lets@makesense.co.nz`.
- Brand and decorative SVG assets live in `assets/`.
- The shared footer is rendered by `script.js` on every page. Include that script on new pages to keep the footer consistent and the copyright year current.
- The journal CMS uses GitHub OAuth and commits posts and uploads through Decap CMS. Add `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` to the Vercel project's Production environment before sign-in is available. The OAuth app callback URL is `https://makesense.co.nz/api/auth/callback`.
- Journal drafts use Decap's GitHub editorial workflow. Publishing merges the post's pull request to `main`, which triggers a Vercel deployment.
- The `dev` hostname is intended for Vercel Preview deployments from the `dev` branch. Configure the GitHub OAuth app callback as `https://dev.makesense.co.nz/api/auth/callback`; its client ID and secret must be available to Preview deployments in Vercel.
