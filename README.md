# Scorekeeper

A browser-based scorekeeping app that records rounds between teams, attributes each team's round score to a selected team member, supports direct table corrections, and exports CSV scores. The score table shows losses as negative values, with charts for cumulative scores, wins, score trends, and wins over time. Each chart defaults to team results and can be switched independently to individual member results.

## Structure

- `public/index.html` - browser entry page
- `src/ui/app.js` - interface state and DOM interactions
- `src/core/scoring.js` - pure round, total, win, and CSV calculations
- `src/styles/main.css` - application styles
- `assets/pic/` - application images
- `src/python/scoring_v2_1.py` - original Python implementation
- `archive/legacy-app.js` - previous monolithic browser implementation

## Run

```sh
npm start
```

Open `http://127.0.0.1:4173/public/index.html`.

You can also open `http://127.0.0.1:4173/`, which redirects to the public entry page.

## Run with Docker

Install Docker Desktop for macOS, start Docker Desktop, and verify:

```sh
docker --version
docker compose version
```

Build and start the container:

```sh
docker compose up --build
```

Open `http://localhost:4173/public/index.html`.

Stop and remove the container:

```sh
docker compose down
```

Run in the background:

```sh
docker compose up --build -d
```
