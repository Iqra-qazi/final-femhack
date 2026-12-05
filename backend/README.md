# Backend

## Install and configure

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

If `.env` already exists, keep it and set `MONGODB_URI`, `FRONTEND_URL`, and `JWT_SECRET` there. MongoDB must be reachable at `MONGODB_URI`. `ANTHROPIC_API_KEY` is optional; task execution returns a clear error when it is not set. `MODEL_NAME`, `MAX_TOKENS`, `PORT`, `MAX_UPLOAD_MB`, and `UPLOAD_DIR` are optional.

## Run

```powershell
npm start
```

The API listens on port `8000` by default.

## API

Health check:

```powershell
curl.exe http://127.0.0.1:8000/health
```

Run a text task:

```powershell
curl.exe -X POST http://127.0.0.1:8000/tasks/run -H "Content-Type: application/json" -d '{"input":"Summarize why clear writing matters."}'
```

Run a task with an image:

```powershell
curl.exe -X POST http://127.0.0.1:8000/tasks/run -F "input=Describe the main objects in this image." -F "image=@./sample.jpg"
```

`POST /tasks/run` returns `{ "result": "...", "id": "..." }`. Uploads may be JPG, PNG, or WebP up to `MAX_UPLOAD_MB`; images are available under `/uploads`. Invalid input or image returns HTTP 400, rate limits return HTTP 429, and AI/database failures return an `error` object with an appropriate 500, 502, or 504 status. `GET /tasks` returns the latest 20 saved tasks, newest first.

Create an account and log in with the auth endpoints:

```powershell
curl.exe -X POST http://127.0.0.1:8000/api/auth/signup -H "Content-Type: application/json" -d '{"name":"Alex Morgan","email":"alex@example.com","password":"correct-horse"}'
curl.exe -X POST http://127.0.0.1:8000/api/auth/login -H "Content-Type: application/json" -d '{"email":"alex@example.com","password":"correct-horse"}'
```

The signup route stores a bcrypt-hashed password and returns a public user object without the password. Duplicate emails and invalid credentials return an `error` message.

## Deploy to Vercel

Create a separate Vercel project with the backend folder as its root directory. Set `MONGODB_URI`, `FRONTEND_URL` (the deployed frontend origin), and `JWT_SECRET` in the project's environment variables, then deploy. Vercel routes requests through `api/index.js`; local development still uses `npm start`.
