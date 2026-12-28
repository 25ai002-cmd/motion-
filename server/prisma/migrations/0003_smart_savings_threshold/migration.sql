-- Rename existing tables to match Smart Savings Threshold schema while preserving all data
ALTER TABLE "Income" RENAME TO "monthly_income";
ALTER TABLE "Expense" RENAME TO "expenses";

-- Add category and timestamps to monthly_income
ALTER TABLE "monthly_income"
  ADD COLUMN "category" TEXT NOT NULL DEFAULT 'Salary',
  ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Add timestamps to expenses
ALTER TABLE "expenses"
  ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Create savings_goals table
CREATE TABLE "savings_goals" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "month" TEXT NOT NULL,
  "targetAmount" BIGINT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "savings_goals_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "savings_goals_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "savings_goals_userId_month_key" ON "savings_goals"("userId", "month");
CREATE INDEX "savings_goals_userId_month_idx" ON "savings_goals"("userId", "month");

-- Create financial_alerts table
CREATE TABLE "financial_alerts" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "month" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "severity" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "acknowledged" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "financial_alerts_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "financial_alerts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "financial_alerts_userId_month_type_key" ON "financial_alerts"("userId", "month", "type");
CREATE INDEX "financial_alerts_userId_month_idx" ON "financial_alerts"("userId", "month");

-- Create monthly_financial_summary table
CREATE TABLE "monthly_financial_summary" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "month" TEXT NOT NULL,
  "totalIncome" BIGINT NOT NULL DEFAULT 0,
  "totalExpenses" BIGINT NOT NULL DEFAULT 0,
  "savingsTarget" BIGINT NOT NULL DEFAULT 0,
  "availableBudget" BIGINT NOT NULL DEFAULT 0,
  "remainingBudget" BIGINT NOT NULL DEFAULT 0,
  "projectedSavings" BIGINT NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "monthly_financial_summary_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "monthly_financial_summary_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "monthly_financial_summary_userId_month_key" ON "monthly_financial_summary"("userId", "month");
CREATE INDEX "monthly_financial_summary_userId_month_idx" ON "monthly_financial_summary"("userId", "month");
