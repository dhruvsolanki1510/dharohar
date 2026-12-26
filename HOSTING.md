# Hosting the Dharohar prototype (Netlify or Vercel)

The whole prototype is one file: `site/index.html`. No build step and no server code are needed.

## Netlify (easiest)
1. Go to app.netlify.com and sign in (a free account is enough).
2. Choose **Add new site → Deploy manually**.
3. Drag the `site` folder onto the page.
4. Netlify gives you an address such as `https://something.netlify.app`. Rename it under **Site configuration → Change site name** (for example `dharohar-dhruv`).
5. Optional: add your own domain under **Domain management**.

## Vercel
1. Go to vercel.com and sign in.
2. Create a new project and upload the `site` folder, or push the folder to a GitHub repository and import it.
3. Framework preset: **Other**. Build command: none. Output directory: `.` (the folder that contains `index.html`).
4. Deploy. You get a `https://….vercel.app` address.

## What works where
| Feature | Hosted (Netlify/Vercel) | claude.ai version |
|---|---|---|
| Sign up, log in, log out, languages | Yes | Yes |
| Vaults, sharing, photos, organisations, offline pinning | Yes | Yes |
| Downloads | Yes (normal browser download) | Yes |
| AI summaries and Ask Dharohar | Shows a note: AI runs in the full version | Yes (uses the viewer's Claude account) |
| PDF page previews | Yes (loads pdf.js from cdnjs) | Yes |

Data is saved in each visitor's own browser on their device. Suggest visitors use test files, not real ID documents.

## Changing the prototype
The readable source is in `source/`. After editing, run `python3 build.py` in that folder to rebuild `index.html`, then copy it into `site/`.
