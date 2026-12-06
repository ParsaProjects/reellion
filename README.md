# REELLION · The Daily Screening

A retro pixel-art movie theater & 35mm film-reel daily trivia game built with zero dependencies (HTML5, CSS3, vanilla JavaScript).

## Automated Daily Drops via GitHub + Netlify Continuous Deployment

This project is pre-configured for **Option 2 (Automated Daily Drops)** using GitHub Actions + Netlify:

- **Midnight UTC Generator:** `.github/workflows/daily-drop.yml` runs daily at `00:00 UTC` (and on manual `workflow_dispatch`), executes `scripts/publish_daily.ps1 -Days 2`, validates every `puzzles/*.json` file, and commits new daily JSONs to `puzzles/YYYY-MM-DD.json`.
- **Static Netlify Hosting:** `netlify.toml` publishes the repo root (`.`) with zero build command and `max-age=300` cache revalidation for `/puzzles/*.json`.
- **Client Loader:** Every player gets the same daily showing via `/puzzles/YYYY-MM-DD.json` (with automatic local fallback if opened offline or via `file://`).

### One-Time Setup (5 Minutes)

1. **Create a new GitHub repository** (e.g., `reellion`) at `https://github.com/new` and upload or push all files from this folder (including `.github/workflows/daily-drop.yml`, `netlify.toml`, `favicon.svg`, `index.html`, `styles.css`, `js/`, `puzzles/`, and `scripts/`).
2. **Enable GitHub Actions write permission** (if needed):
   - In GitHub repo **Settings > Actions > General > Workflow permissions**, ensure **Read and write permissions** is enabled (the workflow also declares `permissions: contents: write`).
   - Run **Actions > Publish Daily Screening > Run workflow** once to test immediate generation.
3. **Connect GitHub to your Netlify site (`reellion`):**
   - Open your Netlify project at `https://app.netlify.com/projects/reellion`
   - Go to **Project configuration > Build & deploy > Continuous deployment > Link repository**
   - Select your GitHub `reellion` repo, leave **Build command** blank, set **Publish directory** to `.`, and deploy.

From then on, every midnight UTC GitHub Actions publishes tomorrow's screening JSON and Netlify automatically builds and updates `https://reellion.netlify.app`.
