# Aptitude Maker

Full-stack aptitude mock-test platform using the six Markdown question banks in `markitdown/`.

## Run locally

1. Start MongoDB locally (default URI in `server/.env.example`).
2. Seed the bank and admin user:

```bash
cd server
npm install
cp .env.example .env   # if needed
node seed.js
```

3. Start the API:

```bash
cd server
npm run dev
```

4. Start the client:

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173. The Vite dev server proxies `/api` to the backend (port from `server/.env`, currently 5001).

## Environment variables (server)

- `PORT`
- `NODE_ENV`
- `CLIENT_URL`
- `MONGO_URI`
- `JWT_SECRET`
- `JWT_EXPIRE`
- `BCRYPT_SALT_ROUNDS`
- `AI_BASE_URL` (optional)
- `AI_API_KEY` (optional)
- `AI_MODEL` (optional)

Seeded admin email is `admin@aptitude.com`. Change the password after first login.

## Notes

Imported questions keep original wording. Answer keys are derived independently and only approved when they match an existing option (MCQ) or when the item is numerical.
