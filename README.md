# 🐾 Animath — Save the Animals!

A gentle multiplication game for kids who love animals. Find animals hidden on a
grassy map and solve a times-table problem (1×1 up to 12×12) to set each one free.
Bright, calm, Bluey-style colours, a friendly generated background tune, and it
works offline on iPad as an installable app (PWA).

## How it works
- **Home page** — pick a level (1–12). The level number is the biggest number that
  can appear (Level 7 → up to 7×7) **and** how many kinds of animals appear.
- **Each level** is a little grassy map. Walk the girl around with the on-screen
  **arrow pad** (or keyboard arrows / swiping) and stumble upon animals hiding in the
  bushes. When you reach one, solve the times-table problem to set it free. Some
  bushes are just leaves! Save all **10 animals** to beat the level.
- **Progress** is saved in your browser (localStorage): how many times each level was
  beaten and on what day, the total animals saved, and a collection showing how many
  of each animal you've rescued.
- **Music** — tap the 🔊 button to turn the tune on/off (starts after the first tap,
  which iPads require).

## Run locally
Any static server works, e.g.:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

(Service workers need http/https, so opening the file directly won't enable offline mode.)

## Deploy to GitHub Pages (your `github-personal` SSH host)

From this folder:

```bash
git init
git add .
git commit -m "Animath math game"
git branch -M main
# Uses the "github-personal" Host from your ~/.ssh/config
git remote add origin git@github-personal:YOUR_USERNAME/animath.git
git push -u origin main
```

Then on GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a
branch → Branch: `main` / root → Save.**

Your game will be live at `https://YOUR_USERNAME.github.io/animath/`.
All paths are relative, so it works from that sub-folder with no changes.

## Install on iPad
Open the Pages URL in Safari → Share → **Add to Home Screen**. It launches
full-screen and works offline.

## Regenerating icons (optional)
Icons live in `icons/`. They were generated with Pillow; you only need this if you
want to change the artwork.
