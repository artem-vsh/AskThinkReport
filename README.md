# Ask Think Report

Local-first reporting prototype for messy Excel models.

## Run Locally

Backend:

```bash
cd backend
uv run uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Frontend:

```bash
cd frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

Open `http://127.0.0.1:5173/`.

## Verify

```bash
cd backend
uv run pytest -q
```

```bash
cd frontend
npm test -- --run
npm run build
npm run lint
```
