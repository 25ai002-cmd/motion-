import { Component, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import './style.css';
import { CountUp, InView, Ring, Preloader, useLenis, useReveal, useMagnetic, useHero, reduced } from './motion.jsx';

const API = import.meta.env.VITE_API_URL || (location.hostname.endsWith('onrender.com') ? 'https://lifesync-api-8rde.onrender.com' : '');
const THEMES = [
  ['light', 'Light'],
  ['dark', 'Dark'],
  ['warm', 'Warm'],
];
function getTheme() {
  const t = localStorage.getItem('theme');
  return THEMES.some(([k]) => k === t) ? t : 'light';
}
function applyTheme(t) {
  localStorage.setItem('theme', t);
  document.documentElement.dataset.theme = t;
}
applyTheme(getTheme());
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
  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0E5E5B] text-sm font-bold text-white shadow-xs">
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
    <div ref={hero} className="atmosphere relative grid min-h-screen items-center gap-8 overflow-hidden px-5 pt-7 pb-10 sm:gap-12 sm:px-6 sm:py-14 lg:grid-cols-2 lg:px-20">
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
      <div className="preview relative [perspective:900px]" aria-hidden="true">
        <div className="preview-float mx-auto max-w-md rounded-2xl border border-slate-200/80 bg-white/85 p-6 shadow-2xl backdrop-blur-sm sm:p-8">
          <p className="text-sm text-slate-500">Cash flow</p>
          <div className="mt-5 flex h-36 items-end gap-2.5 sm:mt-6 sm:h-48 sm:gap-3">
            {[35, 55, 42, 70, 52, 84, 66, 95].map((h, i) => <span key={i} className="pbar flex-1 rounded-t bg-gradient-to-t from-[#0E5E5B]/20 to-[#0E5E5B]" style={{ height: `${h}%` }} />)}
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
  risk: 'border-rose-200 bg-rose-50 text-rose-700',
  critical: 'border-rose-200 bg-rose-50 text-rose-700',
  warning: 'border-amber-200 bg-amber-50 text-amber-700',
  info: 'border-[#0E5E5B]/25 bg-[#0E5E5B]/8 text-[#0E5E5B]',
};
const alertBadges = {
  risk: 'Savings Risk',
  critical: '100% Limit',
  warning: '85% Warning',
  info: '70% Notice',
};

const Icons = {
  Today: () => <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11 12 4l9 7v9H3z" /></svg>,
  Money: () => <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19V9M10 19V5M16 19v-7M22 19H2" /></svg>,
  Plan: () => <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>,
  Me: () => <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>,
  Plus: () => <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>,
  Search: () => <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>,
  Check: () => <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5L20 7" /></svg>,
  Expense: () => <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16l-2 12H6z" /><path d="M9 7a3 3 0 0 1 6 0" /></svg>,
  Income: () => <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>,
};

function AddAnythingSheet({ initialMode = null, onClose, onSaved }) {
  const [mode, setMode] = useState(initialMode);
  const [nl, setNl] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const cats = useData('/categories').data ?? [];
  const todayIso = localTodayIso();

  async function handleNl(e) {
    e.preventDefault();
    const v = nl.trim();
    if (!v) return;
    setErr('');
    const amtMatch = v.match(/(\d+(?:\.\d{1,2})?)/);
    setBusy(true);
    try {
      if (amtMatch) {
        const amt = amtMatch[1];
        const note = v.replace(amtMatch[0], '').replace(/\b(today|tomorrow)\b/gi, '').trim() || 'Quick entry';
        const isInc = /\b(salary|income|freelance|pocket|bonus|earned)\b/i.test(v);
        if (isInc) {
          await api('/incomes', 'POST', { amount: amt, category: 'Salary', date: todayIso, note });
        } else {
          if (!cats[0]?.id) throw new Error('Categories still loading.');
          await api('/expenses', 'POST', { amount: amt, categoryId: cats[0].id, date: todayIso, note });
        }
      } else {
        await api('/tasks', 'POST', { title: v, due: todayIso, priority: 'medium', done: false });
      }
      onSaved?.();
      onClose();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleStructured(e) {
    e.preventDefault();
    setErr('');
    const body = Object.fromEntries(new FormData(e.target));
    if (mode === 'expenses' && !body.categoryId) {
      setErr('Please wait for categories to load.');
      return;
    }
    if (mode === 'tasks') body.done = false;
    setBusy(true);
    try {
      await api(`/${mode}`, 'POST', body);
      onSaved?.();
      onClose();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#18202A]/40 backdrop-blur-[2px] sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-t-3xl border border-slate-200 bg-white px-5 pt-3 pb-7 shadow-2xl sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-slate-200 sm:hidden" />
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            {mode ? `Add ${mode.slice(0, -1)}` : 'Add anything'}
          </h2>
          <div className="flex items-center gap-2">
            {mode && (
              <button type="button" onClick={() => { setMode(null); setErr(''); }} className="text-xs font-medium text-[#0E5E5B]">
                All types
              </button>
            )}
            <button type="button" onClick={onClose} className="btn-ghost !px-2 !py-1 text-slate-400 hover:text-slate-900" aria-label="Close">✕</button>
          </div>
        </div>

        {err && <div role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{err}</div>}

        {!mode ? (
          <>
            <div className="mt-4 grid grid-cols-4 gap-2">
              {[
                ['expenses', 'Expense', Icons.Expense],
                ['incomes', 'Income', Icons.Income],
                ['tasks', 'Task', Icons.Plan],
                ['habits', 'Habit', Icons.Check],
              ].map(([m, label, Icon]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className="flex min-h-[72px] touch-manipulation flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-2 text-xs font-medium text-slate-800 transition-colors hover:border-[#0E5E5B]/40 hover:bg-[#0E5E5B]/5"
                >
                  <span className="text-[#0E5E5B]"><Icon /></span>
                  {label}
                </button>
              ))}
            </div>
            <form onSubmit={handleNl} className="mt-4 flex gap-2">
              <input
                value={nl}
                onChange={(e) => setNl(e.target.value)}
                placeholder="coffee 180, salary 15000, or call mom"
                autoFocus
              />
              <button type="submit" disabled={busy} className="btn-primary shrink-0 px-4">
                {busy ? '…' : 'Add'}
              </button>
            </form>
            <p className="mt-2 text-xs text-slate-500">
              Type a quick expense, income, or task — or pick a tile above.
            </p>
          </>
        ) : (
          <form onSubmit={handleStructured} className="mt-4 space-y-3.5">
            {(mode === 'expenses' || mode === 'incomes') && (
              <label className="block space-y-1 text-xs font-medium text-slate-600">
                <span>Amount (₹)</span>
                <input name="amount" type="number" step="0.01" min="0.01" placeholder="0" autoFocus required />
              </label>
            )}
            {mode === 'expenses' && (
              <label className="block space-y-1 text-xs font-medium text-slate-600">
                <span>Category</span>
                <select key={cats.length} name="categoryId" defaultValue={cats[0]?.id ?? ''} required>
                  {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
            )}
            {mode === 'incomes' && (
              <label className="block space-y-1 text-xs font-medium text-slate-600">
                <span>Category</span>
                <select name="category" defaultValue="Salary" required>
                  {INCOME_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
            )}
            {(mode === 'tasks' || mode === 'habits' || mode === 'goals') && (
              <label className="block space-y-1 text-xs font-medium text-slate-600">
                <span>Title</span>
                <input name="title" type="text" placeholder={mode === 'habits' ? 'Drink 2L water…' : 'Title…'} autoFocus required />
              </label>
            )}
            {mode === 'tasks' && (
              <label className="block space-y-1 text-xs font-medium text-slate-600">
                <span>Priority</span>
                <select name="priority" defaultValue="medium">
                  <option value="medium">medium</option>
                  <option value="high">high</option>
                  <option value="low">low</option>
                </select>
              </label>
            )}
            {mode === 'goals' && (
              <label className="block space-y-1 text-xs font-medium text-slate-600">
                <span>Progress (%)</span>
                <input name="progress" type="number" min="0" max="100" defaultValue="0" />
              </label>
            )}
            {mode !== 'habits' && (
              <label className="block space-y-1 text-xs font-medium text-slate-600">
                <span>{mode === 'tasks' ? 'Due date' : mode === 'goals' ? 'Deadline' : 'Date'}</span>
                <input name={mode === 'tasks' ? 'due' : mode === 'goals' ? 'deadline' : 'date'} type="date" defaultValue={todayIso} required={mode === 'expenses' || mode === 'incomes'} />
              </label>
            )}
            {(mode === 'expenses' || mode === 'incomes') && (
              <label className="block space-y-1 text-xs font-medium text-slate-600">
                <span>Note</span>
                <input name="note" type="text" placeholder={mode === 'expenses' ? 'Coffee, groceries…' : 'Salary, freelance…'} />
              </label>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={busy} className={mode === 'expenses' ? 'btn-accent' : 'btn-primary'}>
                {busy ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function CommandPalette({ onClose }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const exp = useData('/expenses?page=1').data ?? [];
  const inc = useData('/incomes?page=1').data ?? [];
  const tasks = useData('/tasks?page=1').data ?? [];
  const goals = useData('/goals?page=1').data ?? [];
  const habits = useData('/habits?page=1').data ?? [];
  const cats = useData('/categories').data ?? [];

  const rawQ = q.trim().toLowerCase();
  const todayIso = localTodayIso();
  const searchQ = rawQ === 'today' ? todayIso : rawQ;

  const formatDateSearch = (iso) => {
    if (!iso) return '';
    try {
      return `${iso} ${new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}`.toLowerCase();
    } catch {
      return iso;
    }
  };

  const allItems = [
    ...exp.map((e) => {
      const cat = cats.find((c) => c.id === e.categoryId)?.name ?? 'Expense';
      const d = e.date?.slice(0, 10) ?? '';
      return {
        kind: 'Expense',
        label: e.note || cat,
        sub: `${cat} · ${d}`,
        amount: inr(e.amount),
        hay: `${e.note ?? ''} ${cat} ${formatDateSearch(d)}`.toLowerCase(),
        run: () => navigate('/expenses'),
      };
    }),
    ...inc.map((i) => {
      const d = i.date?.slice(0, 10) ?? '';
      return {
        kind: 'Income',
        label: i.note || i.category || 'Income',
        sub: `${i.category || 'Salary'} · ${d}`,
        amount: `+${inr(i.amount)}`,
        hay: `${i.note ?? ''} ${i.category ?? ''} ${formatDateSearch(d)}`.toLowerCase(),
        run: () => navigate('/incomes'),
      };
    }),
    ...tasks.map((t) => {
      const d = t.due?.slice(0, 10) ?? '';
      return {
        kind: 'Task',
        label: t.title,
        sub: d ? `Due ${d} · ${t.priority}` : t.priority,
        hay: `${t.title ?? ''} ${t.priority ?? ''} ${formatDateSearch(d)}`.toLowerCase(),
        run: () => navigate('/tasks'),
      };
    }),
    ...goals.map((g) => {
      const d = g.deadline?.slice(0, 10) ?? '';
      return {
        kind: 'Goal',
        label: g.title,
        sub: d ? `Deadline ${d} · ${g.progress}%` : `${g.progress}%`,
        hay: `${g.title ?? ''} ${formatDateSearch(d)}`.toLowerCase(),
        run: () => navigate('/goals'),
      };
    }),
    ...habits.map((h) => ({
      kind: 'Habit',
      label: h.title,
      sub: `${h.streak ?? 0}-day streak`,
      hay: (h.title ?? '').toLowerCase(),
      run: () => navigate('/habits'),
    })),
  ];

  const results = searchQ ? allItems.filter((r) => r.hay.includes(searchQ)) : allItems.slice(0, 12);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-[#18202A]/40 p-3 pt-12 backdrop-blur-[2px] sm:p-4 sm:pt-16" onClick={onClose}>
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-2">
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            ← Back
          </button>
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setIdx(0); }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(i + 1, Math.max(0, results.length - 1))); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); }
              if (e.key === 'Enter' && results[idx]) { results[idx].run(); onClose(); }
            }}
            placeholder="Search by name (e.g. studs) or date (2026-12-28)…"
            className="!border-0 !px-1 !py-1.5 !ring-0"
            autoFocus
          />
          {q && (
            <button type="button" onClick={() => setQ('')} className="shrink-0 text-xs text-slate-400 hover:text-slate-700">
              Clear
            </button>
          )}
        </div>
        <ul className="max-h-80 overflow-y-auto p-2">
          {results.length === 0 ? (
            <li className="space-y-3 px-3 py-6 text-center">
              <p className="text-sm text-slate-500">
                {searchQ ? `No results found for “${q}”` : 'No entries yet.'}
              </p>
              {searchQ && (
                <button type="button" onClick={() => setQ('')} className="btn-secondary !min-h-[34px] !px-3 !py-1 text-xs">
                  ← Back
                </button>
              )}
            </li>
          ) : results.map((a, i) => (
            <li key={`${a.kind}-${a.label}-${a.sub ?? i}`}>
              <button
                type="button"
                onClick={() => { a.run(); onClose(); }}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                  i === idx ? 'bg-[#0E5E5B]/10 text-[#0E5E5B]' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                      {a.kind}
                    </span>
                    <span className="truncate font-medium">{a.label}</span>
                  </div>
                  {a.sub && <p className="mt-0.5 truncate text-xs text-slate-500">{a.sub}</p>}
                </div>
                {a.amount && (
                  <span className="shrink-0 font-mono text-xs font-semibold tabular-nums">{a.amount}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function SmartSavingsPanel({ d, run, editingSavings, setEditingSavings, compact = false }) {
  const { monthName } = getIstParts();
  const sv = d.savings ?? {
    totalIncome: Number(d.income ?? 0),
    totalExpenses: Number(d.total ?? 0),
    savingsTarget: 0,
    availableBudget: Number(d.income ?? 0),
    remainingBudget: Number(d.income ?? 0) - Number(d.total ?? 0),
    projectedSavings: Number(d.income ?? 0) - Number(d.total ?? 0),
    budgetUsedPct: 0,
    savingsProgressPct: 0,
    savingsProtected: true,
  };

  return (
    <div className="panel space-y-5">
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
          <button type="button" onClick={() => setEditingSavings(true)} className="btn-secondary !min-h-[34px] !px-3 !py-1 text-xs">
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
            <button type="submit" className="btn-primary !min-h-[34px] !px-3 !py-1 text-xs">Save</button>
            <button type="button" onClick={() => setEditingSavings(false)} className="btn-ghost !px-2.5 !py-1 text-xs">Cancel</button>
          </form>
        )}
      </div>

      <div className={`grid grid-cols-2 gap-3 ${compact ? 'sm:grid-cols-3 lg:grid-cols-2' : 'sm:grid-cols-3 lg:grid-cols-5'}`}>
        <div className="min-w-0 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
          <p className="text-[11px] font-semibold uppercase leading-tight tracking-[0.04em] text-slate-500">Monthly income</p>
          <p className="mt-1 font-mono text-base font-bold tabular-nums text-[#0E5E5B]">{inr(sv.totalIncome)}</p>
        </div>
        <div className="min-w-0 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
          <p className="text-[11px] font-semibold uppercase leading-tight tracking-[0.04em] text-slate-500">Total expenses</p>
          <p className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900">{inr(sv.totalExpenses)}</p>
        </div>
        <div className="min-w-0 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
          <p className="text-[11px] font-semibold uppercase leading-tight tracking-[0.04em] text-slate-500">Protected goal</p>
          <p className="mt-1 font-mono text-base font-bold tabular-nums text-[#b45309]">{inr(sv.savingsTarget)}</p>
        </div>
        <div className="min-w-0 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
          <p className="text-[11px] font-semibold uppercase leading-tight tracking-[0.04em] text-slate-500">Projected savings</p>
          <p className={`mt-1 font-mono text-base font-bold tabular-nums ${sv.savingsProtected ? 'text-[#0E5E5B]' : 'text-rose-600'}`}>
            {sv.projectedSavings < 0 ? '−' : ''}{inr(Math.abs(sv.projectedSavings))}
          </p>
        </div>
        <div className={`min-w-0 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 ${compact ? 'col-span-2 sm:col-span-1 lg:col-span-2' : 'col-span-2 sm:col-span-1'}`}>
          <p className="text-[11px] font-semibold uppercase leading-tight tracking-[0.04em] text-slate-500">Remaining budget</p>
          <p className={`mt-1 font-mono text-base font-bold tabular-nums ${sv.remainingBudget >= 0 ? 'text-slate-900' : 'text-rose-600'}`}>
            {sv.remainingBudget < 0 ? '−' : ''}{inr(Math.abs(sv.remainingBudget))}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600">Savings progress</span>
            <span className={`font-semibold tabular-nums ${sv.savingsProtected ? 'text-[#0E5E5B]' : 'text-rose-600'}`}>
              {sv.savingsProgressPct}% of {inr(sv.savingsTarget)}
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out ${sv.savingsProtected ? 'bg-[#0E5E5B]' : 'bg-rose-600'}`}
              style={{ width: `${Math.min(Math.max(sv.savingsProgressPct, 0), 100)}%` }}
            />
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600">Threshold ({inr(Math.max(0, sv.availableBudget))} available)</span>
            <span className={`font-semibold tabular-nums ${
              sv.budgetUsedPct >= 100 ? 'text-rose-600' : sv.budgetUsedPct >= 85 ? 'text-amber-600' : sv.budgetUsedPct >= 70 ? 'text-[#E39B2F]' : 'text-[#0E5E5B]'
            }`}>
              {sv.budgetUsedPct}% used
            </span>
          </div>
          <div className="relative mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out ${
                sv.budgetUsedPct >= 100 ? 'bg-rose-600' : sv.budgetUsedPct >= 85 ? 'bg-amber-600' : sv.budgetUsedPct >= 70 ? 'bg-[#E39B2F]' : 'bg-[#0E5E5B]'
              }`}
              style={{ width: `${Math.min(Math.max(sv.budgetUsedPct, 0), 100)}%` }}
            />
            <span className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-slate-400/60" style={{ left: '70%' }} title="70% Info" />
            <span className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-amber-500/80" style={{ left: '85%' }} title="85% Warning" />
          </div>
        </div>
      </div>
    </div>
  );
}

function TodayView({ onQuickAdd, refreshKey }) {
  const { data: d, error, run } = useData(`/dashboard?r=${refreshKey}`);
  const expData = useData(`/expenses?page=1&r=${refreshKey}`);
  const incData = useData(`/incomes?page=1&r=${refreshKey}`);
  const taskData = useData(`/tasks?page=1&r=${refreshKey}`);
  const cats = useData('/categories').data ?? [];
  const [filter, setFilter] = useState('all');
  const [justDoneId, setJustDoneId] = useState(null);
  const [editingSavings, setEditingSavings] = useState(false);

  if (!d) return <Status error={error} />;

  const { daysLeft, monthName } = getIstParts();
  const todayIso = localTodayIso();
  const sv = d.savings ?? {
    totalIncome: Number(d.income ?? 0),
    totalExpenses: Number(d.total ?? 0),
    savingsTarget: 0,
    availableBudget: Number(d.income ?? 0),
    remainingBudget: Number(d.income ?? 0) - Number(d.total ?? 0),
    projectedSavings: Number(d.income ?? 0) - Number(d.total ?? 0),
    budgetUsedPct: 0,
    savingsProgressPct: 0,
    savingsProtected: true,
  };
  const activeAlerts = (d.alerts ?? []).filter((a) => !a.acknowledged || a.severity === 'risk');
  const habitsDone = d.habitsToday?.done ?? 0;
  const habitsTotal = d.habitsToday?.total ?? 0;
  const openTasks = (taskData.data ?? []).filter((t) => !t.done);
  const nextTask = openTasks[0];

  const timelineItems = [
    ...(expData.data ?? []).slice(0, 15).map((e) => ({
      id: `e-${e.id}`,
      kind: 'money',
      subkind: 'expense',
      date: e.date.slice(0, 10),
      title: e.note || cats.find((c) => c.id === e.categoryId)?.name || 'Expense',
      meta: cats.find((c) => c.id === e.categoryId)?.name || 'Expense',
      amount: -Number(e.amount),
    })),
    ...(incData.data ?? []).slice(0, 15).map((i) => ({
      id: `i-${i.id}`,
      kind: 'money',
      subkind: 'income',
      date: i.date.slice(0, 10),
      title: i.note || i.category || 'Income',
      meta: `${i.category || 'Salary'} · Income`,
      amount: Number(i.amount),
    })),
    ...(taskData.data ?? []).slice(0, 15).map((t) => ({
      id: `t-${t.id}`,
      raw: t,
      kind: 'day',
      subkind: 'task',
      date: t.due ? t.due.slice(0, 10) : todayIso,
      title: t.title,
      meta: `Task · ${t.priority}`,
      done: t.done,
    })),
    ...(d.habitsToday?.items ?? []).map((h) => ({
      id: `h-${h.id}`,
      rawId: h.id,
      kind: 'day',
      subkind: 'habit',
      date: todayIso,
      title: h.title,
      meta: 'Daily habit',
      done: h.done,
    })),
  ]
    .filter((item) => filter === 'all' || item.kind === filter)
    .sort((a, b) => b.date.localeCompare(a.date));

  const grouped = timelineItems.reduce((acc, item) => {
    const label = item.date === todayIso ? 'Today' : item.date;
    (acc[label] ??= []).push(item);
    return acc;
  }, {});

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-7">
        {/* Glance Strip */}
        <section className="flex gap-3 rounded-2xl bg-[#0E5E5B] p-4 text-white shadow-sm" aria-label="Today at a glance">
          <div className="flex flex-1 flex-col gap-0.5">
            <small className="text-[11px] font-medium uppercase tracking-[0.06em] opacity-75">Safe to spend</small>
            <b className="font-mono text-xl font-semibold tracking-tight tabular-nums">
              {sv.remainingBudget < 0 ? '−' : ''}{inr(Math.abs(sv.remainingBudget))}
            </b>
            <span className="text-xs opacity-85">
              {sv.savingsTarget > 0 ? `${inr(sv.savingsTarget)} saved · ${daysLeft}d left` : `${daysLeft}d left in ${monthName}`}
            </span>
          </div>
          <div className="flex flex-1 flex-col gap-0.5 border-l border-white/20 pl-3.5">
            <small className="text-[11px] font-medium uppercase tracking-[0.06em] opacity-75">Next up</small>
            <b className="truncate text-lg font-semibold tracking-tight">
              {nextTask ? nextTask.title : habitsTotal > 0 ? `${habitsDone}/${habitsTotal} habits` : 'All clear'}
            </b>
            <span className="text-xs opacity-85">
              {habitsTotal > 0 ? `${habitsDone} of ${habitsTotal} habits today` : `${openTasks.length} open tasks`}
            </span>
          </div>
        </section>

        {/* Smart Expense Alerts */}
        {activeAlerts.length > 0 && (
          <div className="space-y-2">
            {activeAlerts.map((a) => (
              <div key={a.id ?? a.type} role="alert" className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-xs ${alertStyles[a.severity] ?? alertStyles.info}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-current/25 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                    {alertBadges[a.severity] ?? 'Alert'}
                  </span>
                  <span className="font-medium">{a.message}</span>
                </div>
                {a.id && !a.acknowledged && (
                  <button
                    type="button"
                    onClick={() => run(`/alerts/${a.id}/acknowledge`, 'POST')}
                    className="rounded-lg border border-current/25 px-2 py-0.5 text-[11px] font-semibold hover:bg-black/5"
                  >
                    Dismiss
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Quick Action Chips */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5" role="toolbar" aria-label="Quick actions">
          {[
            ['expenses', 'Expense', Icons.Plus],
            ['incomes', 'Income', Icons.Income],
            ['tasks', 'Task', Icons.Plan],
            ['habits', 'Habit', Icons.Check],
            ['goals', 'Goal', Icons.Money],
          ].map(([m, label, Icon]) => (
            <button
              key={m}
              type="button"
              onClick={() => onQuickAdd(m)}
              className="flex shrink-0 touch-manipulation items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[13px] font-medium text-slate-800 transition-colors hover:border-[#0E5E5B] hover:bg-[#0E5E5B]/5"
            >
              <span className="text-[#0E5E5B]"><Icon /></span>
              {label}
            </button>
          ))}
        </div>

        {/* 3-way Segmented Filter */}
        <div className="flex rounded-xl bg-slate-200/70 p-1" role="tablist" aria-label="Filter timeline">
          {[
            ['all', 'All'],
            ['money', 'Money'],
            ['day', 'Schedule'],
          ].map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={filter === k}
              onClick={() => setFilter(k)}
              className={`flex-1 touch-manipulation rounded-lg py-1.5 text-[13px] transition-all ${
                filter === k ? 'bg-white font-semibold text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Unified Timeline */}
        <div className="panel !p-4">
          {Object.keys(grouped).length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">Nothing here yet. Tap + to add your first entry.</p>
          ) : (
            Object.entries(grouped).map(([dayLabel, items]) => (
              <div key={dayLabel} className="mb-3 last:mb-0">
                <div className="py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                  {dayLabel}
                </div>
                <div className="divide-y divide-slate-100">
                  {items.map((item) => {
                    const isHabit = item.subkind === 'habit';
                    const isTask = item.subkind === 'task';
                    return (
                      <div
                        key={item.id}
                        onClick={
                          isHabit
                            ? async () => {
                                if (!item.done) {
                                  setJustDoneId(item.rawId);
                                  setTimeout(() => setJustDoneId((id) => (id === item.rawId ? null : id)), 700);
                                }
                                await run(`/habits/${item.rawId}/log`, item.done ? 'DELETE' : 'POST');
                              }
                            : isTask
                              ? () => taskData.run(`/tasks/${item.raw.id}`, 'PUT', {
                                  title: item.raw.title,
                                  priority: item.raw.priority,
                                  due: item.raw.due ? item.raw.due.slice(0, 10) : null,
                                  done: !item.done,
                                })
                              : undefined
                        }
                        className={`flex min-h-[52px] items-center gap-3 py-2.5 transition-all ${
                          isHabit || isTask ? 'cursor-pointer touch-manipulation active:scale-[0.99]' : ''
                        } ${justDoneId === item.rawId ? 'habit-burst rounded-xl px-2 -mx-2 bg-[#0E5E5B]/8' : ''}`}
                      >
                        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                          item.kind === 'day'
                            ? item.done
                              ? 'bg-[#0E5E5B] text-white'
                              : 'bg-[#0E5E5B]/10 text-[#0E5E5B]'
                            : 'bg-slate-100 text-slate-700'
                        }`}>
                          {item.subkind === 'income' ? <Icons.Income /> : item.subkind === 'expense' ? <Icons.Expense /> : item.done ? (
                            <svg className="habit-check h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                            </svg>
                          ) : <Icons.Check />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className={`truncate text-sm font-medium text-slate-900 ${item.done ? 'done-title opacity-65' : ''}`}>
                            {item.title}
                          </p>
                          <span className="text-xs text-slate-500">{item.meta}</span>
                        </div>
                        {item.amount != null ? (
                          <span className={`font-mono text-sm font-semibold tabular-nums ${item.amount > 0 ? 'text-[#0E5E5B]' : 'text-slate-900'}`}>
                            {item.amount > 0 ? '+' : '−'}{inr(Math.abs(item.amount))}
                          </span>
                        ) : (
                          <span className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                            item.done ? 'bg-[#0E5E5B]/15 text-[#0E5E5B]' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {item.done ? '✓ Done' : 'Mark done'}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Desktop Detail Pane */}
      <div className="space-y-5 lg:col-span-5">
        <SmartSavingsPanel d={d} run={run} editingSavings={editingSavings} setEditingSavings={setEditingSavings} compact />
        <div className="panel space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Habits today</p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-slate-900">{habitsDone} / {habitsTotal} done</p>
            </div>
            <NavLink to="/plan" className="text-xs font-medium text-[#0E5E5B] hover:underline">Manage ›</NavLink>
          </div>
          {habitsTotal > 0 && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-[#0E5E5B] transition-all duration-500 ease-out" style={{ width: `${Math.round((habitsDone / habitsTotal) * 100)}%` }} />
            </div>
          )}
          {(d.habitsToday?.items?.length ?? 0) > 0 ? (
            <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
              {d.habitsToday.items.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={async () => {
                    if (!h.done) {
                      setJustDoneId(h.id);
                      setTimeout(() => setJustDoneId((id) => (id === h.id ? null : id)), 700);
                    }
                    await run(`/habits/${h.id}/log`, h.done ? 'DELETE' : 'POST');
                  }}
                  className={`flex min-h-[44px] w-full touch-manipulation items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-left text-sm transition-all duration-300 active:scale-[0.98] ${
                    h.done ? 'border-[#0E5E5B]/30 bg-[#0E5E5B]/8 text-[#0E5E5B]' : 'border-slate-200/80 text-slate-800 hover:border-[#0E5E5B]/40'
                  } ${justDoneId === h.id ? 'habit-burst' : ''}`}
                >
                  <span className={`truncate font-medium ${h.done ? 'done-title opacity-85' : ''}`}>{h.title}</span>
                  <span className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    h.done ? 'bg-[#0E5E5B]/15 text-[#0E5E5B]' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {h.done ? (
                      <>
                        <svg className="habit-check h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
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
            <NavLink to="/habits" className="block text-xs text-slate-500 hover:text-[#0E5E5B]">No habits yet — add one ›</NavLink>
          )}
        </div>
      </div>
    </div>
  );
}

function pickFemaleVoice() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const preferred = /heera|veena|google uk english female|aria|jenny|sonia|samantha|zira|karen|moira|natasha|female/i;
  return (
    voices.find((v) => /en[-_](IN|GB|US)/i.test(v.lang) && preferred.test(v.name)) ||
    voices.find((v) => preferred.test(v.name)) ||
    voices.find((v) => /en[-_](IN|GB|US)/i.test(v.lang)) ||
    voices[0]
  );
}

function AiHelpChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [msgs, setMsgs] = useState([
    { role: 'bot', text: 'Hi! Ask me anything about your monthly budget, savings goal, or how to use LifeSync.' },
  ]);
  const endRef = useRef(null);
  const recRef = useRef(null);
  const hasSpeechRec = typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs, open]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
    return () => {
      recRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  function speak(text) {
    if (!voiceOn || typeof window === 'undefined' || !('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[*#_`]/g, ''));
    const v = pickFemaleVoice();
    if (v) u.voice = v;
    u.lang = v?.lang || 'en-IN';
    u.pitch = 1.08;
    u.rate = 0.98;
    window.speechSynthesis.speak(u);
  }

  function toggleMic() {
    if (!hasSpeechRec) return;
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript?.trim();
      setListening(false);
      if (transcript) ask(transcript);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  }

  async function ask(text) {
    const q = (text ?? input).trim();
    if (!q || busy) return;
    setInput('');
    setMsgs((m) => [...m, { role: 'user', text: q }]);
    setBusy(true);
    try {
      const res = await api('/ai/insights', 'POST', { question: q });
      const reply = res.summary || res.message || 'No response available.';
      setMsgs((m) => [...m, { role: 'bot', text: reply }]);
      speak(reply);
    } catch (e) {
      const errText = e.message || 'Could not reach AI assistant.';
      setMsgs((m) => [...m, { role: 'bot', text: errText }]);
      speak(errText);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {open && (
        <div
          className="fixed right-4 bottom-36 z-40 flex h-[420px] max-h-[70vh] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl md:right-6 md:bottom-22"
          role="dialog"
          aria-label="LifeSync AI Help"
        >
          <div className="flex items-center justify-between bg-[#0E5E5B] px-4 py-3 text-white">
            <div>
              <p className="text-sm font-semibold">LifeSync AI Help</p>
              <p className="text-[11px] opacity-80">Voice & simple answers</p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const next = !voiceOn;
                  setVoiceOn(next);
                  if (!next && 'speechSynthesis' in window) window.speechSynthesis.cancel();
                }}
                className="rounded-lg px-2 py-1 text-xs hover:bg-white/15"
                title={voiceOn ? 'Mute voice replies' : 'Enable voice replies'}
                aria-label={voiceOn ? 'Mute voice' : 'Enable voice'}
              >
                {voiceOn ? '🔊' : '🔇'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                }}
                className="rounded-lg px-2 py-1 text-xs hover:bg-white/15"
                aria-label="Close chat"
              >
                ✕
              </button>
            </div>
          </div>
          <div className="flex-1 space-y-2.5 overflow-y-auto p-3 text-xs">
            {msgs.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3 py-2 leading-relaxed ${
                  m.role === 'user' ? 'bg-[#0E5E5B] text-white' : 'bg-slate-100 text-slate-800'
                }`}>
                  {m.text}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex justify-start">
                <div className="rounded-2xl bg-slate-100 px-3 py-2 text-slate-500">Thinking…</div>
              </div>
            )}
            <div ref={endRef} />
          </div>
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-slate-100 px-3 py-2">
            {['How is my budget?', 'How to export PDF?', 'Savings tips'].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => ask(chip)}
                className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-[#0E5E5B]/40 hover:text-[#0E5E5B]"
              >
                {chip}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => { e.preventDefault(); ask(); }}
            className="flex items-center gap-1.5 border-t border-slate-200 p-2.5"
          >
            {hasSpeechRec && (
              <button
                type="button"
                onClick={toggleMic}
                aria-label={listening ? 'Stop listening' : 'Speak your question'}
                title={listening ? 'Listening… tap to stop' : 'Speak your question'}
                className={`flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-xl border transition-colors ${
                  listening
                    ? 'animate-pulse border-rose-300 bg-rose-50 text-rose-600'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-[#0E5E5B]/40 hover:text-[#0E5E5B]'
                }`}
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" x2="12" y1="19" y2="22" />
                </svg>
              </button>
            )}
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={listening ? 'Listening…' : 'Ask or tap mic…'}
              className="!py-2 !text-base sm:!text-xs"
            />
            <button type="submit" disabled={busy || !input.trim()} className="btn-primary !min-h-[38px] shrink-0 !px-3 !py-1.5 text-xs">
              Send
            </button>
          </form>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open AI Help"
        className="fixed right-4 bottom-20 z-40 flex h-12 touch-manipulation items-center gap-2 rounded-full bg-[#0E5E5B] px-4 text-xs font-semibold text-white shadow-lg transition-transform hover:scale-105 active:scale-95 md:right-6 md:bottom-6"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        <span>{open ? 'Close' : 'AI Help'}</span>
      </button>
    </>
  );
}

function MoneyView({ refreshKey }) {
  const [tab, setTab] = useState('overview');
  const { data: d, error, run } = useData(`/dashboard?r=${refreshKey}`);
  const [editingSavings, setEditingSavings] = useState(false);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Money</h1>
        <div className="flex rounded-xl bg-slate-200/70 p-1">
          {[['overview', 'Overview'], ['expenses', 'Expenses'], ['incomes', 'Income']].map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all ${
                tab === k ? 'bg-white font-semibold text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'overview' && (
        !d ? <Status error={error} /> : (
          <div className="space-y-5">
            <SmartSavingsPanel d={d} run={run} editingSavings={editingSavings} setEditingSavings={setEditingSavings} />
            <div className="panel">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-slate-900">Spending by category</h2>
                <p className="text-xs text-slate-500">Current month distribution</p>
              </div>
              {d.byCategory.length ? (
                <InView height={250}><ResponsiveContainer height={250}>
                  <BarChart data={d.byCategory} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e9ee" />
                    <XAxis dataKey="name" tick={{ fill: '#5e6875', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={(v) => `₹${Math.round(v / 100)}`} tick={{ fill: '#5e6875', fontSize: 12 }} axisLine={false} tickLine={false} width={64} />
                    <Tooltip formatter={(v) => [inr(v), 'Spent']} contentStyle={{ borderRadius: '12px', border: '1px solid #dde2e8', fontSize: '13px' }} />
                    <Bar isAnimationActive={!reduced} animationDuration={1000} dataKey="amount" fill="#0E5E5B" radius={[6, 6, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer></InView>
              ) : (
                <p className="py-10 text-center text-sm text-slate-500">No expenses logged this month yet.</p>
              )}
            </div>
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
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {d.monthlyHistory.map((h) => {
                        const saved = Number(h.projectedSavings);
                        const goalMet = Number(h.savingsTarget) > 0 && saved >= Number(h.savingsTarget);
                        return (
                          <tr key={h.id}>
                            <td className="py-2.5 pr-4 font-medium text-slate-900">{h.month}</td>
                            <td className="py-2.5 pr-4 text-[#0E5E5B]">{inr(h.totalIncome)}</td>
                            <td className="py-2.5 pr-4 text-slate-700">{inr(h.totalExpenses)}</td>
                            <td className="py-2.5 pr-4 text-[#b45309]">{inr(h.savingsTarget)}</td>
                            <td className={`py-2.5 font-semibold ${saved >= 0 ? (goalMet ? 'text-[#0E5E5B]' : 'text-slate-900') : 'text-rose-600'}`}>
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
          </div>
        )
      )}
      {tab === 'expenses' && <List key={`exp-${refreshKey}`} name="expenses" />}
      {tab === 'incomes' && <List key={`inc-${refreshKey}`} name="incomes" />}
    </div>
  );
}

function PlanView({ refreshKey }) {
  const [tab, setTab] = useState('tasks');
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Plan</h1>
        <div className="flex rounded-xl bg-slate-200/70 p-1">
          {[['tasks', 'Tasks'], ['goals', 'Goals'], ['habits', 'Habits'], ['calendar', 'Calendar']].map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                tab === k ? 'bg-white font-semibold text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {tab === 'calendar' ? <CalendarSection /> : <List key={`${tab}-${refreshKey}`} name={tab} />}
    </div>
  );
}

function MeView() {
  const { data: me } = useData('/me');
  const [confirmLogout, setConfirmLogout] = useState(false);
  return (
    <div className="space-y-6">
      <div className="panel flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0E5E5B] text-base font-semibold text-white">
            {initialsOf(me?.name)}
          </div>
          <div>
            <p className="text-base font-semibold text-slate-900">{me?.name || 'LifeSync User'}</p>
            {me?.email && <p className="text-xs text-slate-500">{me.email}</p>}
          </div>
        </div>
        <button type="button" onClick={() => setConfirmLogout(true)} className="btn-secondary text-xs text-rose-600">
          Log out
        </button>
      </div>
      <Settings />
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
  const [theme, setTheme] = useState(getTheme);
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
  async function downloadPdf() {
    try {
      setError('');
      const d = await api('/export');
      const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const catMap = Object.fromEntries((d.categories ?? []).map((c) => [c.id, c.name]));
      const totalInc = (d.incomes ?? []).reduce((n, i) => n + Number(i.amount), 0);
      const totalExp = (d.expenses ?? []).reduce((n, e) => n + Number(e.amount), 0);
      const table = (title, cols, rows) =>
        rows.length === 0
          ? ''
          : `<h2>${esc(title)}</h2><table><thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows
              .map((r) => `<tr>${r.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`)
              .join('')}</tbody></table>`;

      const html = `<!doctype html><html><head><meta charset="utf-8"><title>LifeSync Report</title>
        <style>
          body{font-family:system-ui,-apple-system,sans-serif;color:#18202a;margin:28px;font-size:12px;line-height:1.45}
          h1{font-size:20px;margin:0 0 4px} .meta{color:#5e6875;margin-bottom:18px}
          .cards{display:flex;gap:12px;margin-bottom:20px}
          .card{flex:1;border:1px solid #dde2e8;border-radius:10px;padding:10px 12px}
          .card small{display:block;font-size:10px;text-transform:uppercase;color:#5e6875}
          .card b{font-size:15px}
          h2{font-size:13px;margin:18px 0 6px;color:#0e5e5b;border-bottom:1px solid #dde2e8;padding-bottom:4px}
          table{width:100%;border-collapse:collapse;margin-bottom:12px}
          th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #eef1f4}
          th{font-size:10px;text-transform:uppercase;color:#5e6875}
          @media print { body{margin:14px} }
        </style></head><body>
        <h1>LifeSync — Financial & Activity Report</h1>
        <div class="meta">${esc(d.name || '')} (${esc(d.email || '')}) · Exported ${esc(localTodayIso())} · INR · Asia/Kolkata</div>
        <div class="cards">
          <div class="card"><small>Total Income</small><b>${esc(inr(totalInc))}</b></div>
          <div class="card"><small>Total Expenses</small><b>${esc(inr(totalExp))}</b></div>
          <div class="card"><small>Net Balance</small><b>${esc((totalInc - totalExp < 0 ? '-' : '') + inr(Math.abs(totalInc - totalExp)))}</b></div>
        </div>
        ${table('Monthly Financial Summaries', ['Month', 'Income', 'Expenses', 'Savings Goal', 'Projected Savings'], (d.monthlySummaries ?? []).map((m) => [m.month, inr(m.totalIncome), inr(m.totalExpenses), inr(m.savingsTarget), inr(m.projectedSavings)]))}
        ${table('Expenses', ['Date', 'Category', 'Note', 'Amount'], (d.expenses ?? []).map((e) => [e.date?.slice(0, 10) ?? '', catMap[e.categoryId] ?? 'Other', e.note || '-', inr(e.amount)]))}
        ${table('Income', ['Date', 'Category', 'Note', 'Amount'], (d.incomes ?? []).map((i) => [i.date?.slice(0, 10) ?? '', i.category || 'Salary', i.note || '-', inr(i.amount)]))}
        ${table('Tasks', ['Title', 'Priority', 'Due Date', 'Status'], (d.tasks ?? []).map((t) => [t.title, t.priority, t.due?.slice(0, 10) ?? '-', t.done ? 'Done' : 'Open']))}
        ${table('Goals', ['Title', 'Progress', 'Deadline'], (d.goals ?? []).map((g) => [g.title, `${g.progress}%`, g.deadline?.slice(0, 10) ?? '-']))}
        ${table('Habits', ['Title', 'Total Check-ins'], (d.habits ?? []).map((h) => [h.title, String((h.logs ?? []).length)]))}
        </body></html>`;

      const frame = document.createElement('iframe');
      frame.style.position = 'fixed';
      frame.style.right = '0';
      frame.style.bottom = '0';
      frame.style.width = '0';
      frame.style.height = '0';
      frame.style.border = '0';
      document.body.appendChild(frame);
      frame.contentDocument.open();
      frame.contentDocument.write(html);
      frame.contentDocument.close();
      frame.contentWindow.focus();
      frame.contentWindow.print();
      setTimeout(() => frame.remove(), 2000);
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
          <h2 className="text-sm font-semibold text-slate-900">Appearance</h2>
          <p className="text-xs text-slate-500">Choose your preferred LifeSync theme.</p>
        </div>
        <div className="flex rounded-xl bg-slate-100 p-1">
          {THEMES.map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTheme(id);
                applyTheme(id);
              }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all ${
                theme === id ? 'bg-white font-semibold text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="panel flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Export data</h2>
          <p className="text-xs text-slate-500">Currency: INR · Timezone: Asia/Kolkata</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn-primary" onClick={downloadPdf}>Download PDF</button>
          <button type="button" className="btn-secondary" onClick={download}>Download JSON</button>
        </div>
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

function AnimatedRoutes({ onQuickAdd, refreshKey }) {
  const { pathname } = useLocation();
  return (
    <div key={pathname} className="animate-view">
      <Routes>
        <Route path="/" element={<TodayView onQuickAdd={onQuickAdd} refreshKey={refreshKey} />} />
        <Route path="/money" element={<MoneyView refreshKey={refreshKey} />} />
        <Route path="/plan" element={<PlanView refreshKey={refreshKey} />} />
        <Route path="/me" element={<MeView />} />
        {Object.keys(pages).map((n) => <Route key={n} path={`/${n}`} element={<List key={`${n}-${refreshKey}`} name={n} />} />)}
        <Route path="/settings" element={<MeView />} />
      </Routes>
    </div>
  );
}

const COMPACT_TABS = [
  ['/', 'Today', Icons.Today],
  ['/money', 'Money', Icons.Money],
  ['/plan', 'Plan', Icons.Plan],
  ['/me', 'Me', Icons.Me],
];

function DesktopRail({ onOpenAdd }) {
  return (
    <aside className="hidden md:flex md:w-[72px] md:shrink-0 md:flex-col md:items-center md:gap-2 md:border-r md:border-slate-200/80 md:bg-white md:py-4">
      <NavLink to="/" className="mb-3" aria-label="LifeSync Home">
        <BrandMark />
      </NavLink>
      {COMPACT_TABS.slice(0, 2).map(([to, label, Icon]) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            `flex w-14 flex-col items-center gap-1 rounded-xl py-2 text-[11px] transition-colors ${
              isActive ? 'bg-[#0E5E5B]/10 font-semibold text-[#0E5E5B]' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
            }`
          }
        >
          <Icon />
          <span>{label}</span>
        </NavLink>
      ))}
      <button
        type="button"
        onClick={() => onOpenAdd(null)}
        aria-label="Add anything"
        className="my-2 flex h-12 w-12 touch-manipulation items-center justify-center rounded-2xl bg-[#E39B2F] text-[#18202A] shadow-md transition-transform hover:scale-105 active:scale-95"
      >
        <Icons.Plus />
      </button>
      {COMPACT_TABS.slice(2).map(([to, label, Icon]) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `flex w-14 flex-col items-center gap-1 rounded-xl py-2 text-[11px] transition-colors ${
              isActive ? 'bg-[#0E5E5B]/10 font-semibold text-[#0E5E5B]' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
            }`
          }
        >
          <Icon />
          <span>{label}</span>
        </NavLink>
      ))}
    </aside>
  );
}

function MobileTabBar({ onOpenAdd }) {
  return (
    <nav className="fixed right-0 bottom-0 left-0 z-30 flex items-center justify-around border-t border-slate-200/80 bg-white px-2 pt-2 pb-3 md:hidden" aria-label="Main">
      {COMPACT_TABS.slice(0, 2).map(([to, label, Icon]) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            `flex w-14 touch-manipulation flex-col items-center gap-0.5 text-[11px] transition-colors ${
              isActive ? 'font-semibold text-[#0E5E5B]' : 'text-slate-500'
            }`
          }
        >
          <Icon />
          <span>{label}</span>
        </NavLink>
      ))}
      <button
        type="button"
        onClick={() => onOpenAdd(null)}
        aria-label="Add anything"
        className="-mt-6 flex h-[52px] w-[52px] touch-manipulation items-center justify-center rounded-2xl bg-[#E39B2F] text-[#18202A] shadow-lg shadow-[#E39B2F]/40 transition-transform active:scale-95"
      >
        <Icons.Plus />
      </button>
      {COMPACT_TABS.slice(2).map(([to, label, Icon]) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `flex w-14 touch-manipulation flex-col items-center gap-0.5 text-[11px] transition-colors ${
              isActive ? 'font-semibold text-[#0E5E5B]' : 'text-slate-500'
            }`
          }
        >
          <Icon />
          <span>{label}</span>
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

function TopBar({ onOpenPalette }) {
  const { data: me } = useData('/me');
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-slate-50/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center gap-2.5 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={onOpenPalette}
          aria-label="Search or run a command"
          className="flex flex-1 touch-manipulation items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-left text-sm text-slate-500 shadow-xs ring-1 ring-slate-200/80 transition-colors hover:ring-[#0E5E5B]/40"
        >
          <Icons.Search />
          <span className="truncate">Search by name or date…</span>
        </button>
        <NavLink
          to="/me"
          aria-label="Profile"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0E5E5B] text-xs font-semibold text-white shadow-xs transition-transform hover:scale-105"
        >
          {initialsOf(me?.name)}
        </NavLink>
      </div>
    </header>
  );
}

function Shell({ onQuickAdd, refreshKey }) {
  const { pathname } = useLocation();
  const main = useReveal(pathname);
  return (
    <main ref={main} className="mx-auto w-full max-w-5xl px-4 pt-4 pb-28 sm:px-6 md:py-6">
      <AnimatedRoutes onQuickAdd={onQuickAdd} refreshKey={refreshKey} />
    </main>
  );
}

function AppShell() {
  const [sheetState, setSheetState] = useState({ open: false, mode: null });
  const [palOpen, setPalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setSheetState({ open: false, mode: null });
        setPalOpen(false);
      }
      const tag = document.activeElement?.tagName;
      if (!/INPUT|TEXTAREA|SELECT/.test(tag) && (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'))) {
        e.preventDefault();
        setPalOpen(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const openAdd = (mode = null) => setSheetState({ open: true, mode });

  return (
    <div className="flex min-h-screen bg-slate-50">
      <DesktopRail onOpenAdd={openAdd} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onOpenPalette={() => setPalOpen(true)} />
        <Shell onQuickAdd={openAdd} refreshKey={refreshKey} />
      </div>
      <MobileTabBar onOpenAdd={openAdd} />
      {sheetState.open && (
        <AddAnythingSheet
          initialMode={sheetState.mode}
          onClose={() => setSheetState({ open: false, mode: null })}
          onSaved={() => setRefreshKey((k) => k + 1)}
        />
      )}
      {palOpen && (
        <CommandPalette
          onClose={() => setPalOpen(false)}
        />
      )}
      <AiHelpChatbot />
    </div>
  );
}

function App() {
  useLenis();
  if (!sessionStorage.token) return <Auth />;
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err) {
    console.error('LifeSync UI recovered from error:', err);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#EEF1F4] p-4">
          <div className="panel max-w-sm space-y-4 text-center">
            <h1 className="text-lg font-semibold text-slate-900">Something went wrong</h1>
            <p className="text-sm text-slate-500">We kept your data safe. Return home or reload the page.</p>
            <div className="flex justify-center gap-2">
              <button type="button" onClick={() => { this.setState({ hasError: false }); location.assign('/'); }} className="btn-primary">
                Go Home
              </button>
              <button type="button" onClick={() => location.reload()} className="btn-secondary">
                Reload
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(<ErrorBoundary><Preloader /><App /></ErrorBoundary>);
