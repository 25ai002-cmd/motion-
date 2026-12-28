import test from 'node:test';
import assert from 'node:assert/strict';
import { today, monthRange, streak, computeFinancialMetrics, evaluateSmartAlerts } from '../src/lib.js';
test('date follows India time', () => assert.equal(today(new Date('2026-12-31T19:00:00Z')), '2027-01-01'));
test('December ends in January', () => assert.equal(monthRange('2026-12').lt.toISOString().slice(0, 10), '2027-01-01'));
test('streak survives until today is over', () => assert.equal(streak(['2026-12-25', '2026-12-26'], '2026-12-27'), 2));
test('missed day resets streak', () => assert.equal(streak(['2026-12-24'], '2026-12-27'), 0));

test('computes available budget, remaining budget, and projected savings', () => {
  const m = computeFinancialMetrics({ totalIncome: 1500000, totalExpenses: 910000, savingsTarget: 200000 });
  assert.equal(m.availableBudget, 1300000);
  assert.equal(m.remainingBudget, 390000);
  assert.equal(m.projectedSavings, 590000);
  assert.equal(m.budgetUsedPct, 70);
  assert.equal(m.savingsProtected, true);
});

test('triggers 70%, 85%, 100%, and savings_risk alerts at exact thresholds', () => {
  const at70 = evaluateSmartAlerts({ totalIncome: 1500000, totalExpenses: 910000, savingsTarget: 200000 });
  assert.deepEqual(at70.map((a) => a.type), ['threshold_70']);

  const at85 = evaluateSmartAlerts({ totalIncome: 1500000, totalExpenses: 1105000, savingsTarget: 200000 });
  assert.deepEqual(at85.map((a) => a.type), ['threshold_70', 'threshold_85']);

  const atRisk = evaluateSmartAlerts({ totalIncome: 1500000, totalExpenses: 1380000, savingsTarget: 200000 });
  assert.deepEqual(atRisk.map((a) => a.type), ['threshold_70', 'threshold_85', 'threshold_100', 'savings_risk']);
  assert.match(atRisk.find((a) => a.type === 'savings_risk').message, /₹2,000.*₹1,200/);
});
