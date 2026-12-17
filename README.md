# Emanuel Medina — Personal Website

Live: https://emanuelmedinaaraujo.github.io/EmanuelMedinaWebsite/

Static site, no build step, deployed by GitHub Pages from `main`.

| Path | What |
|---|---|
| `index.html`, `styles.css`, `main.js` | The page and its UI (theme, section tracking, deep-dive dialogs) |
| `scene.js` | three.js 3D workcell: robot arm with analytic inverse kinematics and clickable exhibits |
| `wc.js` | Media queries, current section and events shared by `main.js` and `scene.js` |
| `cv/` | Web CV; `cv/Emanuel-Medina-CV.pdf` is generated from it |
| `papers/` | Seminar papers and B.Sc. thesis (PDF), linked from the page |
| `llms.txt` | Summary for LLMs and AI tools ([llmstxt.org](https://llmstxt.org)) |
| `assets/` | Self-hosted fonts, three.js r170 (trimmed, `assets/vendor/three.min.js`), images with smaller `-360`/`-640`/`-800`… variants for `srcset`, favicon, social preview |
| `tools/` | `build-three.sh` rebuilds the trimmed three.js from `three-entry.js` (needs Node.js) |

GitHub Pages lets browsers cache files for 10 minutes, so a deploy can take that long to reach returning visitors.

## Local preview

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Rebuild three.js

`assets/vendor/three.min.js` holds only the three.js classes `scene.js` uses. After using a new one in `scene.js`, add it to `tools/three-entry.js` and run:

```sh
sh tools/build-three.sh
```

## Regenerate the CV PDF

```sh
google-chrome --headless=new --no-pdf-header-footer --print-to-pdf=cv/Emanuel-Medina-CV.pdf "file://$PWD/cv/index.html"
```

## Notes

- No third-party requests at runtime (fonts and three.js are self-hosted, for GDPR).
- No cookies, no analytics.
- Without WebGL, or with JavaScript off, the page falls back to a readable text layout.
- The 3D cell is built after first paint, in steps, and fades in when ready. Its render loop stops after 8 s without input, while a dialog is open and in background tabs.
- Phone number and street address are intentionally not published.
- A GitHub Action checks links on every pull request and push to `main`.
