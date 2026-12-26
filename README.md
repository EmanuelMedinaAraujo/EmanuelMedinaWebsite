# Emanuel Medina — Personal Website

Live: https://emanuelmedinaaraujo.github.io/EmanuelMedinaWebsite/

Static site, deployed by GitHub Pages from `main`.

| Path | What |
|---|---|
| `index.html` | Home: greeting, DYNA4 clip, selected work, contact |
| `projects.html`, `vector.html`, `about.html` | Projects, work at Vector, about |
| `thesis.html`, `learnassist.html`, `loveneverdies.html`, `schafplay.html`, `fitfinder.html`, `dyna4.html`, `vscenecreator.html` | One page per project with its write-up |
| `legal.html` | Impressum und Datenschutz |
| `styles.css` | Shared styles. Pages carry a copy of the rules they use: run `python3 tools/inline.py` after changing it |
| `script.js`, `arm.js` | The menu, section marker, clip controls and page preloading; the arm drawing on the thesis page |
| `tools/inline.py` | Copies `styles.css` into every page, so the first paint needs one request |
| `cv/` | Web CV; `cv/Emanuel-Medina-CV.pdf` is generated from it |
| `papers/` | Seminar papers and B.Sc. thesis (PDF), linked from the pages |
| `llms.txt` | Summary for LLMs and AI tools ([llmstxt.org](https://llmstxt.org)) |
| `assets/` | Self-hosted fonts, the DYNA4 clip (`dyna4-clip*`: AV1, then HEVC, then H.264; a smaller crop for phones; the scenery is softly blurred so the files stay small), images with smaller `-360`/`-800`… variants for `srcset`, favicon, social preview |

GitHub Pages lets browsers cache files for 10 minutes, so a deploy can take that long to reach returning visitors. `script.js` and `arm.js` carry a `?v=` query; raise it in every page when they change. Pictures come as AVIF with a WebP fallback; the `-sub` fonts hold only the characters the site uses (basic Latin, German umlauts, common punctuation).

## Local preview

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Regenerate the CV PDF

```sh
google-chrome --headless=new --no-pdf-header-footer --print-to-pdf=cv/Emanuel-Medina-CV.pdf "file://$PWD/cv/index.html"
```

## Notes

- No third-party requests at runtime (fonts and video are self-hosted, for GDPR).
- No cookies, no analytics.
- Every page works with JavaScript off and respects reduced motion.
- Phone number and street address are intentionally not published.
- A GitHub Action checks links on every pull request and push to `main`.
