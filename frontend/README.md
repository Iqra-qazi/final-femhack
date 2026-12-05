# Bluebird Frontend

Vite-hosted landing page with bilingual login/signup and the task-runner source code.

## Install and configure

```powershell
cd frontend
npm install
```

Set the backend URL once in `src/api/config.js`. Replace `https://YOUR-BACKEND.vercel.app` with the deployed backend URL before building. The landing page's login and signup forms call `/api/auth/login` and `/api/auth/signup`.

## Start both apps

In one terminal:

```powershell
cd backend
npm install
npm start
```

In a second terminal:

```powershell
cd frontend
npm run dev
```

Open the Vite URL printed in the frontend terminal (normally `http://localhost:5173`).

## Deploy to Vercel

Create a separate Vercel project with `frontend` as its root directory. Use the Vite build command `npm run build` and output directory `dist`. Deploy the backend first, update `src/api/config.js` with its URL, and then redeploy the frontend.
