# LifeSync

## Run locally
Needs Node 20+ and PostgreSQL.
1. `cd server`, copy `.env.example` to `.env`, fill it in, then `export $(cat .env | xargs)`, `npm install && npm run build && npm start`.
2. `cd client`, copy `.env.example` to `.env`, then `npm install && npm run dev`.

## Deploy on Render
1. Push this folder to a GitHub repository.
2. In Render choose New > Blueprint and select the repository.
3. Set `FRONTEND_URL` (https://your web service address) and `VITE_API_URL` (https://your API address), no trailing slash. If the names differ from what you guessed, correct them and redeploy both.
4. Open `<API address>/api/health`; it should return `{"ok":true}`.

Check the current limits of Render's free plans before storing real data.

## API
All under `/api`; all except health and auth need `Authorization: Bearer <token>`.
- POST auth/register {name,email,password,age14}, auth/login {email,password}
- GET/POST expenses, incomes, tasks, goals, habits (`?page=`); PUT/DELETE `/:id`
- POST habits/:id/log; GET categories, dashboard, export; PUT budget {amount}; DELETE account
Amounts are sent in rupees and returned in paise.

## Not yet built
Password reset, parental consent, goal milestones, category budgets, payment methods, filters, habit heatmap, weekly summaries, authorization tests.
