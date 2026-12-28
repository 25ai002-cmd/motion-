export const INCOME_CATEGORIES = ['Salary', 'Pocket Money', 'Freelance', 'Business', 'Other'];

export const today = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);

export function monthRange(month) {
  const [y, m] = month.split('-').map(Number);
  return { gte: new Date(Date.UTC(y, m - 1, 1)), lt: new Date(Date.UTC(y, m, 1)) };
}

export function streak(dates, now) {
  const set = new Set(dates);
  const d = new Date(now);
  const key = () => d.toISOString().slice(0, 10);
  if (!set.has(key())) d.setUTCDate(d.getUTCDate() - 1);
  let n = 0;
  for (; set.has(key()); d.setUTCDate(d.getUTCDate() - 1)) n++;
  return n;
}

export function formatInr(paise) {
  const n = Number(paise) / 100;
  const hasFraction = Math.round(Math.abs(Number(paise))) % 100 !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(n);
}

export function computeFinancialMetrics({ totalIncome, totalExpenses, savingsTarget }) {
  const income = Number(totalIncome ?? 0);
  const expenses = Number(totalExpenses ?? 0);
  const target = Number(savingsTarget ?? 0);

  const availableBudget = income - target;
  const remainingBudget = availableBudget - expenses;
  const projectedSavings = income - expenses;

  let budgetUsedPct = 0;
  if (availableBudget > 0) {
    budgetUsedPct = Math.round((expenses / availableBudget) * 100);
  } else if (expenses > 0) {
    budgetUsedPct = 100;
  }

  let savingsProgressPct = 0;
  if (target <= 0) {
    savingsProgressPct = projectedSavings > 0 ? 100 : 0;
  } else if (projectedSavings > 0) {
    savingsProgressPct = Math.min(100, Math.round((projectedSavings / target) * 100));
  }

  const savingsProtected = target > 0 ? projectedSavings >= target : projectedSavings >= 0;
  const savingsShortfall = target > projectedSavings ? target - projectedSavings : 0;

  return {
    totalIncome: income,
    totalExpenses: expenses,
    savingsTarget: target,
    availableBudget,
    remainingBudget,
    projectedSavings,
    budgetUsedPct,
    savingsProgressPct,
    savingsProtected,
    savingsShortfall,
  };
}

export function evaluateSmartAlerts({ totalIncome, totalExpenses, savingsTarget }) {
  const m = computeFinancialMetrics({ totalIncome, totalExpenses, savingsTarget });
  const alerts = [];

  if (m.availableBudget > 0 && m.totalExpenses > 0) {
    if (m.totalExpenses * 100 >= m.availableBudget * 70) {
      alerts.push({
        type: 'threshold_70',
        severity: 'info',
        message: `70% spending threshold reached: You have used ${m.budgetUsedPct}% (${formatInr(m.totalExpenses)}) of your ${formatInr(m.availableBudget)} available spending budget.`,
      });
    }
    if (m.totalExpenses * 100 >= m.availableBudget * 85) {
      alerts.push({
        type: 'threshold_85',
        severity: 'warning',
        message: `85% spending warning: You have used ${m.budgetUsedPct}% (${formatInr(m.totalExpenses)}) of your ${formatInr(m.availableBudget)} available spending budget.`,
      });
    }
    if (m.totalExpenses >= m.availableBudget) {
      alerts.push({
        type: 'threshold_100',
        severity: 'critical',
        message: `100% spending limit reached: You have spent ${formatInr(m.totalExpenses)} out of your ${formatInr(m.availableBudget)} available spending budget.`,
      });
    }
  }

  if (m.savingsTarget > 0 && m.projectedSavings < m.savingsTarget) {
    const msg =
      m.projectedSavings >= 0
        ? `You planned to save ${formatInr(m.savingsTarget)} this month. Your current spending may reduce your savings to ${formatInr(m.projectedSavings)}. Consider reducing unnecessary expenses.`
        : `You planned to save ${formatInr(m.savingsTarget)} this month. Your current spending has exceeded your income by ${formatInr(Math.abs(m.projectedSavings))}. Consider reducing unnecessary expenses.`;
    alerts.push({
      type: 'savings_risk',
      severity: 'risk',
      message: msg,
    });
  }

  return alerts;
}
