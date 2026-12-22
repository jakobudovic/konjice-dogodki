# Konjice dogodki

An **unofficial** redesign concept of the events calendar of Slovenske Konjice, Slovenia
([original](https://www.slovenskekonjice.si/objave/43)). It is not affiliated with the municipality.
The UI is in Slovenian. Built with React and Vite, no backend.

## Data

`src/data/events.json` is a snapshot taken on 22 December 2026, plus invented events.
Invented ones have `"mock": true` and are marked "Izmišljen primer" in the UI.
The default view shows upcoming events relative to the visitor's date, so it empties as the snapshot ages.

## Run, test, build

```sh
npm install
npm run dev     # http://localhost:5173/konjice-dogodki/
npm test
npm run build   # output in dist/
```

Pushing to `main` deploys to GitHub Pages (the repository's Pages source must be set to "GitHub Actions").
