import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = 'test-secret-with-at-least-32-characters-long';
process.env.FRONTEND_URL = 'https://lifesync-web-nrag.onrender.com';
delete process.env.GEMINI_API_KEY;

const { createApp } = await import('../src/index.js');

function makeMockDb() {
  const state = {
    users: [
      { id: 'user-a', email: 'a@example.com', name: 'User A', passwordHash: 'hashed-secret' },
      { id: 'user-b', email: 'b@example.com', name: 'User B', passwordHash: 'hashed-secret' },
    ],
    categories: [
      { id: '11111111-1111-4111-8111-111111111111', userId: 'user-a', name: 'Food' },
      { id: '22222222-2222-4222-8222-222222222222', userId: 'user-b', name: 'Food' },
    ],
    expenses: [],
    incomes: [],
    budgets: [],
    savingsGoals: [],
    financialAlerts: [],
    monthlySummaries: [],
    tasks: [],
    goals: [],
    habits: [],
    habitLogs: [],
    failHealth: false,
  };

  const matchDate = (val, filter) => {
    if (!filter) return true;
    const t = new Date(val).getTime();
    if (filter instanceof Date) return t === filter.getTime();
    if (filter.gte && t < filter.gte.getTime()) return false;
    if (filter.lt && t >= filter.lt.getTime()) return false;
    return true;
  };
  const matchWhere = (row, where = {}) =>
    Object.entries(where).every(([k, v]) => {
      if (k === 'date' || k === 'due') return matchDate(row[k], v);
      if (v && typeof v === 'object' && 'notIn' in v) return !v.notIn.includes(row[k]);
      if (v && typeof v === 'object' && 'lt' in v) return row[k] < v.lt;
      return row[k] === v;
    });

  const makeTable = (key) => ({
    findMany: async ({ where } = {}) => state[key].filter((r) => matchWhere(r, where)),
    findFirst: async ({ where } = {}) => state[key].find((r) => matchWhere(r, where)) ?? null,
    findUnique: async ({ where } = {}) => {
      if (where.id) return state[key].find((r) => r.id === where.id) ?? null;
      if (where.userId_month) return state[key].find((r) => r.userId === where.userId_month.userId && r.month === where.userId_month.month) ?? null;
      if (where.userId_month_type) return state[key].find((r) => r.userId === where.userId_month_type.userId && r.month === where.userId_month_type.month && r.type === where.userId_month_type.type) ?? null;
      return null;
    },
    create: async ({ data }) => {
      const row = { id: crypto.randomUUID(), createdAt: new Date(), updatedAt: new Date(), ...data };
      state[key].push(row);
      return row;
    },
    updateMany: async ({ where, data }) => {
      let count = 0;
      state[key] = state[key].map((r) => {
        if (!matchWhere(r, where)) return r;
        count++;
        return { ...r, ...data, updatedAt: new Date() };
      });
      return { count };
    },
    deleteMany: async ({ where }) => {
      const before = state[key].length;
      state[key] = state[key].filter((r) => !matchWhere(r, where));
      return { count: before - state[key].length };
    },
    upsert: async ({ where, create, update }) => {
      const existing = await makeTable(key).findUnique({ where });
      if (existing) {
        Object.assign(existing, update, { updatedAt: new Date() });
        return existing;
      }
      return makeTable(key).create({ data: create });
    },
    aggregate: async ({ where }) => {
      const rows = state[key].filter((r) => matchWhere(r, where));
      const sum = rows.reduce((acc, r) => acc + BigInt(r.amount), 0n);
      return { _sum: { amount: rows.length ? sum : null } };
    },
    groupBy: async ({ by, where }) => {
      const rows = state[key].filter((r) => matchWhere(r, where));
      const groups = new Map();
      for (const r of rows) {
        const k = r[by[0]];
        groups.set(k, (groups.get(k) ?? 0n) + BigInt(r.amount));
      }
      return [...groups.entries()].map(([k, sum]) => ({ [by[0]]: k, _sum: { amount: sum } }));
    },
  });

  return {
    state,
    $queryRaw: async () => {
      if (state.failHealth) throw new Error('DB down');
      return [{ '?column?': 1 }];
    },
    $disconnect: async () => {},
    user: {
      findUnique: async ({ where, select }) => {
        const u = state.users.find((x) => x.id === where.id);
        if (!u) return null;
        if (!select) {
          return {
            ...u,
            categories: state.categories.filter((c) => c.userId === u.id),
            expenses: state.expenses.filter((e) => e.userId === u.id),
            incomes: state.incomes.filter((i) => i.userId === u.id),
            budgets: state.budgets.filter((b) => b.userId === u.id),
            savingsGoals: state.savingsGoals.filter((s) => s.userId === u.id),
            monthlySummaries: state.monthlySummaries.filter((m) => m.userId === u.id),
            tasks: state.tasks.filter((t) => t.userId === u.id),
            goals: state.goals.filter((g) => g.userId === u.id),
            habits: state.habits.filter((h) => h.userId === u.id).map((h) => ({ ...h, logs: [] })),
          };
        }
        return Object.fromEntries(Object.keys(select).map((k) => [k, u[k]]));
      },
      delete: async ({ where }) => {
        state.users = state.users.filter((u) => u.id !== where.id);
        return { id: where.id };
      },
    },
    category: makeTable('categories'),
    expense: makeTable('expenses'),
    income: makeTable('incomes'),
    budget: makeTable('budgets'),
    savingsGoal: makeTable('savingsGoals'),
    financialAlert: makeTable('financialAlerts'),
    monthlyFinancialSummary: makeTable('monthlySummaries'),
    task: makeTable('tasks'),
    goal: makeTable('goals'),
    habit: {
      ...makeTable('habits'),
      findMany: async ({ where }) => state.habits.filter((r) => matchWhere(r, where)).map((h) => ({ ...h, logs: [] })),
    },
    habitLog: makeTable('habitLogs'),
  };
}

test('API integration: auth, CRUD, savings alerts, IDOR isolation, AI disabled, and health', async () => {
  process.env.GEMINI_API_KEY = '';
  const db = makeMockDb();
  const app = createApp(db);
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const tokenA = jwt.sign({ sub: 'user-a' }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const tokenB = jwt.sign({ sub: 'user-b' }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

  const req = async (path, token, method = 'GET', body) => {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, headers: res.headers, data: await res.json().catch(() => ({})) };
  };

  try {
    // 1. Health check (healthy + degraded 503)
    const h1 = await req('/health', null);
    assert.equal(h1.status, 200);
    assert.equal(h1.data.ok, true);
    db.state.failHealth = true;
    const h2 = await req('/health', null);
    assert.equal(h2.status, 503);
    db.state.failHealth = false;

    // 2. Unauthenticated & invalid JWT rejected + rate limit header present
    const unauth = await req('/expenses', null);
    assert.equal(unauth.status, 401);
    assert.ok(unauth.headers.get('ratelimit-limit'));
    const badJwt = await req('/expenses', 'invalid.token.here');
    assert.equal(badJwt.status, 401);

    // 3. Input validation (negative amount, bad income category)
    const badExp = await req('/expenses', tokenA, 'POST', { amount: -50, categoryId: '11111111-1111-4111-8111-111111111111', date: todayStr });
    assert.equal(badExp.status, 400);
    const badInc = await req('/incomes', tokenA, 'POST', { amount: 1000, category: 'InvalidCat', date: todayStr });
    assert.equal(badInc.status, 400);

    // 4. Income + Expense + Savings target + Alert threshold flow
    const inc = await req('/incomes', tokenA, 'POST', { amount: 15000, category: 'Salary', date: todayStr, note: 'Pay' });
    assert.equal(inc.status, 201);
    const goal = await req('/savings-goal', tokenA, 'PUT', { targetAmount: 2000 });
    assert.equal(goal.status, 200);
    const exp500 = await req('/expenses', tokenA, 'POST', { amount: 500, categoryId: '11111111-1111-4111-8111-111111111111', date: todayStr, note: 'Lunch' });
    assert.equal(exp500.status, 201);
    const expBig = await req('/expenses', tokenA, 'POST', { amount: 13300, categoryId: '11111111-1111-4111-8111-111111111111', date: todayStr, note: 'Rent' });
    assert.equal(expBig.status, 201);

    const dash = await req('/dashboard', tokenA);
    assert.equal(dash.status, 200);
    assert.equal(dash.data.savings.projectedSavings, 120000);
    assert.ok(dash.data.alerts.some((a) => a.type === 'savings_risk'));
    assert.equal(dash.data.alerts.filter((a) => a.type === 'savings_risk').length, 1);

    // 5. Deleting an expense updates dashboard
    const delExp = await req(`/expenses/${expBig.data.id}`, tokenA, 'DELETE');
    assert.equal(delExp.status, 200);
    const dashAfterDel = await req('/dashboard', tokenA);
    assert.equal(dashAfterDel.data.total, 50000);
    assert.equal(dashAfterDel.data.alerts.some((a) => a.type === 'savings_risk'), false);

    // 6. Task CRUD + Cross-user IDOR isolation
    const taskA = await req('/tasks', tokenA, 'POST', { title: 'Secret task', due: todayStr, priority: 'high' });
    assert.equal(taskA.status, 201);
    const listB = await req('/expenses', tokenB);
    assert.equal(listB.data.length, 0);
    const idorExp = await req(`/expenses/${exp500.data.id}`, tokenB, 'DELETE');
    const idorTask = await req(`/tasks/${taskA.data.id}`, tokenB, 'PUT', { title: 'Hacked', done: true });
    assert.equal(idorExp.status, 404);
    assert.equal(idorTask.status, 404);

    // 7. Export strips passwordHash; AI insights disabled cleanly when key unset
    const expData = await req('/export', tokenA);
    assert.equal(expData.status, 200);
    assert.equal('passwordHash' in expData.data, false);
    const aiRes = await req('/ai/insights', tokenA, 'POST', {});
    assert.equal(aiRes.status, 200);
    assert.equal(aiRes.data.enabled, false);
  } finally {
    server.close();
  }
});
