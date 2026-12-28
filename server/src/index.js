import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { today, monthRange, streak, INCOME_CATEGORIES, computeFinancialMetrics, evaluateSmartAlerts } from './lib.js';

export function createApp(injectedDb) {
const { JWT_SECRET, FRONTEND_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GEMINI_API_KEY } = process.env;
if (!JWT_SECRET || !FRONTEND_URL) throw new Error('Set JWT_SECRET and FRONTEND_URL');
const frontendOrigin = FRONTEND_URL.replace(/\/$/, '');
const defaultCategories = ['Food', 'Travel', 'Education', 'Bills', 'Shopping', 'Health', 'Fun', 'Other'];
BigInt.prototype.toJSON = function () { return Number(this); };
const dbUrl = process.env.NETLIFY_DB_URL || process.env.DATABASE_URL;
const db = injectedDb || new PrismaClient(dbUrl ? { datasources: { db: { url: dbUrl } } } : undefined);
const app = express();
app.set('trust proxy', 1);
app.use(helmet(), cors({ origin: frontendOrigin }), express.json({ limit: '50kb' }));
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false }));
const aiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 15, standardHeaders: true, legacyHeaders: false });
const fail = (status, message) => Object.assign(new Error(message), { status });
app.get('/api/health', async (req, res) => {
  try {
    await db.$queryRaw`SELECT 1`;
    res.json({ ok: true, database: 'connected' });
  } catch {
    res.status(503).json({ ok: false, database: 'unavailable' });
  }
});

const token = (u) => ({ token: jwt.sign({ sub: u.id }, JWT_SECRET, { expiresIn: '1d' }), name: u.name });
const googleRedirectUri = (req) => `${req.protocol}://${req.get('host')}/api/auth/google/callback`;
app.get('/api/auth/google', (req, res) => {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) throw fail(503, 'Google sign-in is not configured');
  const state = jwt.sign({ purpose: 'google_oauth' }, JWT_SECRET, { expiresIn: '10m' });
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: googleRedirectUri(req),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  });
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
});
app.get('/api/auth/google/callback', async (req, res) => {
  try {
    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) throw fail(503, 'Google sign-in is not configured');
    const { code, state, error } = req.query;
    if (error || typeof code !== 'string' || typeof state !== 'string') throw fail(400, 'Google sign-in cancelled');
    const verified = jwt.verify(state, JWT_SECRET, { algorithms: ['HS256'] });
    if (verified.purpose !== 'google_oauth') throw fail(400, 'Invalid OAuth state');
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        code,
        grant_type: 'authorization_code',
        redirect_uri: googleRedirectUri(req),
      }),
    });
    const tokens = await tokenRes.json();
    if (!tokenRes.ok || !tokens.access_token) throw fail(401, 'Google token exchange failed');
    const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const info = await userRes.json();
    if (!userRes.ok || !info.email || !info.email_verified) throw fail(401, 'Verified Google email required');
    const email = info.email.toLowerCase();
    let user = await db.user.findUnique({ where: { email } });
    if (!user) {
      user = await db.user.create({
        data: {
          email,
          name: (info.name || email.split('@')[0]).slice(0, 60),
          categories: { create: defaultCategories.map((name) => ({ name })) },
        },
      });
    }
    res.redirect(`${frontendOrigin}/#token=${encodeURIComponent(token(user).token)}`);
  } catch (err) {
    res.redirect(`${frontendOrigin}/#error=${encodeURIComponent(err.status ? err.message : 'Google sign-in failed')}`);
  }
});
app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  try { req.userId = jwt.verify(req.headers.authorization?.split(' ')[1], JWT_SECRET, { algorithms: ['HS256'] }).sub; }
  catch { throw fail(401, 'Please log in again'); }
  next();
});

const title = z.string().trim().min(1).max(120);
const date = z.string().date().transform((d) => new Date(d));
const amount = z.coerce.number().positive().max(1e9).transform((r) => BigInt(Math.round(r * 100))).refine((p) => p > 0n, 'Amount too small');
const note = z.string().max(200).default('');
const targetAmountSchema = z.coerce.number().min(0).max(1e9).transform((r) => BigInt(Math.round(r * 100)));
const resources = {
  expenses: [db.expense, z.object({ amount, date, note, categoryId: z.string().uuid() }), { date: 'desc' }],
  incomes: [db.income, z.object({ amount, category: z.enum(INCOME_CATEGORIES).default('Salary'), date, note }), { date: 'desc' }],
  tasks: [db.task, z.object({ title, due: date.nullish(), priority: z.enum(['low', 'medium', 'high']).default('medium'), done: z.boolean().default(false) }), [{ done: 'asc' }, { due: 'asc' }]],
  goals: [db.goal, z.object({ title, progress: z.coerce.number().int().min(0).max(100).default(0), deadline: date.nullish() }), { title: 'asc' }],
  habits: [db.habit, z.object({ title }), { title: 'asc' }],
};
async function syncMonthlyPeriod(userId, month, currentMonth = today().slice(0, 7)) {
  let goal = await db.savingsGoal.findUnique({ where: { userId_month: { userId, month } } });
  if (!goal && month === currentMonth) {
    const prevGoal = await db.savingsGoal.findFirst({
      where: { userId, month: { lt: month } },
      orderBy: { month: 'desc' },
    });
    if (prevGoal) {
      goal = await db.savingsGoal.create({
        data: { userId, month, targetAmount: prevGoal.targetAmount },
      });
    }
  }
  const range = monthRange(month);
  const [incomeAgg, expenseAgg] = await Promise.all([
    db.income.aggregate({ where: { userId, date: range }, _sum: { amount: true } }),
    db.expense.aggregate({ where: { userId, date: range }, _sum: { amount: true } }),
  ]);
  const totalIncome = incomeAgg._sum.amount ?? 0n;
  const totalExpenses = expenseAgg._sum.amount ?? 0n;
  const savingsTarget = goal?.targetAmount ?? 0n;
  const metrics = computeFinancialMetrics({ totalIncome, totalExpenses, savingsTarget });

  await db.monthlyFinancialSummary.upsert({
    where: { userId_month: { userId, month } },
    create: {
      userId,
      month,
      totalIncome,
      totalExpenses,
      savingsTarget,
      availableBudget: BigInt(metrics.availableBudget),
      remainingBudget: BigInt(metrics.remainingBudget),
      projectedSavings: BigInt(metrics.projectedSavings),
    },
    update: {
      totalIncome,
      totalExpenses,
      savingsTarget,
      availableBudget: BigInt(metrics.availableBudget),
      remainingBudget: BigInt(metrics.remainingBudget),
      projectedSavings: BigInt(metrics.projectedSavings),
    },
  });

  const activeAlerts = evaluateSmartAlerts({ totalIncome, totalExpenses, savingsTarget });
  const activeTypes = activeAlerts.map((a) => a.type);
  await db.financialAlert.deleteMany({
    where: { userId, month, ...(activeTypes.length ? { type: { notIn: activeTypes } } : {}) },
  });
  for (const a of activeAlerts) {
    await db.financialAlert.upsert({
      where: { userId_month_type: { userId, month, type: a.type } },
      create: { userId, month, type: a.type, severity: a.severity, message: a.message },
      update: { severity: a.severity, message: a.message },
    });
  }
  const alerts = await db.financialAlert.findMany({
    where: { userId, month },
    orderBy: [{ createdAt: 'asc' }],
  });
  return { metrics, alerts };
}
async function checkCategory(data, userId) {
  if (data.categoryId && !(await db.category.findFirst({ where: { id: data.categoryId, userId } }))) throw fail(400, 'Unknown category');
}
for (const [name, [model, schema, orderBy]] of Object.entries(resources)) {
  app.get(`/api/${name}`, async (req, res) => {
    const page = z.coerce.number().int().min(1).default(1).parse(req.query.page);
    const include = name === 'habits' ? { logs: { orderBy: { date: 'desc' }, take: 400 } } : undefined;
    const rows = await model.findMany({ where: { userId: req.userId }, orderBy, include, take: 50, skip: (page - 1) * 50 });
    res.json(name === 'habits' ? rows.map(({ logs, ...h }) => ({ ...h, streak: streak(logs.map((l) => l.date.toISOString().slice(0, 10)), today()) })) : rows);
  });
  app.post(`/api/${name}`, async (req, res) => {
    const data = schema.parse(req.body);
    await checkCategory(data, req.userId);
    const created = await model.create({ data: { ...data, userId: req.userId } });
    if (name === 'expenses' || name === 'incomes') {
      await syncMonthlyPeriod(req.userId, data.date.toISOString().slice(0, 7));
    }
    res.status(201).json(created);
  });
  app.put(`/api/${name}/:id`, async (req, res) => {
    const data = schema.parse(req.body);
    await checkCategory(data, req.userId);
    const prev = (name === 'expenses' || name === 'incomes')
      ? await model.findFirst({ where: { id: req.params.id, userId: req.userId }, select: { date: true } })
      : null;
    const { count } = await model.updateMany({ where: { id: req.params.id, userId: req.userId }, data });
    if (!count) throw fail(404, 'Not found');
    if (name === 'expenses' || name === 'incomes') {
      const nextMonth = data.date.toISOString().slice(0, 7);
      const prevMonth = prev?.date?.toISOString().slice(0, 7);
      if (prevMonth && prevMonth !== nextMonth) await syncMonthlyPeriod(req.userId, prevMonth);
      await syncMonthlyPeriod(req.userId, nextMonth);
    }
    res.json({ ok: true });
  });
  app.delete(`/api/${name}/:id`, async (req, res) => {
    const prev = (name === 'expenses' || name === 'incomes')
      ? await model.findFirst({ where: { id: req.params.id, userId: req.userId }, select: { date: true } })
      : null;
    const { count } = await model.deleteMany({ where: { id: req.params.id, userId: req.userId } });
    if (!count) throw fail(404, 'Not found');
    if ((name === 'expenses' || name === 'incomes') && prev?.date) {
      await syncMonthlyPeriod(req.userId, prev.date.toISOString().slice(0, 7));
    }
    res.json({ ok: true });
  });
}
app.post('/api/habits/:id/log', async (req, res) => {
  if (!(await db.habit.findFirst({ where: { id: req.params.id, userId: req.userId } }))) throw fail(404, 'Not found');
  const key = { habitId: req.params.id, date: new Date(today()) };
  await db.habitLog.upsert({ where: { habitId_date: key }, create: key, update: {} });
  res.json({ ok: true });
});
app.delete('/api/habits/:id/log', async (req, res) => {
  if (!(await db.habit.findFirst({ where: { id: req.params.id, userId: req.userId } }))) throw fail(404, 'Not found');
  await db.habitLog.deleteMany({ where: { habitId: req.params.id, date: new Date(today()) } });
  res.json({ ok: true });
});
app.get('/api/categories', async (req, res) => res.json(await db.category.findMany({ where: { userId: req.userId }, orderBy: { name: 'asc' } })));
app.put('/api/budget', async (req, res) => {
  const data = { userId: req.userId, month: today().slice(0, 7) };
  const value = amount.parse(req.body.amount);
  await db.budget.upsert({ where: { userId_month: data }, create: { ...data, amount: value }, update: { amount: value } });
  res.json({ ok: true });
});
app.put('/api/savings-goal', async (req, res) => {
  const month = today().slice(0, 7);
  const targetAmount = targetAmountSchema.parse(req.body.targetAmount);
  await db.savingsGoal.upsert({
    where: { userId_month: { userId: req.userId, month } },
    create: { userId: req.userId, month, targetAmount },
    update: { targetAmount },
  });
  const { metrics, alerts } = await syncMonthlyPeriod(req.userId, month, month);
  res.json({ ok: true, month, savings: metrics, alerts });
});
app.get('/api/savings', async (req, res) => {
  const month = today().slice(0, 7);
  const [{ metrics, alerts }, history] = await Promise.all([
    syncMonthlyPeriod(req.userId, month, month),
    db.monthlyFinancialSummary.findMany({ where: { userId: req.userId }, orderBy: { month: 'desc' }, take: 12 }),
  ]);
  res.json({ month, savings: metrics, alerts, history });
});
app.post('/api/alerts/:id/acknowledge', async (req, res) => {
  const { count } = await db.financialAlert.updateMany({
    where: { id: req.params.id, userId: req.userId },
    data: { acknowledged: true },
  });
  if (!count) throw fail(404, 'Not found');
  res.json({ ok: true });
});
app.get('/api/me', async (req, res) => {
  const user = await db.user.findUnique({ where: { id: req.userId }, select: { name: true, email: true } });
  res.json(user ?? { name: '', email: '' });
});
app.get('/api/dashboard', async (req, res) => {
  const userId = req.userId, todayStr = today(), month = todayStr.slice(0, 7), range = monthRange(month);
  const prevMonth = new Date(range.gte.getTime() - 1).toISOString().slice(0, 7);
  const [{ metrics: savings, alerts }, user, spent, previous, income, budget, todays, cats, habits, monthlyHistory] = await Promise.all([
    syncMonthlyPeriod(userId, month, month),
    db.user.findUnique({ where: { id: userId }, select: { name: true } }),
    db.expense.groupBy({ by: ['categoryId'], where: { userId, date: range }, _sum: { amount: true } }),
    db.expense.aggregate({ where: { userId, date: monthRange(prevMonth) }, _sum: { amount: true } }),
    db.income.aggregate({ where: { userId, date: range }, _sum: { amount: true } }),
    db.budget.findUnique({ where: { userId_month: { userId, month } } }),
    db.expense.aggregate({ where: { userId, date: new Date(todayStr) }, _sum: { amount: true } }),
    db.category.findMany({ where: { userId } }),
    db.habit.findMany({ where: { userId }, orderBy: { title: 'asc' }, select: { id: true, title: true, logs: { where: { date: new Date(todayStr) }, select: { habitId: true } } } }),
    db.monthlyFinancialSummary.findMany({ where: { userId, month: { lt: month } }, orderBy: { month: 'desc' }, take: 6 }),
  ]);
  const byCategory = spent.map((s) => ({ name: cats.find((c) => c.id === s.categoryId)?.name ?? 'Other', amount: Number(s._sum.amount) })).sort((a, b) => b.amount - a.amount);
  const total = byCategory.reduce((n, c) => n + c.amount, 0);
  const last = Number(previous._sum.amount ?? 0);
  const insights = [];
  if (byCategory[0]) insights.push(`${byCategory[0].name} is your biggest category this month.`);
  if (last && total > last) insights.push('You have already spent more than in all of last month.');
  if (budget && total > Number(budget.amount) * 0.8) insights.push('You have used over 80% of this month’s budget.');
  const habitsToday = {
    done: habits.filter((h) => h.logs.length > 0).length,
    total: habits.length,
    items: habits.map((h) => ({ id: h.id, title: h.title, done: h.logs.length > 0 })),
  };
  res.json({ userName: user?.name ?? '', total, today: todays._sum.amount ?? 0, income: income._sum.amount ?? 0, budget: budget?.amount ?? null, dailyAverage: total / Number(todayStr.slice(8)), lastMonth: last, byCategory, insights, habitsToday, savings, alerts, monthlyHistory });
});
app.get('/api/calendar', async (req, res) => {
  const period = z.enum(['week', 'month', 'year']).default('month').parse(req.query.period);
  const anchorStr = z.string().date().default(today()).parse(req.query.date);
  const anchor = new Date(`${anchorStr}T00:00:00Z`);
  let start, end, label;
  if (period === 'week') {
    const offset = (anchor.getUTCDay() + 6) % 7;
    start = new Date(anchor);
    start.setUTCDate(anchor.getUTCDate() - offset);
    end = new Date(start);
    end.setUTCDate(start.getUTCDate() + 7);
    const endInc = new Date(end.getTime() - 864e5);
    const fmt = (d) => d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    label = `${fmt(start)} – ${fmt(endInc)}, ${endInc.getUTCFullYear()}`;
  } else if (period === 'year') {
    const y = anchor.getUTCFullYear();
    start = new Date(Date.UTC(y, 0, 1));
    end = new Date(Date.UTC(y + 1, 0, 1));
    label = String(y);
  } else {
    start = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), 1));
    end = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + 1, 1));
    label = start.toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  }
  const range = { gte: start, lt: end };
  const [expenses, incomes, habitLogs, tasks] = await Promise.all([
    db.expense.findMany({ where: { userId: req.userId, date: range }, select: { amount: true, date: true } }),
    db.income.findMany({ where: { userId: req.userId, date: range }, select: { amount: true, date: true } }),
    db.habitLog.findMany({ where: { habit: { userId: req.userId }, date: range }, select: { date: true } }),
    db.task.findMany({ where: { userId: req.userId, due: range }, select: { due: true, done: true } }),
  ]);
  const map = new Map();
  const keyFor = (d) => (period === 'year' ? d.toISOString().slice(0, 7) : d.toISOString().slice(0, 10));
  if (period === 'year') {
    for (let m = 0; m < 12; m++) {
      const d = new Date(Date.UTC(start.getUTCFullYear(), m, 1));
      map.set(keyFor(d), { key: keyFor(d), label: d.toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' }), spent: 0, income: 0, habits: 0, tasks: 0 });
    }
  } else {
    for (let d = new Date(start); d < end; d.setUTCDate(d.getUTCDate() + 1)) {
      const k = keyFor(d);
      const lbl = period === 'week' ? d.toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' }) : String(d.getUTCDate());
      map.set(k, { key: k, label: lbl, day: d.getUTCDate(), spent: 0, income: 0, habits: 0, tasks: 0 });
    }
  }
  for (const e of expenses) { const b = map.get(keyFor(e.date)); if (b) b.spent += Number(e.amount); }
  for (const i of incomes) { const b = map.get(keyFor(i.date)); if (b) b.income += Number(i.amount); }
  for (const h of habitLogs) { const b = map.get(keyFor(h.date)); if (b) b.habits += 1; }
  for (const t of tasks) { const b = t.due && map.get(keyFor(t.due)); if (b) b.tasks += 1; }
  const series = Array.from(map.values());
  const totals = series.reduce((a, b) => ({ spent: a.spent + b.spent, income: a.income + b.income, habits: a.habits + b.habits, tasks: a.tasks + b.tasks }), { spent: 0, income: 0, habits: 0, tasks: 0 });
  res.json({ period, label, start: start.toISOString().slice(0, 10), firstWeekday: (start.getUTCDay() + 6) % 7, series, totals: { ...totals, net: totals.income - totals.spent } });
});
app.post('/api/ai/insights', aiLimiter, async (req, res) => {
  const { question } = z.object({ question: z.string().trim().max(200).optional() }).parse(req.body ?? {});
  if (!GEMINI_API_KEY) {
    return res.json({ enabled: false, summary: null, message: 'AI insights are disabled (GEMINI_API_KEY not configured on server).' });
  }
  const month = today().slice(0, 7);
  const { metrics } = await syncMonthlyPeriod(req.userId, month, month);
  const prompt = [
    'You are the LifeSync Help & Personal Finance AI Assistant for an Indian user (INR, Asia/Kolkata).',
    'App guide: Today tab shows Safe to Spend, quick chips, and unified timeline; "+" button adds expenses/income/tasks/habits; Money tab manages Smart Savings Threshold (alerts at 70%, 85%, 100%, and savings risk) and expenses/income; Plan tab manages Tasks, Goals, Habits, Calendar; Me -> Settings has Light/Dark/Warm themes and PDF/JSON export; Top search bar searches by name or date.',
    'User anonymized monthly summary:',
    `Monthly Income: ₹${(metrics.totalIncome / 100).toFixed(0)}`,
    `Monthly Expenses: ₹${(metrics.totalExpenses / 100).toFixed(0)}`,
    `Protected Savings Goal: ₹${(metrics.savingsTarget / 100).toFixed(0)}`,
    `Projected Savings: ₹${(metrics.projectedSavings / 100).toFixed(0)}`,
    `Remaining Spending Budget: ₹${(metrics.remainingBudget / 100).toFixed(0)}`,
    question ? `User question: ${question}` : 'Give 2-3 simple, friendly tips based on their monthly summary.',
    'Reply in very simple, everyday English that anyone can understand easily. Keep it short (2-3 plain sentences, no markdown symbols like * or # so it sounds natural when spoken aloud).',
  ].join('\n');
  const aiModel = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  try {
    const aiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(aiModel)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
    if (!aiRes.ok) throw new Error(`AI provider returned ${aiRes.status}`);
    const data = await aiRes.json();
    const summary = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!summary) throw new Error('Empty AI response');
    res.json({ enabled: true, summary });
  } catch {
    res.json({ enabled: true, fallback: true, summary: null, message: 'AI insights are temporarily unavailable. Please try again shortly.' });
  }
});
app.get('/api/export', async (req, res) => {
  const user = await db.user.findUnique({ where: { id: req.userId }, include: { categories: true, expenses: true, incomes: true, budgets: true, savingsGoals: true, monthlySummaries: true, tasks: true, goals: true, habits: { include: { logs: true } } } });
  if (!user) throw fail(404, 'User not found');
  const { passwordHash, ...data } = user;
  res.json(data);
});
app.delete('/api/account', async (req, res) => { await db.user.delete({ where: { id: req.userId } }); res.json({ ok: true }); });
app.use((err, req, res, next) => {
  if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ') });
  if (err.code === 'P2002') return res.status(409).json({ error: 'That already exists' });
  if (!err.status) console.error(JSON.stringify({ level: 'error', method: req.method, path: req.path, message: err.message }));
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong' });
});
app.locals.db = db;
return app;
}
if (!process.env.NETLIFY && !process.env.AWS_LAMBDA_FUNCTION_NAME && !process.env.NODE_TEST_CONTEXT) {
  const app = createApp();
  const server = app.listen(process.env.PORT || 4000);
  const shutdown = () => server.close(async () => { await app.locals.db?.$disconnect(); process.exit(0); });
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}
