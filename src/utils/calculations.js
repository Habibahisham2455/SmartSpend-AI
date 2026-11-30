/**
 * calculations.js — Pure financial calculation functions for SmartSpend AI
 * Operates on transaction objects: { id, type: 'income'|'expense', amount, category, note, date }
 */

/**
 * Sum all income transaction amounts.
 * @param {Array} transactions
 * @returns {number}
 */
export function getTotalIncome(transactions) {
  return transactions
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + tx.amount, 0);
}

/**
 * Sum all expense transaction amounts.
 * @param {Array} transactions
 * @returns {number}
 */
export function getTotalExpenses(transactions) {
  return transactions
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0);
}

/**
 * Calculate balance: total income minus total expenses.
 * @param {Array} transactions
 * @returns {number}
 */
export function getBalance(transactions) {
  return getTotalIncome(transactions) - getTotalExpenses(transactions);
}

/**
 * Group expense transactions by category, sorted descending by total.
 * @param {Array} transactions
 * @returns {Array<{category: string, total: number}>}
 */
export function getByCategory(transactions) {
  const expenses = transactions.filter((tx) => tx.type === 'expense');
  const map = {};
  for (const tx of expenses) {
    map[tx.category] = (map[tx.category] || 0) + tx.amount;
  }
  return Object.entries(map)
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
}

/**
 * Get income, expenses, and balance filtered to a specific year and month.
 * @param {Array} transactions
 * @param {number} year
 * @param {number} month  1-indexed (1 = January)
 * @returns {{ income: number, expenses: number, balance: number }}
 */
export function getMonthlyTotals(transactions, year, month) {
  const filtered = transactions.filter((tx) => {
    const d = new Date(tx.date);
    return d.getUTCFullYear() === year && d.getUTCMonth() + 1 === month;
  });
  const income = getTotalIncome(filtered);
  const expenses = getTotalExpenses(filtered);
  return { income, expenses, balance: income - expenses };
}

/**
 * Return the category string with the highest expense spend, or null if none.
 * @param {Array} transactions
 * @returns {string|null}
 */
export function getTopCategory(transactions) {
  const byCategory = getByCategory(transactions);
  return byCategory.length > 0 ? byCategory[0].category : null;
}

/**
 * Return total days in a month (correctly handles 28, 29, 30, and 31 days).
 * @param {number} year
 * @param {number} month 1-indexed (1 = January, 12 = December)
 * @returns {number}
 */
export function getDaysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Return breakdown of workdays (5 days: Mon-Fri), weekend/vacation days (2 days: Sat-Sun),
 * and exact distribution of each weekday in the month.
 * @param {number} year
 * @param {number} month 1-indexed
 * @returns {{
 *   totalDays: number,
 *   workdays: number,
 *   weekendDays: number,
 *   dayOfWeekCounts: Record<number, number> // 0 = Sun, 1 = Mon ... 6 = Sat
 * }}
 */
export function getMonthCalendarStats(year, month) {
  const totalDays = getDaysInMonth(year, month);
  const dayOfWeekCounts = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  let workdays = 0;
  let weekendDays = 0;

  for (let day = 1; day <= totalDays; day++) {
    // Note: months are 0-indexed in Date constructor (month - 1)
    const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    dayOfWeekCounts[dayOfWeek] = (dayOfWeekCounts[dayOfWeek] || 0) + 1;

    // 0 = Sunday, 6 = Saturday (2-day weekend/vacation), 1-5 = Monday-Friday (5-day work)
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      weekendDays++;
    } else {
      workdays++;
    }
  }

  return {
    totalDays,
    workdays,
    weekendDays,
    dayOfWeekCounts,
  };
}

/**
 * Calculate the projected monthly expense given a 5-day work daily cost and 2-day vacation daily cost,
 * multiplied by the exact count of workdays and weekend days in that specific month (handling 28-31 days).
 *
 * @param {{
 *   workdayDailyCost?: number,
 *   weekendDailyCost?: number,
 *   year: number,
 *   month: number
 * }} params
 * @returns {{
 *   totalDays: number,
 *   workdays: number,
 *   weekendDays: number,
 *   workdayTotal: number,
 *   weekendTotal: number,
 *   monthlyProjectedTotal: number
 * }}
 */
export function calculateRoutineMonthlyExpense({
  workdayDailyCost = 0,
  weekendDailyCost = 0,
  year,
  month,
}) {
  const { totalDays, workdays, weekendDays } = getMonthCalendarStats(year, month);
  const workdayTotal = Math.round(workdays * (Number(workdayDailyCost) || 0) * 100) / 100;
  const weekendTotal = Math.round(weekendDays * (Number(weekendDailyCost) || 0) * 100) / 100;
  const monthlyProjectedTotal = Math.round((workdayTotal + weekendTotal) * 100) / 100;

  return {
    totalDays,
    workdays,
    weekendDays,
    workdayTotal,
    weekendTotal,
    monthlyProjectedTotal,
  };
}

/**
 * Calculate monthly expense for recurring items assigned to specific days of the week (e.g. ['M', 'W', 'F']).
 *
 * @param {Array<{ title: string, category: string, cost: number, days: Array<number> }>} scheduleItems
 * @param {number} year
 * @param {number} month
 * @returns {{ itemTotals: Array<{ title: string, count: number, total: number }>, grandTotal: number }}
 */
export function calculateRecurringScheduleExpense(scheduleItems = [], year, month) {
  const { dayOfWeekCounts } = getMonthCalendarStats(year, month);
  let grandTotal = 0;

  const itemTotals = scheduleItems.map((item) => {
    const cost = Number(item.cost) || 0;
    const days = item.days || [];
    let occurrences = 0;

    for (const dayIndex of days) {
      occurrences += dayOfWeekCounts[dayIndex] || 0;
    }

    const total = Math.round(occurrences * cost * 100) / 100;
    grandTotal += total;

    return {
      title: item.title,
      category: item.category,
      occurrences,
      cost,
      total,
    };
  });

  return {
    itemTotals,
    grandTotal: Math.round(grandTotal * 100) / 100,
  };
}
