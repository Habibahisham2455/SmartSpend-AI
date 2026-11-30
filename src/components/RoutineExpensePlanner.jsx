import { useState } from 'react';
import { Calendar, Plus, Trash2, Sun, Briefcase, Sparkles } from 'lucide-react';
import { useFinance } from '../hooks/useFinance';
import { useToast } from '../components/ui/Toast';
import { CATEGORIES, getCategoryMeta } from '../data/categories';
import {
  getMonthCalendarStats,
  calculateRoutineMonthlyExpense,
  calculateRecurringScheduleExpense,
} from '../utils/calculations';
import { formatCurrency } from '../utils/formatters';
import Card from './ui/Card';
import Button from './ui/Button';
import IconBadge from './ui/IconBadge';
import Badge from './ui/Badge';

const WEEKDAYS = [
  { day: 0, label: 'S', name: 'Sunday', isWeekend: true },
  { day: 1, label: 'M', name: 'Monday', isWeekend: false },
  { day: 2, label: 'T', name: 'Tuesday', isWeekend: false },
  { day: 3, label: 'W', name: 'Wednesday', isWeekend: false },
  { day: 4, label: 'T', name: 'Thursday', isWeekend: false },
  { day: 5, label: 'F', name: 'Friday', isWeekend: false },
  { day: 6, label: 'S', name: 'Saturday', isWeekend: true },
];

export default function RoutineExpensePlanner() {
  const { routineExpenses, dispatch } = useFinance();
  const { showToast } = useToast();

  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);

  // Form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0].label);
  const [cost, setCost] = useState('');
  const [selectedDays, setSelectedDays] = useState([1, 2, 3, 4, 5]); // default: 5 work days
  const [error, setError] = useState('');

  // Calendar stats for selected month
  const stats = getMonthCalendarStats(selectedYear, selectedMonth);

  // Separate calculations for Workday vs Weekend/Vacation routines
  const workdayRoutines = routineExpenses.filter((r) =>
    r.days.every((d) => d >= 1 && d <= 5) && r.days.length === 5
  );
  const weekendRoutines = routineExpenses.filter((r) =>
    r.days.every((d) => d === 0 || d === 6) && r.days.length === 2
  );

  const dailyWorkdaySum = workdayRoutines.reduce((sum, r) => sum + r.cost, 0);
  const dailyWeekendSum = weekendRoutines.reduce((sum, r) => sum + r.cost, 0);

  const routineSummary = calculateRoutineMonthlyExpense({
    workdayDailyCost: dailyWorkdaySum,
    weekendDailyCost: dailyWeekendSum,
    year: selectedYear,
    month: selectedMonth,
  });

  const allScheduleTotals = calculateRecurringScheduleExpense(
    routineExpenses,
    selectedYear,
    selectedMonth
  );

  const toggleDay = (dayIndex) => {
    if (selectedDays.includes(dayIndex)) {
      if (selectedDays.length === 1) return; // keep at least 1
      setSelectedDays(selectedDays.filter((d) => d !== dayIndex));
    } else {
      setSelectedDays([...selectedDays, dayIndex].sort());
    }
  };

  const setPreset = (type) => {
    if (type === 'work') setSelectedDays([1, 2, 3, 4, 5]);
    if (type === 'vacation') setSelectedDays([0, 6]);
    if (type === 'all') setSelectedDays([0, 1, 2, 3, 4, 5, 6]);
  };

  const handleAdd = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a routine title.');
      return;
    }
    const costNum = parseFloat(cost);
    if (!cost || isNaN(costNum) || costNum <= 0) {
      setError('Please enter a valid daily cost greater than $0.');
      return;
    }
    if (selectedDays.length === 0) {
      setError('Please select at least one day of the week.');
      return;
    }
    setError('');

    dispatch({
      type: 'ADD_ROUTINE_EXPENSE',
      payload: {
        title: title.trim(),
        category,
        cost: costNum,
        days: selectedDays,
      },
    });

    showToast(`Added routine expense: ${title} (${formatCurrency(costNum)}/day)`, 'success');
    setTitle('');
    setCost('');
  };

  const handleDelete = (id, routineTitle) => {
    dispatch({ type: 'DELETE_ROUTINE_EXPENSE', payload: id });
    showToast(`Removed routine: "${routineTitle}"`, 'info');
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return (
    <div className="space-y-6">
      {/* Month & Calendar Days Inspector Header */}
      <Card padding="md" className="bg-gradient-to-r from-violet-500/5 via-indigo-500/5 to-transparent border-[var(--border-subtle)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-gradient text-white flex items-center justify-center shrink-0 shadow-md">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--text-main)]">
                Routine Expense Estimator (Workdays vs Vacation)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Calculates daily recurring costs multiplied by the exact days in each month ({stats.totalDays} days in {monthNames[selectedMonth - 1]})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[var(--surface-card)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
            >
              {monthNames.map((name, idx) => (
                <option key={name} value={idx + 1}>
                  {name}
                </option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[var(--surface-card)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
            >
              {[2025, 2026, 2027].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Calendar Math Breakdown Chips */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-[var(--border-subtle)]">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
            <span className="text-[11px] font-bold text-slate-400 block uppercase">Month Duration</span>
            <span className="text-base font-black text-[var(--text-main)]">{stats.totalDays} Days</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              {stats.totalDays === 31 ? '31-day long month' : stats.totalDays === 30 ? '30-day month' : 'February'}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/50 dark:border-blue-800/30">
            <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 text-xs font-bold">
              <Briefcase className="w-3.5 h-3.5" />
              <span>5-Day Workdays</span>
            </div>
            <span className="text-base font-black text-blue-700 dark:text-blue-300 block mt-1">
              {stats.workdays} Days
            </span>
            <span className="text-[10px] text-blue-600/70 block">
              ${dailyWorkdaySum}/day = {formatCurrency(routineSummary.workdayTotal)}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-800/30">
            <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 text-xs font-bold">
              <Sun className="w-3.5 h-3.5" />
              <span>2-Day Vacation/Weekend</span>
            </div>
            <span className="text-base font-black text-amber-700 dark:text-amber-300 block mt-1">
              {stats.weekendDays} Days
            </span>
            <span className="text-[10px] text-amber-600/70 block">
              ${dailyWeekendSum}/day = {formatCurrency(routineSummary.weekendTotal)}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#8C52FF]/10 border border-[#8C52FF]/20">
            <div className="flex items-center gap-1.5 text-[#8C52FF] text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Total Projected</span>
            </div>
            <span className="text-base font-black text-[#8C52FF] block mt-1">
              {formatCurrency(allScheduleTotals.grandTotal)}
            </span>
            <span className="text-[10px] text-slate-500 block">
              For {monthNames[selectedMonth - 1]}
            </span>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Form to Enter Recurring Daily Expense */}
        <div className="lg:col-span-1">
          <Card padding="md">
            <h4 className="text-sm font-bold text-[var(--text-main)] pb-3 mb-3 border-b border-[var(--border-subtle)]">
              Add Routine Daily Expense
            </h4>

            <form onSubmit={handleAdd} className="space-y-4">
              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Expense Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Workday Lunch, Daily Commute"
                  value={title}
                  onChange={(e) => { setTitle(e.target.value); if (error) setError(''); }}
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
                />
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.label}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Cost per day */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Cost per Day (EGP)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                    $
                  </span>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="0.00"
                    value={cost}
                    onChange={(e) => { setCost(e.target.value); if (error) setError(''); }}
                    className="w-full text-xs sm:text-sm pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[#8C52FF]"
                  />
                </div>
              </div>

              {/* Days of Week Calendar Badges */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Days of the Week
                  </label>
                  <span className="text-[11px] text-[#8C52FF] font-semibold">
                    {selectedDays.length} days selected
                  </span>
                </div>

                {/* Day Letters Badges (S M T W T F S) */}
                <div className="flex items-center justify-between gap-1 p-2 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-[var(--border-subtle)]">
                  {WEEKDAYS.map((w) => {
                    const isSelected = selectedDays.includes(w.day);
                    return (
                      <button
                        key={w.day + w.name}
                        type="button"
                        onClick={() => toggleDay(w.day)}
                        title={w.name}
                        className={`w-9 h-9 rounded-xl font-bold text-xs flex flex-col items-center justify-center transition-all cursor-pointer ${
                          isSelected
                            ? w.isWeekend
                              ? 'bg-amber-500 text-white shadow-sm ring-2 ring-amber-300'
                              : 'bg-brand-gradient text-white shadow-sm ring-2 ring-[#8C52FF]/30'
                            : 'bg-white dark:bg-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white'
                        }`}
                      >
                        <span>{w.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Quick Presets */}
                <div className="flex items-center gap-1.5 mt-2">
                  <button
                    type="button"
                    onClick={() => setPreset('work')}
                    className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    5-Day Work
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreset('vacation')}
                    className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    2-Day Weekend
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreset('all')}
                    className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Daily
                  </button>
                </div>
              </div>

              {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}

              <Button
                variant="primary"
                size="md"
                type="submit"
                icon={Plus}
                className="w-full justify-center"
              >
                Save Routine
              </Button>
            </form>
          </Card>
        </div>

        {/* Right 2 Columns: Configured Recurring Routine Expenses */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-base font-bold text-[var(--text-main)]">
              Saved Routine Expenses ({routineExpenses.length})
            </h4>
            <Badge variant="brand" size="sm">
              Auto Multiplied for {monthNames[selectedMonth - 1]}
            </Badge>
          </div>

          {routineExpenses.length === 0 ? (
            <Card padding="lg" className="text-center text-slate-400 text-sm">
              <p>No routine expenses configured yet.</p>
              <p className="text-xs text-slate-500 mt-1">
                Add daily patterns like lunch, commute, or weekend activities to project your monthly spend automatically.
              </p>
            </Card>
          ) : (
            <div className="space-y-3">
              {routineExpenses.map((routine) => {
                const meta = getCategoryMeta(routine.category);
                const isWorkday = routine.days.length === 5 && routine.days.every((d) => d >= 1 && d <= 5);
                const isWeekend = routine.days.length === 2 && routine.days.every((d) => d === 0 || d === 6);

                // calculate occurrences this month
                const occurrences = routine.days.reduce(
                  (sum, d) => sum + (stats.dayOfWeekCounts[d] || 0),
                  0
                );
                const monthlyTotal = Math.round(occurrences * routine.cost * 100) / 100;

                return (
                  <Card key={routine.id} padding="md" className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <IconBadge
                        icon={meta.icon}
                        color={meta.color}
                        bgColor={meta.bg}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h5 className="text-sm font-bold text-[var(--text-main)] truncate">
                            {routine.title}
                          </h5>
                          {isWorkday && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                              5-Day Work
                            </span>
                          )}
                          {isWeekend && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                              2-Day Vacation
                            </span>
                          )}
                        </div>

                        {/* Selected day letters */}
                        <div className="flex items-center gap-1 mt-1">
                          {WEEKDAYS.map((w) => {
                            const active = routine.days.includes(w.day);
                            return (
                              <span
                                key={w.day + w.name}
                                className={`w-4 h-4 rounded text-[9px] font-bold flex items-center justify-center ${
                                  active
                                    ? 'bg-[#8C52FF] text-white'
                                    : 'text-slate-300 dark:text-slate-600'
                                }`}
                              >
                                {w.label}
                              </span>
                            );
                          })}
                          <span className="text-xs text-slate-400 ml-2">
                            • {formatCurrency(routine.cost)}/day
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Calculated monthly projection */}
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <span className="text-xs font-bold text-slate-400 block">
                          {occurrences} days × {formatCurrency(routine.cost)}
                        </span>
                        <span className="text-base font-black text-[var(--text-main)]">
                          {formatCurrency(monthlyTotal)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDelete(routine.id, routine.title)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer"
                        aria-label={`Delete ${routine.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
