# Veena’s conversational portfolio

The static portfolio includes a résumé search that runs in the browser. Preset topics
and typed questions match entries in `backend/knowledge.json` without an API key.

## Run locally

Serve only the public files and the curated résumé data:

```bash
preview_dir=$(mktemp -d)
mkdir "$preview_dir/backend"
cp index.html site.js chat.js chat.css "$preview_dir/"
cp -R images "$preview_dir/"
cp backend/knowledge.json "$preview_dir/backend/"
python3 -m http.server 8080 --bind 127.0.0.1 --directory "$preview_dir"
```

Open http://localhost:8080.

## Optional FastAPI service

The portfolio search works independently of the FastAPI service. To run the service
separately for development:

Requires Python 3.12+ and Node 20+ for frontend tests. From the repository root:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
cp backend/.env.example backend/.env
# Edit backend/.env to set your own OPENAI_API_KEY. Do not commit it.
uvicorn backend.app:app --env-file backend/.env --reload --port 8000
```

## Verify

```bash
python -m unittest backend.test_app -v
npm ci
npm test -- --runInBand
```

Backend tests stub the model: no key, network call or AI spend is needed. Run the
manual answer evaluation in [docs/LEARNING.md](docs/LEARNING.md) with your own key
before launch. Source IDs are validated, but factual grounding is a model behavior,
not a guarantee; manually inspect the answers.

## Deploy

GitHub Pages serves the portfolio and its résumé search as static files. The
search loads `backend/knowledge.json` from the same site. API keys belong only
in the optional FastAPI service's environment.

## Content maintenance

Update `backend/knowledge.json` to change what the assistant knows. Personal phone
and email are excluded from model context; existing website contact links remain.
Employer projects are experience summaries, not public-code claims. Expected education
must remain marked expected. The website’s older performance metrics were reconciled
to the supplied résumé. Review all public claims before launch.

The repository already tracks `node_modules` and coverage output; `.gitignore` prevents
new generated files but does not remove previously tracked files. Cleanup can be a
separate change.
