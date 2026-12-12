# LinkedIn Badge Generator

**Live:** https://0535manideep.github.io/linkedin-badge-generator/

A small badge generator for LinkedIn posts and profiles. Fill in a name, role,
event and date, preview the badge live, and download it as SVG or PNG.

Plain HTML, CSS and JavaScript. No framework, no build step, no dependencies.

## Features

- Live SVG preview that updates as you type
- Three badge types: Nameplate, Open to Work, Certificate
- Three formats: Nameplate (800x300), Square post (1080x1080), Banner (1584x396)
- Three styles: LinkedIn blue, Classic navy, Minimal outline
- Optional photo upload, downscaled and embedded in the SVG (or an initials monogram without one)
- Download as SVG (vector) or PNG (2x render through canvas)
- Copy the SVG code to the clipboard
- All user text is set with `textContent`, never `innerHTML`, so input is
  displayed as text and cannot inject markup

## Run

```bash
python -m http.server 8770
```

Then open http://localhost:8770/ (opening `index.html` directly also works).

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Form, preview panel, download buttons |
| `style.css` | Layout, responsive grid, focus states |
| `script.js` | SVG construction, date formatting, downloads |

## Limits

- Text is not auto-shrunk: very long names can run wide. Inputs are capped at
  40-60 characters.
- PNG export depends on the browser drawing an SVG into canvas, which all
  current Chrome, Firefox and Safari do.
- No server, no saved history. Nothing leaves your browser.

## Author

Manideep Daram
Portfolio: https://0535manideep.github.io/manideepdaram/
GitHub: https://github.com/0535MANIDEEP
