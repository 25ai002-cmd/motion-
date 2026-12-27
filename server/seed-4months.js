import { PrismaClient } from '@prisma/client';

const emailArg = process.argv[2]?.trim().toLowerCase();
if (!emailArg) {
  console.error('Usage: node --env-file=.env seed-4months.js <your-email@gmail.com>');
  process.exit(1);
}

const db = new PrismaClient();
const defaultCategories = ['Food', 'Travel', 'Education', 'Bills', 'Shopping', 'Health', 'Fun', 'Other'];

function daysAgo(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return new Date(d.toISOString().slice(0, 10));
}

function monthStr(offset) {
  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() - offset, 1);
  return d.toISOString().slice(0, 7);
}

async function main() {
  let user = await db.user.findUnique({ where: { email: emailArg }, include: { categories: true } });
  if (!user) {
    user = await db.user.create({
      data: {
        email: emailArg,
        name: emailArg.split('@')[0],
        categories: { create: defaultCategories.map((name) => ({ name })) },
      },
      include: { categories: true },
    });
  }

  const cat = Object.fromEntries(user.categories.map((c) => [c.name, c.id]));
  const expenses = [];
  const incomes = [];

  for (let m = 0; m < 4; m++) {
    const baseDay = m * 30;
    incomes.push(
      { userId: user.id, amount: 7500000n, date: daysAgo(baseDay + 2), note: 'Monthly salary' },
      { userId: user.id, amount: 1200000n, date: daysAgo(baseDay + 14), note: 'Freelance project' }
    );
    const items = [
      ['Bills', 1450000n, 3, 'Rent & utilities'],
      ['Food', 320000n, 1, 'Groceries & dining'],
      ['Food', 145000n, 8, 'Weekly groceries'],
      ['Travel', 240000n, 5, 'Metro & cab rides'],
      ['Health', 180000n, 10, 'Gym & pharmacy'],
      ['Education', 299900n, 12, 'Books & online course'],
      ['Shopping', 420000n, 18, 'Essentials'],
      ['Fun', 160000n, 21, 'Weekend outing'],
      ['Other', 95000n, 24, 'Misc'],
    ];
    for (const [c, amount, offset, note] of items) {
      if (cat[c]) expenses.push({ userId: user.id, categoryId: cat[c], amount, date: daysAgo(baseDay + offset), note });
    }
    const month = monthStr(m);
    await db.budget.upsert({
      where: { userId_month: { userId: user.id, month } },
      create: { userId: user.id, month, amount: 4000000n },
      update: { amount: 4000000n },
    });
  }

  await db.expense.createMany({ data: expenses });
  await db.income.createMany({ data: incomes });

  await db.task.createMany({
    data: [
      { userId: user.id, title: 'Review Q1 tax deductions', due: daysAgo(-3), priority: 'high', done: false },
      { userId: user.id, title: 'Pay broadband bill', due: daysAgo(-1), priority: 'medium', done: false },
      { userId: user.id, title: 'Update emergency fund target', due: daysAgo(5), priority: 'low', done: true },
      { userId: user.id, title: 'Cancel unused subscriptions', due: daysAgo(12), priority: 'medium', done: true },
    ],
  });

  await db.goal.createMany({
    data: [
      { userId: user.id, title: 'Emergency Fund (₹3,00,000)', progress: 78, deadline: daysAgo(-60) },
      { userId: user.id, title: 'Home Office Upgrade', progress: 45, deadline: daysAgo(-30) },
      { userId: user.id, title: 'Annual Travel Savings', progress: 92, deadline: daysAgo(-15) },
    ],
  });

  const habit1 = await db.habit.create({ data: { userId: user.id, title: 'Log daily expenses' } });
  const habit2 = await db.habit.create({ data: { userId: user.id, title: '30-minute workout' } });
  const logs = [];
  for (let i = 0; i < 14; i++) logs.push({ habitId: habit1.id, date: daysAgo(i) });
  for (let i = 0; i < 7; i++) logs.push({ habitId: habit2.id, date: daysAgo(i) });
  await db.habitLog.createMany({ data: logs, skipDuplicates: true });

  console.log(`Seeded 4 months of data for ${emailArg}`);
}

main().finally(() => db.$disconnect());
