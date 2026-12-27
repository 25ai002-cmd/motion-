import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import './style.css';
import gsap from 'gsap';
import { CountUp, InView, Ring, Preloader, useLenis, useReveal, useMagnetic, useHero, reduced } from './motion.jsx';

const API = import.meta.env.VITE_API_URL;
const inr = (p) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(p / 100);

async function api(path, method = 'GET', body) {
  const res = await fetch(`${API}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.token}` },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ error: 'Server unavailable. Try again shortly.' }));
  if (res.status === 401 && sessionStorage.token) {
    sessionStorage.clear();
    location.assign('/');
  }
  if (!res.ok) throw new Error(data.error);
  return data;
}

function useData(path) {
  const [data, setData] = useState();
  const [error, setError] = useState('');
  const load = () => api(path).then(setData, (e) => setError(e.message));
  useEffect(() => { load(); }, [path]);
  const run = async (...args) => {
    try {
      setError('');
      await api(...args);
      await load();
      return true;
    } catch (e) {
      setError(e.message);
    }
  };
  return { data, error, run };
}

const Status = ({ data, error }) => (
  <>
    {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
    {!data && !error && (
      <div className="panel flex items-center gap-3 text-sm text-slate-500">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700" />
        Loading workspace…
      </div>
    )}
  </>
);

const BrandMark = () => (
  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white shadow-xs">
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 17l5-5 4 4 7-9" />
      <path d="M16 7h4v4" />
    </svg>
  </span>
);

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88z" />
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.27v3.11A12 12 0 0 0 12 24z" />
    <path fill="#FBBC05" d="M5.28 14.27A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.55.38-2.27V6.62H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4.01-3.11z" />
    <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4.01 3.11C6.23 6.88 8.88 4.77 12 4.77z" />
  </svg>
);

const hash = new URLSearchParams(location.hash.slice(1));
if (hash.get('token')) {
  sessionStorage.token = hash.get('token');
  history.replaceState(null, '', '/');
}
const authError = hash.get('error') || '';
if (authError) history.replaceState(null, '', '/');

function Auth() {
  const hero = useHero();
  const magnet = useMagnetic();
  return (
    <div ref={hero} className="atmosphere relative grid min-h-screen items-center gap-12 overflow-hidden px-6 py-14 lg:grid-cols-2 lg:px-20">
      <div className="relative max-w-xl">
        <div className="hero-fade flex items-center gap-3"><BrandMark /><span className="font-semibold">LifeSync</span></div>
        <h1 className="mt-10 text-5xl font-medium leading-[1.02] tracking-tight sm:text-7xl">
          {['Your money,', 'your days,', 'in one place.'].map((l) => <span key={l} className="line block overflow-hidden pb-1"><span className="block">{l}</span></span>)}
        </h1>
        <p className="hero-fade mt-6 max-w-sm leading-relaxed text-slate-500">Track expenses, monthly budgets, tasks, goals, and habits.</p>
        {authError && <p role="alert" className="mt-4 text-sm text-rose-700">{authError}</p>}
        <div className="hero-fade mt-8">
          <a ref={magnet} href={`${API}/api/auth/google`} className="inline-flex items-center gap-2.5 rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white">
            <GoogleIcon />Continue with Google
          </a>
        </div>
        <p className="hero-fade mt-8 text-xs text-slate-400">Secured with Google sign-in. INR, Asia/Kolkata.</p>
      </div>
      <div className="preview relative hidden [perspective:900px] lg:block" aria-hidden="true">
        <div className="preview-float mx-auto max-w-md rounded-2xl border border-slate-200 bg-white/80 p-8 shadow-2xl">
          <p className="text-sm text-slate-500">Cash flow</p>
          <div className="mt-6 flex h-48 items-end gap-3">
            {[35, 55, 42, 70, 52, 84, 66, 95].map((h, i) => <span key={i} className="pbar flex-1 rounded-t bg-gradient-to-t from-transparent to-[#d9c8a0]" style={{ height: `${h}%` }} />)}
          </div>
          <div className="mt-6 space-y-3 border-t border-slate-200 pt-6">{[75, 50].map((w) => <div key={w} className="h-2 rounded bg-slate-200" style={{ width: `${w}%` }} />)}</div>
        </div>
      </div>
    </div>
  );
}

function shiftDate(dateStr, period, dir) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (period === 'week') d.setUTCDate(d.getUTCDate() + dir * 7);
  else if (period === 'month') d.setUTCMonth(d.getUTCMonth() + dir, 1);
  else d.setUTCFullYear(d.getUTCFullYear() + dir, 0, 1);
  return d.toISOString().slice(0, 10);
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const PERIODS = [
  ['week', 'Weekly'],
  ['month', 'Monthly'],
  ['year', 'Yearly'],
];

function CalendarSection() {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [period, setPeriod] = useState('month');
  const [anchor, setAnchor] = useState(todayStr);
  const [selected, setSelected] = useState(null);
  const { data: cal, error } = useData(`/calendar?period=${period}&date=${anchor}`);

  const maxSpent = cal ? Math.max(...cal.series.map((s) => s.spent), 1) : 1;
  const activeIdx = PERIODS.findIndex(([p]) => p === period);

  return (
    <div className="panel space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Activity &amp; Cash Flow Calendar</h2>
          <p className="text-xs text-slate-500">{cal?.label ?? 'Loading period…'}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative grid grid-cols-3 rounded-lg border border-slate-200 bg-slate-100 p-0.5">
            <span
              className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-md bg-white shadow-xs transition-transform duration-200 ease-out"
              style={{ transform: `translateX(${activeIdx * 100}%)` }}
            />
            {PERIODS.map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => { setPeriod(id); setSelected(null); }}
                className={`relative z-10 rounded-md px-3 py-1 text-xs font-medium transition-colors duration-150 ${
                  period === id ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <button type="button" className="btn-secondary !px-2.5 !py-1 text-xs" onClick={() => { setAnchor(shiftDate(anchor, period, -1)); setSelected(null); }} aria-label="Previous period">‹</button>
            <button type="button" className="btn-secondary !px-2.5 !py-1 text-xs" onClick={() => { setAnchor(todayStr); setSelected(null); }}>Today</button>
            <button type="button" className="btn-secondary !px-2.5 !py-1 text-xs" onClick={() => { setAnchor(shiftDate(anchor, period, 1)); setSelected(null); }} aria-label="Next period">›</button>
          </div>
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}

      {cal && (
        <div key={`${period}-${cal.start}`} className="animate-view space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">Period Income</p>
              <p className="mt-1 text-base font-semibold tabular-nums text-emerald-700"><CountUp value={Number(cal.totals.income)} format={inr} /></p>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">Period Spent</p>
              <p className="mt-1 text-base font-semibold tabular-nums text-slate-900"><CountUp value={Number(cal.totals.spent)} format={inr} /></p>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">Net Savings</p>
              <p className={`mt-1 text-base font-semibold tabular-nums ${cal.totals.net >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}><CountUp value={Number(cal.totals.net)} format={inr} /></p>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">Habits &amp; Tasks</p>
              <p className="mt-1 text-base font-semibold tabular-nums text-slate-900">{cal.totals.habits} · {cal.totals.tasks}</p>
            </div>
          </div>

          <InView height={220}><ResponsiveContainer height={220}>
            <AreaChart data={cal.series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6ee7b7" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#6ee7b7" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="spentGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#d9c8a0" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="#d9c8a0" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#2c2c31" />
              <XAxis dataKey="label" tick={{ fill: '#98958e', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={(v) => `₹${Math.round(v / 100)}`} tick={{ fill: '#98958e', fontSize: 11 }} axisLine={false} tickLine={false} width={60} />
              <Tooltip
                formatter={(v, name) => [inr(v), name === 'income' ? 'Income' : 'Spent']}
                contentStyle={{ borderRadius: '8px', border: '1px solid #2c2c31', boxShadow: '0 4px 12px rgba(15,23,42,0.06)', fontSize: '12px' }}
              />
              <Area isAnimationActive={!reduced} animationDuration={1400} type="monotone" dataKey="income" stroke="#6ee7b7" strokeWidth={2} fill="url(#incomeGrad)" />
              <Area isAnimationActive={!reduced} animationDuration={1400} type="monotone" dataKey="spent" stroke="#d9c8a0" strokeWidth={2} fill="url(#spentGrad)" />
            </AreaChart>
          </ResponsiveContainer></InView>

          {period === 'month' && (
            <div className="space-y-2">
              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium uppercase tracking-wider text-slate-400">
                {WEEKDAYS.map((w) => <div key={w}>{w}</div>)}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: cal.firstWeekday }).map((_, i) => <div key={`pad-${i}`} className="h-16 rounded-lg bg-slate-50/40" />)}
                {cal.series.map((d) => {
                  const ratio = d.spent / maxSpent;
                  const isToday = d.key === todayStr;
                  const isSel = selected?.key === d.key;
                  const bg = d.spent === 0 ? 'bg-white' : ratio > 0.65 ? 'bg-slate-900 text-white' : ratio > 0.25 ? 'bg-slate-200/80' : 'bg-slate-100/80';
                  return (
                    <button
                      key={d.key}
                      type="button"
                      onClick={() => setSelected(d)}
                      className={`flex h-16 flex-col justify-between rounded-lg border p-1.5 text-left transition-all duration-150 hover:scale-[1.02] ${bg} ${
                        isSel ? 'border-slate-900 ring-2 ring-slate-900/20' : isToday ? 'border-indigo-500' : 'border-slate-200/70'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-medium">
                        <span className="tabular-nums">{d.day}</span>
                        <span className="flex gap-0.5">
                          {d.habits > 0 && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" title={`${d.habits} habits`} />}
                          {d.tasks > 0 && <span className="h-1.5 w-1.5 rounded-full bg-amber-500" title={`${d.tasks} tasks`} />}
                        </span>
                      </div>
                      {d.spent > 0 && (
                        <span className={`truncate text-[10px] font-medium tabular-nums ${ratio > 0.65 ? 'text-slate-200' : 'text-slate-600'}`}>
                          {inr(d.spent)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {period === 'week' && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-7">
              {cal.series.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setSelected(d)}
                  className={`flex flex-col justify-between rounded-lg border p-3 text-left transition-all duration-150 hover:border-slate-300 hover:bg-slate-50 ${
                    selected?.key === d.key ? 'border-slate-900 bg-slate-50 ring-2 ring-slate-900/15' : 'border-slate-200/80 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">{d.label}</span>
                    <span className="text-[11px] tabular-nums text-slate-400">{d.key.slice(8)}</span>
                  </div>
                  <div className="mt-3 space-y-0.5 text-[11px] tabular-nums">
                    <p className="font-medium text-slate-900">-{inr(d.spent)}</p>
                    {d.income > 0 && <p className="text-emerald-700">+{inr(d.income)}</p>}
                    <p className="text-slate-400">{d.habits}h · {d.tasks}t</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {period === 'year' && (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              {cal.series.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => { setAnchor(`${m.key}-01`); setPeriod('month'); setSelected(null); }}
                  className="rounded-lg border border-slate-200/80 bg-white p-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">{m.label}</span>
                    <span className="text-[11px] text-slate-400">Open ›</span>
                  </div>
                  <div className="mt-2 space-y-0.5 text-xs tabular-nums">
                    <p className="text-emerald-700">In: {inr(m.income)}</p>
                    <p className="text-slate-700">Out: {inr(m.spent)}</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {selected && (
            <div className="animate-view flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
              <span className="font-semibold text-slate-900 tabular-nums">{selected.key}</span>
              <span className="text-slate-600 tabular-nums">
                Spent: <strong className="text-slate-900">{inr(selected.spent)}</strong> · Income: <strong className="text-emerald-700">{inr(selected.income)}</strong> · Habits: <strong>{selected.habits}</strong> · Tasks due: <strong>{selected.tasks}</strong>
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Dashboard() {
  const { data: d, error, run } = useData('/dashboard');
  if (!d) return <Status error={error} />;

  const budgetLeft = d.budget == null ? null : d.budget - d.total;
  const stats = [
    ['Spent today', Number(d.today), 'text-slate-900'],
    ['Spent this month', Number(d.total), 'text-slate-900'],
    ['Income this month', Number(d.income), 'text-emerald-700'],
    ['Budget remaining', budgetLeft == null ? 'Not set' : Number(budgetLeft), budgetLeft == null ? 'text-slate-400' : budgetLeft < 0 ? 'text-rose-600' : 'text-emerald-700'],
    ['Daily average', Number(d.dailyAverage), 'text-slate-900'],
    ['Last month', Number(d.lastMonth), 'text-slate-600'],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Overview</h1>
          <p className="mt-1 text-sm text-slate-500">Monthly cash flow, spending breakdown, and budget status.</p>
        </div>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run('/budget', 'PUT', { amount: e.target.amount.value });
          }}
        >
          <input name="amount" type="number" step="0.01" min="0.01" placeholder="Monthly budget (₹)" className="w-44" required />
          <button className="btn-primary whitespace-nowrap">Save budget</button>
        </form>
      </div>

      <Status data={d} error={error} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map(([label, val, tone]) => (
          <div className="panel" key={label}>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
            <p className={`mt-2 text-2xl font-semibold tabular-nums tracking-tight ${tone}`}>
              {typeof val === 'number' ? <CountUp value={val} format={inr} /> : val}
            </p>
          </div>
        ))}
      </div>

      <CalendarSection />

      <div className="panel">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Spending by category</h2>
            <p className="text-xs text-slate-500">Current month distribution</p>
          </div>
        </div>
        {d.byCategory.length ? (
          <InView height={260}><ResponsiveContainer height={260}>
            <BarChart data={d.byCategory} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#2c2c31" />
              <XAxis dataKey="name" tick={{ fill: '#98958e', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={(v) => `₹${v / 100}`} tick={{ fill: '#98958e', fontSize: 12 }} axisLine={false} tickLine={false} width={64} />
              <Tooltip
                formatter={(v) => [inr(v), 'Spent']}
                contentStyle={{ borderRadius: '8px', border: '1px solid #2c2c31', boxShadow: '0 4px 12px rgba(15,23,42,0.06)', fontSize: '13px' }}
              />
              <Bar isAnimationActive={!reduced} animationDuration={1400} dataKey="amount" fill="#d9c8a0" radius={[6, 6, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer></InView>
        ) : (
          <p className="py-10 text-center text-sm text-slate-500">No expenses logged this month yet.</p>
        )}
      </div>

      {d.insights.length > 0 && (
        <div className="panel space-y-2">
          <h2 className="text-sm font-semibold text-slate-900">Insights</h2>
          <ul className="space-y-1.5 text-sm text-slate-600">
            {d.insights.map((i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                <span>{i}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

const money = [['amount', 'number'], ['date', 'date'], ['note', 'text']];
const pages = {
  expenses: [...money, ['categoryId', 'category']],
  incomes: money,
  tasks: [['title', 'text'], ['due', 'date'], ['priority', 'priority']],
  goals: [['title', 'text'], ['progress', 'number'], ['deadline', 'date']],
  habits: [['title', 'text']],
};
const labels = {
  amount: 'Amount (₹)',
  date: 'Date',
  note: 'Note',
  categoryId: 'Category',
  title: 'Title',
  due: 'Due date',
  priority: 'Priority',
  progress: 'Progress (%)',
  deadline: 'Deadline',
};
const priorityStyles = {
  high: 'bg-rose-50 text-rose-700 border-rose-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',
  low: 'bg-slate-100 text-slate-600 border-slate-200',
};

function List({ name }) {
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState(null);
  const { data, error, run } = useData(`/${name}?page=${page}`);
  const cats = useData('/categories').data ?? [];
  const value = (r, k) => (k === 'amount' ? r[k] / 100 : ['date', 'due', 'deadline'].includes(k) ? r[k]?.slice(0, 10) ?? '' : r[k]);

  async function save(e) {
    e.preventDefault();
    const form = e.target;
    const body = Object.fromEntries(new FormData(form));
    for (const k of ['due', 'deadline']) if (body[k] === '') body[k] = null;
    if (name === 'tasks') body.done = edit?.done ?? false;
    if (await run(edit ? `/${name}/${edit.id}` : `/${name}`, edit ? 'PUT' : 'POST', body)) {
      setEdit(null);
      form.reset();
    }
  }

  const options = (type) => (type === 'category' ? cats.map((c) => [c.id, c.name]) : ['medium', 'high', 'low'].map((p) => [p, p]));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold capitalize tracking-tight text-slate-900">{name}</h1>
          <p className="mt-1 text-sm text-slate-500">Manage and review your {name}.</p>
        </div>
        {data && <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600">{data.length} shown</span>}
      </div>

      <form key={(edit?.id ?? 'new') + cats.length} onSubmit={save} className="panel space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pages[name].map(([k, type]) => (
            <label key={k} className="block space-y-1 text-xs font-medium text-slate-600">
              <span>{labels[k]}</span>
              {['category', 'priority'].includes(type) ? (
                <select name={k} defaultValue={edit?.[k]}>
                  {options(type).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                </select>
              ) : (
                <input
                  name={k}
                  type={type}
                  step="0.01"
                  defaultValue={edit ? value(edit, k) : ''}
                  required={['amount', 'date', 'title'].includes(k)}
                />
              )}
            </label>
          ))}
        </div>
        <div className="flex items-center gap-2 pt-1">
          <button className="btn-primary">{edit ? 'Save changes' : `Add ${name.slice(0, -1)}`}</button>
          {edit && <button type="button" className="btn-secondary" onClick={() => setEdit(null)}>Cancel</button>}
        </div>
      </form>

      <Status data={data} error={error} />

      {data && (
        <div className="panel overflow-hidden p-0">
          {data.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">No {name} recorded yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.map((r) => {
                const dateStr = value(r, 'date') || value(r, 'due') || value(r, 'deadline');
                const catName = cats.find((c) => c.id === r.categoryId)?.name;
                return (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50/70">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-sm font-medium text-slate-900 tabular-nums ${r.done ? 'done-title text-slate-400' : ''}`}>
                          {r.title ?? inr(r.amount)}
                        </span>
                        {catName && <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600">{catName}</span>}
                        {name === 'tasks' && (
                          <span className={`rounded-md border px-2 py-0.5 text-xs font-medium capitalize ${priorityStyles[r.priority] ?? priorityStyles.medium}`}>
                            {r.priority}
                          </span>
                        )}
                        {name === 'habits' && (
                          <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium tabular-nums text-emerald-700">
                            {r.streak}-day streak
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        {r.note && <span>{r.note}</span>}
                        {dateStr && <span className="tabular-nums">{dateStr}</span>}
                        {name === 'goals' && (
                          <div className="flex items-center gap-2">
                            <Ring value={r.progress} />
                            <span className="tabular-nums font-medium text-slate-700">{r.progress}%</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {name === 'habits' && (
                        <button className="btn-secondary !py-1.5 text-xs" onClick={() => run(`/habits/${r.id}/log`, 'POST')}>
                          Done today
                        </button>
                      )}
                      {name === 'tasks' && (
                        <button
                          className="btn-secondary !py-1.5 text-xs"
                          onClick={() => run(`/tasks/${r.id}`, 'PUT', { title: r.title, priority: r.priority, due: value(r, 'due') || null, done: !r.done })}
                        >
                          {r.done ? 'Reopen' : 'Complete'}
                        </button>
                      )}
                      <button className="btn-ghost text-xs" onClick={() => setEdit(r)}>Edit</button>
                      <button className="btn-ghost text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700" onClick={() => confirm('Delete this item?') && run(`/${name}/${r.id}`, 'DELETE')}>
                        Delete
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      <div className="flex items-center justify-between">
        <button className="btn-secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span className="text-xs font-medium text-slate-500">Page {page}</span>
        <button className="btn-secondary" disabled={!data || data.length < 50} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}

function Settings() {
  const [error, setError] = useState('');
  async function download() {
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(await api('/export'), null, 2)]));
      a.download = 'lifesync.json';
      a.click();
    } catch (e) {
      setError(e.message);
    }
  }
  const remove = () =>
    confirm('Permanently delete your account and all data?') &&
    api('/account', 'DELETE').then(() => {
      sessionStorage.clear();
      location.assign('/');
    }, (e) => setError(e.message));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">Workspace defaults, data portability, and account management.</p>
      </div>
      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      <div className="panel flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Export data</h2>
          <p className="text-xs text-slate-500">Currency: INR · Timezone: Asia/Kolkata</p>
        </div>
        <button className="btn-secondary" onClick={download}>Download JSON</button>
      </div>
      <div className="panel flex flex-wrap items-center justify-between gap-4 border-rose-200/70">
        <div>
          <h2 className="text-sm font-semibold text-rose-700">Delete account</h2>
          <p className="text-xs text-slate-500">Permanently remove your profile and all financial and task records.</p>
        </div>
        <button className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-100" onClick={remove}>
          Delete account
        </button>
      </div>
    </div>
  );
}

function AnimatedRoutes() {
  const { pathname } = useLocation();
  return (
    <div key={pathname} className="animate-view">
      <Routes>
        <Route path="/" element={<Dashboard />} />
        {Object.keys(pages).map((n) => <Route key={n} path={`/${n}`} element={<List key={n} name={n} />} />)}
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </div>
  );
}

function Nav() {
  const { pathname } = useLocation();
  const nav = useRef(null);
  useEffect(() => {
    const move = () => {
      const a = nav.current.querySelector('[aria-current="page"]');
      const pill = nav.current.firstChild;
      gsap.to(pill, { autoAlpha: a ? 1 : 0, x: a?.offsetLeft ?? 0, y: a?.offsetTop ?? 0, width: a?.offsetWidth ?? 0, height: a?.offsetHeight ?? 0, duration: reduced ? 0 : 0.5, ease: 'expo.out' });
    };
    move();
    const ro = new ResizeObserver(move);
    ro.observe(nav.current);
    return () => ro.disconnect();
  }, [pathname]);
  return (
    <nav ref={nav} className="relative flex flex-wrap items-center gap-1">
      <span className="pointer-events-none invisible absolute left-0 top-0 rounded-full bg-slate-900" />
      {['', ...Object.keys(pages), 'settings'].map((p) => (
        <NavLink key={p} to={`/${p}`} end className={({ isActive }) => `relative rounded-full px-3 py-1.5 text-sm font-medium capitalize transition-colors ${isActive ? 'text-white' : 'text-slate-600 hover:text-slate-900'}`}>
          {p || 'dashboard'}
        </NavLink>
      ))}
    </nav>
  );
}

function Shell() {
  const { pathname } = useLocation();
  const main = useReveal(pathname);
  return (
    <main ref={main} className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <AnimatedRoutes />
    </main>
  );
}

function App() {
  useLenis();
  if (!sessionStorage.token) return <Auth />;
  return (
    <BrowserRouter>
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 pr-2">
            <BrandMark />
            <span className="text-base font-semibold tracking-tight text-slate-900">LifeSync</span>
          </div>
          <Nav />
          <button
            className="btn-ghost ml-auto text-xs"
            onClick={() => {
              if (!confirm('Log out of LifeSync?')) return;
              sessionStorage.clear();
              localStorage.clear();
              location.assign('/');
            }}
          >
            Log out
          </button>
        </div>
      </header>
      <Shell />
    </BrowserRouter>
  );
}

createRoot(document.getElementById('root')).render(<><Preloader /><App /></>);
