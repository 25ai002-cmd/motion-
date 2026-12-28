import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import './style.css';
import { CountUp, InView, Ring, Preloader, useLenis, useReveal, useMagnetic, useHero, reduced } from './motion.jsx';

const API = import.meta.env.VITE_API_URL || (location.hostname.endsWith('onrender.com') ? 'https://lifesync-api-8rde.onrender.com' : '');
const inr = (p) => {
  const n = Number(p) / 100;
  const hasFraction = Math.round(Number(p)) % 100 !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(n);
};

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

function ConfirmModal({ title, message, confirmLabel = 'Confirm', danger = false, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs" onClick={onCancel}>
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        <p className="mt-1.5 text-sm text-slate-500">{message}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
          <button
            type="button"
            onClick={onConfirm}
            className={danger
              ? 'inline-flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100'
              : 'btn-accent'}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

const BrandMark = () => (
  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f0be4a] text-sm font-bold text-[#0f0f11] shadow-xs">
    L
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

function localTodayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getIstParts() {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hour12: false });
  const parts = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]));
  const y = Number(parts.year), m = Number(parts.month), d = Number(parts.day), h = Number(parts.hour);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const daysLeft = Math.max(0, daysInMonth - d);
  const monthDate = new Date(Date.UTC(y, m - 1, 1));
  const prevDate = new Date(Date.UTC(y, m - 2, 1));
  const monthName = monthDate.toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' });
  const prevMonthShort = prevDate.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }).toUpperCase();
  const greeting = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const todayIso = `${parts.year}-${parts.month}-${parts.day}`;
  return { greeting, monthName, prevMonthShort, dayOfMonth: d, daysInMonth, daysLeft, todayIso };
}

const INCOME_CATEGORIES = ['Salary', 'Pocket Money', 'Freelance', 'Business', 'Other'];

function QuickEntryModal({ mode, cats, todayIso, onClose, onSave }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const isExpense = mode === 'expenses';
  async function handleSubmit(e) {
    e.preventDefault();
    setErr('');
    const body = Object.fromEntries(new FormData(e.target));
    if (isExpense && !body.categoryId) {
      setErr('Please wait for categories to load or create a category first.');
      return;
    }
    setBusy(true);
    const ok = await onSave(`/${mode}`, 'POST', body);
    setBusy(false);
    if (ok) onClose();
    else setErr('Could not save entry. Please check your inputs and try again.');
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">{isExpense ? 'Add expense' : 'Add income'}</h2>
          <button type="button" onClick={onClose} className="btn-ghost !px-2 !py-1 text-slate-400 hover:text-slate-900" aria-label="Close">✕</button>
        </div>
        {err && <div role="alert" className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{err}</div>}
        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <label className="block space-y-1 text-xs font-medium text-slate-600">
            <span>Amount (₹)</span>
            <input name="amount" type="number" step="0.01" min="0.01" placeholder="0" autoFocus required />
          </label>
          {isExpense ? (
            <label className="block space-y-1 text-xs font-medium text-slate-600">
              <span>Category</span>
              <select key={cats.length} name="categoryId" defaultValue={cats[0]?.id ?? ''} required>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
          ) : (
            <label className="block space-y-1 text-xs font-medium text-slate-600">
              <span>Category</span>
              <select name="category" defaultValue="Salary" required>
                {INCOME_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
          )}
          <label className="block space-y-1 text-xs font-medium text-slate-600">
            <span>Date</span>
            <input name="date" type="date" defaultValue={todayIso} required />
          </label>
          <label className="block space-y-1 text-xs font-medium text-slate-600">
            <span>Note</span>
            <input name="note" type="text" placeholder={isExpense ? 'Coffee, groceries…' : 'Salary, freelance…'} />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={busy} className={isExpense ? 'btn-accent' : 'btn-primary'}>
              {busy ? 'Saving…' : isExpense ? 'Add expense' : 'Add income'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const alertStyles = {
  risk: 'border-rose-500/40 bg-rose-950/40 text-rose-200',
  critical: 'border-rose-500/40 bg-rose-950/30 text-rose-200',
  warning: 'border-amber-500/40 bg-amber-950/30 text-amber-200',
  info: 'border-sky-500/40 bg-sky-950/30 text-sky-200',
};
const alertBadges = {
  risk: 'Savings Risk',
  critical: '100% Limit',
  warning: '85% Warning',
  info: '70% Notice',
};

function Dashboard() {
  const { data: d, error, run } = useData('/dashboard');
  const cats = useData('/categories').data ?? [];
  const [modal, setModal] = useState(null);
  const [editingBudget, setEditingBudget] = useState(false);
  const [editingSavings, setEditingSavings] = useState(false);
  const [justDoneId, setJustDoneId] = useState(null);

  if (!d) return <Status error={error} />;

  const { greeting, monthName, prevMonthShort, dayOfMonth, daysInMonth, daysLeft, todayIso } = getIstParts();
  const firstName = (d.userName || '').trim().split(/\s+/)[0];
  const total = Number(d.total);
  const income = Number(d.income);
  const budget = d.budget != null ? Number(d.budget) : null;
  const budgetLeft = budget == null ? null : budget - total;
  const pctUsed = budget && budget > 0 ? Math.round((total / budget) * 100) : 0;
  const pctMonth = Math.round((dayOfMonth / daysInMonth) * 100);
  const perDay = budgetLeft != null ? (daysLeft > 0 ? Math.round(budgetLeft / daysLeft) : budgetLeft) : 0;
  const netSaved = income - total;
  const savingsRate = income > 0 ? Math.round((netSaved / income) * 100) : 0;
  const habitsDone = d.habitsToday?.done ?? 0;
  const habitsTotal = d.habitsToday?.total ?? 0;
  const sv = d.savings ?? {
    totalIncome: income,
    totalExpenses: total,
    savingsTarget: 0,
    availableBudget: income,
    remainingBudget: income - total,
    projectedSavings: income - total,
    budgetUsedPct: 0,
    savingsProgressPct: 0,
    savingsProtected: true,
  };
  const activeAlerts = (d.alerts ?? []).filter((a) => !a.acknowledged || a.severity === 'risk');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {greeting}{firstName ? `, ${firstName}` : ''}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {budgetLeft == null
              ? `Set a monthly budget to track your daily pace for ${monthName}.`
              : budgetLeft >= 0
                ? `You have ${inr(budgetLeft)} left for the next ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} of ${monthName}.`
                : `You are ${inr(Math.abs(budgetLeft))} over budget with ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left in ${monthName}.`}
          </p>
        </div>

        <div className="flex w-full items-center gap-2.5 sm:w-auto">
          <button type="button" className="btn-secondary min-h-[44px] flex-1 touch-manipulation sm:min-h-0 sm:flex-initial" onClick={() => setModal('incomes')}>
            + Income
          </button>
          <button type="button" className="btn-accent min-h-[44px] flex-1 touch-manipulation sm:min-h-0 sm:flex-initial" onClick={() => setModal('expenses')}>
            + Add expense
          </button>
        </div>
      </div>

      <Status data={d} error={error} />

      {activeAlerts.length > 0 && (
        <div className="space-y-2.5">
          {activeAlerts.map((a) => (
            <div key={a.id ?? a.type} role="alert" className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${alertStyles[a.severity] ?? alertStyles.info}`}>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-md border border-current/30 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
                  {alertBadges[a.severity] ?? 'Alert'}
                </span>
                <span className="font-medium">{a.message}</span>
              </div>
              {a.id && !a.acknowledged && (
                <button
                  type="button"
                  onClick={() => run(`/alerts/${a.id}/acknowledge`, 'POST')}
                  className="rounded-lg border border-current/25 px-2.5 py-1 text-xs font-medium opacity-80 transition-opacity hover:opacity-100"
                >
                  Dismiss
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="panel space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Smart Savings Threshold · {monthName}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Protected savings are reserved before calculating your available spending budget.
            </p>
          </div>
          {!editingSavings ? (
            <button
              type="button"
              onClick={() => setEditingSavings(true)}
              className="btn-secondary !px-3 !py-1.5 text-xs"
            >
              {sv.savingsTarget > 0 ? 'Edit savings goal' : 'Set savings goal'}
            </button>
          ) : (
            <form
              className="flex flex-wrap items-center gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                const ok = await run('/savings-goal', 'PUT', { targetAmount: e.target.targetAmount.value });
                if (ok) setEditingSavings(false);
              }}
            >
              <input
                name="targetAmount"
                type="number"
                step="0.01"
                min="0"
                defaultValue={sv.savingsTarget ? sv.savingsTarget / 100 : ''}
                placeholder="Target (₹)"
                className="!w-32 !px-2.5 !py-1.5 text-xs"
                autoFocus
                required
              />
              <button type="submit" className="btn-accent !px-3 !py-1.5 text-xs">Save</button>
              <button type="button" onClick={() => setEditingSavings(false)} className="btn-ghost !px-2.5 !py-1.5 text-xs">Cancel</button>
            </form>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-xl border border-slate-200/70 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Monthly income</p>
            <p className="mt-1.5 text-lg font-bold tabular-nums text-[#56c98e]">{inr(sv.totalIncome)}</p>
          </div>
          <div className="rounded-xl border border-slate-200/70 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Total expenses</p>
            <p className="mt-1.5 text-lg font-bold tabular-nums text-slate-900">{inr(sv.totalExpenses)}</p>
          </div>
          <div className="rounded-xl border border-slate-200/70 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Protected savings</p>
            <p className="mt-1.5 text-lg font-bold tabular-nums text-[#f0be4a]">{inr(sv.savingsTarget)}</p>
          </div>
          <div className="rounded-xl border border-slate-200/70 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Projected savings</p>
            <p className={`mt-1.5 text-lg font-bold tabular-nums ${sv.savingsProtected ? 'text-[#56c98e]' : 'text-rose-600'}`}>
              {sv.projectedSavings < 0 ? '−' : ''}{inr(Math.abs(sv.projectedSavings))}
            </p>
          </div>
          <div className="col-span-2 rounded-xl border border-slate-200/70 p-3.5 sm:col-span-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Remaining budget</p>
            <p className={`mt-1.5 text-lg font-bold tabular-nums ${sv.remainingBudget >= 0 ? 'text-slate-900' : 'text-rose-600'}`}>
              {sv.remainingBudget < 0 ? '−' : ''}{inr(Math.abs(sv.remainingBudget))}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600">Savings progress</span>
              <span className={`font-semibold tabular-nums ${sv.savingsProtected ? 'text-[#56c98e]' : 'text-rose-600'}`}>
                {sv.savingsProgressPct}% of {inr(sv.savingsTarget)} goal
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#242429]">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${sv.savingsProtected ? 'bg-[#56c98e]' : 'bg-rose-600'}`}
                style={{ width: `${Math.min(Math.max(sv.savingsProgressPct, 0), 100)}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              {sv.savingsTarget <= 0
                ? 'Set a monthly savings target to protect your savings.'
                : sv.savingsProtected
                  ? `Protected: Projected savings meet your ${inr(sv.savingsTarget)} target.`
                  : `At risk: ${inr(sv.savingsTarget - sv.projectedSavings)} below your protected target.`}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600">Expense threshold ({inr(Math.max(0, sv.availableBudget))} available)</span>
              <span className={`font-semibold tabular-nums ${
                sv.budgetUsedPct >= 100 ? 'text-rose-600' : sv.budgetUsedPct >= 85 ? 'text-amber-600' : sv.budgetUsedPct >= 70 ? 'text-[#f0be4a]' : 'text-[#56c98e]'
              }`}>
                {sv.budgetUsedPct}% used
              </span>
            </div>
            <div className="relative mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#242429]">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${
                  sv.budgetUsedPct >= 100 ? 'bg-rose-600' : sv.budgetUsedPct >= 85 ? 'bg-amber-600' : sv.budgetUsedPct >= 70 ? 'bg-[#f0be4a]' : 'bg-[#56c98e]'
                }`}
                style={{ width: `${Math.min(Math.max(sv.budgetUsedPct, 0), 100)}%` }}
              />
              <span className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-slate-400/50" style={{ left: '70%' }} title="70% Info threshold" />
              <span className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-amber-400/70" style={{ left: '85%' }} title="85% Warning threshold" />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Alerts trigger at 70% (Info), 85% (Warning), and 100% (Critical) of available spending budget.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="panel flex flex-col justify-between p-6 lg:col-span-7">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                {monthName} budget
              </p>
              {!editingBudget ? (
                <button
                  type="button"
                  onClick={() => setEditingBudget(true)}
                  className="text-xs font-medium text-slate-400 transition-colors hover:text-slate-900"
                >
                  {budget == null ? 'Set budget' : 'Edit budget'}
                </button>
              ) : (
                <form
                  className="flex items-center gap-1.5"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const ok = await run('/budget', 'PUT', { amount: e.target.amount.value });
                    if (ok) setEditingBudget(false);
                  }}
                >
                  <input
                    name="amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    defaultValue={budget != null ? budget / 100 : ''}
                    placeholder="Budget (₹)"
                    className="!w-28 !px-2.5 !py-1 text-xs"
                    autoFocus
                    required
                  />
                  <button type="submit" className="btn-accent !px-2.5 !py-1 text-xs">Save</button>
                  <button type="button" onClick={() => setEditingBudget(false)} className="btn-ghost !px-2 !py-1 text-xs">Cancel</button>
                </form>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-baseline gap-2.5">
              <span className="text-4xl font-bold tracking-tight tabular-nums text-slate-900 sm:text-[42px]">
                <CountUp value={total} format={inr} />
              </span>
              <span className="text-sm font-medium text-slate-500 sm:text-base">
                {budget != null ? `of ${inr(budget)} spent` : 'spent this month'}
              </span>
            </div>

            {budget != null && (
              <>
                <div className="relative mt-5 h-2.5 w-full overflow-hidden rounded-full bg-[#242429]">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ease-out ${pctUsed > 100 ? 'bg-rose-600' : 'bg-[#f0be4a]'}`}
                    style={{ width: `${Math.min(pctUsed, 100)}%` }}
                  />
                  <span
                    className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-slate-900/90"
                    style={{ left: `${Math.min(Math.max(pctMonth, 1), 99)}%` }}
                    title={`${pctMonth}% of month gone`}
                  />
                </div>

                <p className="mt-3 text-xs text-slate-500">
                  <strong className="font-semibold text-slate-900">{pctUsed}%</strong> used · {pctMonth}% of month gone
                </p>

                <p className={`mt-2.5 text-sm font-medium ${
                  budgetLeft < 0 ? 'text-rose-600' : pctUsed > pctMonth + 10 ? 'text-amber-600' : 'text-[#56c98e]'
                }`}>
                  {budgetLeft < 0
                    ? `Over budget by ${inr(Math.abs(budgetLeft))}`
                    : pctUsed > pctMonth + 10
                      ? `Ahead of pace — ${inr(perDay)}/day left`
                      : `On track — ${inr(perDay)}/day available`}
                </p>
              </>
            )}
          </div>

          <div className="mt-7 grid grid-cols-3 divide-x divide-slate-200/80 border-t border-slate-200/80 pt-5">
            <div className="pr-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Today</p>
              <p className="mt-2 text-lg font-bold tabular-nums text-slate-900">
                <CountUp value={Number(d.today)} format={inr} />
              </p>
            </div>
            <div className="px-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Daily avg</p>
              <p className="mt-2 text-lg font-bold tabular-nums text-slate-900">
                <CountUp value={Number(d.dailyAverage)} format={inr} />
              </p>
            </div>
            <div className="pl-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">VS {prevMonthShort}</p>
              <p className="mt-2 text-lg font-bold tabular-nums text-slate-900">
                <CountUp value={Number(d.lastMonth)} format={inr} />
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-5 lg:col-span-5">
          <div className="panel flex-1 p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Cash flow · {monthName}
            </p>
            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-slate-500">Income</span>
                <span className="text-lg font-bold tabular-nums text-[#56c98e]">
                  +<CountUp value={income} format={inr} />
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-slate-500">Spent</span>
                <span className="text-lg font-bold tabular-nums text-slate-900">
                  −<CountUp value={total} format={inr} />
                </span>
              </div>
            </div>

            <div className="my-5 border-t border-slate-200/80" />

            <div className="flex items-start justify-between gap-4">
              <span className="text-sm text-slate-500">Net saved</span>
              <div className="text-right">
                <p className={`text-lg font-bold tabular-nums ${netSaved >= 0 ? 'text-slate-900' : 'text-rose-600'}`}>
                  {netSaved < 0 ? '−' : ''}<CountUp value={Math.abs(netSaved)} format={inr} />
                </p>
                <p className={`mt-0.5 text-xs font-semibold tabular-nums ${netSaved >= 0 ? 'text-[#56c98e]' : 'text-rose-600'}`}>
                  {savingsRate}%
                </p>
              </div>
            </div>
          </div>

          <div className="panel space-y-3 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Habits today</p>
                <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
                  {habitsDone} / {habitsTotal} done
                </p>
              </div>
              <NavLink to="/habits" className="text-xs font-medium text-slate-400 transition-colors hover:text-slate-900">
                Manage ›
              </NavLink>
            </div>
            {habitsTotal > 0 && (
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#242429]">
                <div
                  className="h-full rounded-full bg-[#56c98e] transition-all duration-500 ease-out"
                  style={{ width: `${Math.round((habitsDone / habitsTotal) * 100)}%` }}
                />
              </div>
            )}
            {(d.habitsToday?.items?.length ?? 0) > 0 ? (
              <div className="max-h-60 space-y-2 overflow-y-auto pr-1 sm:max-h-44 sm:space-y-1.5">
                {d.habitsToday.items.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={async () => {
                      const markingDone = !h.done;
                      if (markingDone) {
                        setJustDoneId(h.id);
                        setTimeout(() => setJustDoneId((id) => (id === h.id ? null : id)), 700);
                      }
                      await run(`/habits/${h.id}/log`, h.done ? 'DELETE' : 'POST');
                    }}
                    className={`flex min-h-[44px] w-full touch-manipulation items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-all duration-300 active:scale-[0.98] sm:min-h-0 sm:rounded-lg sm:px-3 sm:py-2 sm:text-xs ${
                      h.done
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-[#56c98e]'
                        : 'border-slate-200/70 text-slate-700 hover:border-slate-300'
                    } ${justDoneId === h.id ? 'habit-burst' : ''}`}
                  >
                    <span className={`truncate font-medium transition-opacity duration-300 ${h.done ? 'done-title opacity-85' : ''}`}>{h.title}</span>
                    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors duration-300 sm:rounded-md sm:px-2 sm:py-0.5 sm:text-[11px] ${
                      h.done ? 'bg-emerald-500/20 text-[#56c98e]' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {h.done ? (
                        <>
                          <svg className="habit-check h-3.5 w-3.5 sm:h-3 sm:w-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                          </svg>
                          Done
                        </>
                      ) : 'Mark done'}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <NavLink to="/habits" className="block text-xs text-slate-500 hover:text-slate-900">
                No habits yet — add one to track daily ›
              </NavLink>
            )}
          </div>
        </div>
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
              <YAxis tickFormatter={(v) => `₹${Math.round(v / 100)}`} tick={{ fill: '#98958e', fontSize: 12 }} axisLine={false} tickLine={false} width={64} />
              <Tooltip
                formatter={(v) => [inr(v), 'Spent']}
                contentStyle={{ borderRadius: '8px', border: '1px solid #2c2c31', boxShadow: '0 4px 12px rgba(15,23,42,0.06)', fontSize: '13px' }}
              />
              <Bar isAnimationActive={!reduced} animationDuration={1400} dataKey="amount" fill="#f0be4a" radius={[6, 6, 0, 0]} maxBarSize={48} />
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

      {d.monthlyHistory?.length > 0 && (
        <div className="panel space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Previous monthly reports</h2>
            <p className="text-xs text-slate-500">Preserved financial summaries across monthly resets.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200/80 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-2 pr-4 font-semibold">Month</th>
                  <th className="py-2 pr-4 font-semibold">Income</th>
                  <th className="py-2 pr-4 font-semibold">Expenses</th>
                  <th className="py-2 pr-4 font-semibold">Savings Goal</th>
                  <th className="py-2 font-semibold">Net Saved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/50 tabular-nums">
                {d.monthlyHistory.map((h) => {
                  const saved = Number(h.projectedSavings);
                  const goalMet = Number(h.savingsTarget) > 0 && saved >= Number(h.savingsTarget);
                  return (
                    <tr key={h.id}>
                      <td className="py-2.5 pr-4 font-medium text-slate-900">{h.month}</td>
                      <td className="py-2.5 pr-4 text-[#56c98e]">{inr(h.totalIncome)}</td>
                      <td className="py-2.5 pr-4 text-slate-700">{inr(h.totalExpenses)}</td>
                      <td className="py-2.5 pr-4 text-[#f0be4a]">{inr(h.savingsTarget)}</td>
                      <td className={`py-2.5 font-semibold ${saved >= 0 ? (goalMet ? 'text-[#56c98e]' : 'text-slate-900') : 'text-rose-600'}`}>
                        {saved < 0 ? '−' : ''}{inr(Math.abs(saved))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modal && (
        <QuickEntryModal
          mode={modal}
          cats={cats}
          todayIso={todayIso}
          onClose={() => setModal(null)}
          onSave={run}
        />
      )}
    </div>
  );
}

const money = [['amount', 'number'], ['date', 'date'], ['note', 'text']];
const pages = {
  expenses: [...money, ['categoryId', 'category']],
  incomes: [['amount', 'number'], ['category', 'incomeCategory'], ['date', 'date'], ['note', 'text']],
  tasks: [['title', 'text'], ['due', 'date'], ['priority', 'priority']],
  goals: [['title', 'text'], ['progress', 'number'], ['deadline', 'date']],
  habits: [['title', 'text']],
};
const labels = {
  amount: 'Amount (₹)',
  date: 'Date',
  note: 'Note',
  categoryId: 'Category',
  category: 'Category',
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
  const [deleteTarget, setDeleteTarget] = useState(null);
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

  const options = (type) => (
    type === 'category'
      ? cats.map((c) => [c.id, c.name])
      : type === 'incomeCategory'
        ? INCOME_CATEGORIES.map((c) => [c, c])
        : ['medium', 'high', 'low'].map((p) => [p, p])
  );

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
              {['category', 'incomeCategory', 'priority'].includes(type) ? (
                <select name={k} defaultValue={edit?.[k] ?? (type === 'incomeCategory' ? 'Salary' : undefined)}>
                  {options(type).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                </select>
              ) : (
                <input
                  name={k}
                  type={type}
                  step="0.01"
                  defaultValue={edit ? value(edit, k) : type === 'date' ? localTodayIso() : ''}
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
                const catName = cats.find((c) => c.id === r.categoryId)?.name ?? (name === 'incomes' ? r.category : null);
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
                      <button className="btn-ghost text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700" onClick={() => setDeleteTarget(r)}>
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

      {deleteTarget && (
        <ConfirmModal
          title="Delete item"
          message="Are you sure you want to delete this item? This action cannot be undone."
          confirmLabel="Delete"
          danger
          onCancel={() => setDeleteTarget(null)}
          onConfirm={async () => {
            const id = deleteTarget.id;
            setDeleteTarget(null);
            await run(`/${name}/${id}`, 'DELETE');
          }}
        />
      )}
    </div>
  );
}

function Settings() {
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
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
        <button className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-100" onClick={() => setConfirmDelete(true)}>
          Delete account
        </button>
      </div>
      {confirmDelete && (
        <ConfirmModal
          title="Delete account"
          message="Permanently delete your account and all financial, task, goal, and habit records?"
          confirmLabel="Delete account"
          danger
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => {
            setConfirmDelete(false);
            remove();
          }}
        />
      )}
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

const NAV_ITEMS = [
  ['/', 'Dashboard'],
  ['/expenses', 'Expenses'],
  ['/incomes', 'Income'],
  ['/tasks', 'Tasks'],
  ['/goals', 'Goals'],
  ['/habits', 'Habits'],
];

function Nav() {
  return (
    <nav className="no-scrollbar flex items-center gap-5 overflow-x-auto sm:gap-7">
      {NAV_ITEMS.map(([to, label]) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            `whitespace-nowrap text-sm font-medium transition-colors ${
              isActive ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
            }`
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

function initialsOf(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'LS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function UserMenu() {
  const { data: me } = useData('/me');
  const [open, setOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const onDoc = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  return (
    <div ref={menuRef} className="relative ml-auto shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-900"
        aria-label="Account menu"
        aria-expanded={open}
      >
        {initialsOf(me?.name)}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
          {me?.name && (
            <div className="border-b border-slate-200/80 px-3 py-2">
              <p className="truncate text-xs font-semibold text-slate-900">{me.name}</p>
              {me.email && <p className="truncate text-[11px] text-slate-500">{me.email}</p>}
            </div>
          )}
          <NavLink
            to="/settings"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Settings
          </NavLink>
          <button
            type="button"
            className="block w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50"
            onClick={() => {
              setOpen(false);
              setConfirmLogout(true);
            }}
          >
            Log out
          </button>
        </div>
      )}
      {confirmLogout && (
        <ConfirmModal
          title="Log out"
          message="Log out of LifeSync?"
          confirmLabel="Log out"
          onCancel={() => setConfirmLogout(false)}
          onConfirm={() => {
            sessionStorage.clear();
            localStorage.clear();
            location.assign('/');
          }}
        />
      )}
    </div>
  );
}

function Shell() {
  const { pathname } = useLocation();
  const main = useReveal(pathname);
  return (
    <main ref={main} className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <AnimatedRoutes />
    </main>
  );
}

function App() {
  useLenis();
  if (!sessionStorage.token) return <Auth />;
  return (
    <BrowserRouter>
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-slate-50/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-3 sm:px-6 lg:px-8">
          <NavLink to="/" className="flex shrink-0 items-center gap-2.5">
            <BrandMark />
            <span className="text-base font-semibold tracking-tight text-slate-900">LifeSync</span>
          </NavLink>
          <Nav />
          <UserMenu />
        </div>
      </header>
      <Shell />
    </BrowserRouter>
  );
}

createRoot(document.getElementById('root')).render(<><Preloader /><App /></>);
