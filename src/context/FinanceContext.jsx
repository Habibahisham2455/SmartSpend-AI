import { createContext, useReducer, useEffect } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';

// ─── Context ────────────────────────────────────────────────────────────────
// eslint-disable-next-line react-refresh/only-export-components
export const FinanceContext = createContext(undefined);

// ─── Initial state helper (empty by default so user enters their own data) ──
const DEFAULT_STATE = {
  transactions: [],
  budgets: {},
  goals: [],
  routineExpenses: [],
  bankAccounts: [],
  installments: [],
  profile: {
    name: '',
    monthlyIncome: 0,
    currency: 'EGP',
  },
};

// ─── Reducer ────────────────────────────────────────────────────────────────
function financeReducer(state, action) {
  switch (action.type) {
    case 'ADD_TRANSACTION': {
      const newTx = {
        ...action.payload,
        id: crypto.randomUUID(),
      };
      return { ...state, transactions: [newTx, ...state.transactions] };
    }

    case 'DELETE_TRANSACTION': {
      return {
        ...state,
        transactions: state.transactions.filter((tx) => tx.id !== action.payload),
      };
    }

    case 'ADD_BUDGET': {
      const { category, limit } = action.payload;
      return {
        ...state,
        budgets: { ...state.budgets, [category]: limit },
      };
    }

    case 'DELETE_BUDGET': {
      const rest = { ...state.budgets };
      delete rest[action.payload];
      return { ...state, budgets: rest };
    }

    case 'ADD_GOAL': {
      const newGoal = {
        ...action.payload,
        id: crypto.randomUUID(),
        createdAt: action.payload.createdAt ?? new Date().toISOString().slice(0, 10),
        savedAmount: action.payload.savedAmount ?? 0,
      };
      return { ...state, goals: [...state.goals, newGoal] };
    }

    case 'UPDATE_GOAL': {
      const { id, savedAmount } = action.payload;
      return {
        ...state,
        goals: state.goals.map((g) =>
          g.id === id ? { ...g, savedAmount } : g
        ),
      };
    }

    case 'DELETE_GOAL': {
      return {
        ...state,
        goals: state.goals.filter((g) => g.id !== action.payload),
      };
    }

    case 'ADD_ROUTINE_EXPENSE': {
      const newRoutine = {
        id: crypto.randomUUID(),
        ...action.payload,
      };
      return {
        ...state,
        routineExpenses: [...(state.routineExpenses || []), newRoutine],
      };
    }

    case 'DELETE_ROUTINE_EXPENSE': {
      return {
        ...state,
        routineExpenses: (state.routineExpenses || []).filter((r) => r.id !== action.payload),
      };
    }

    case 'ADD_BANK_ACCOUNT': {
      const newAccount = {
        id: crypto.randomUUID(),
        ...action.payload,
      };
      return {
        ...state,
        bankAccounts: [...(state.bankAccounts || []), newAccount],
      };
    }

    case 'DELETE_BANK_ACCOUNT': {
      return {
        ...state,
        bankAccounts: (state.bankAccounts || []).filter((b) => b.id !== action.payload),
      };
    }

    case 'ADD_INSTALLMENT': {
      const newInstallment = {
        id: crypto.randomUUID(),
        status: 'unpaid',
        paidDate: null,
        alertDays: 7,
        ...action.payload,
      };
      return {
        ...state,
        installments: [...(state.installments || []), newInstallment],
      };
    }

    case 'MARK_INSTALLMENT_PAID': {
      return {
        ...state,
        installments: (state.installments || []).map((inst) =>
          inst.id === action.payload
            ? { ...inst, status: 'paid', paidDate: new Date().toISOString().slice(0, 10) }
            : inst
        ),
      };
    }

    case 'UPDATE_INSTALLMENT': {
      const { id, ...updates } = action.payload;
      return {
        ...state,
        installments: (state.installments || []).map((inst) =>
          inst.id === id ? { ...inst, ...updates } : inst
        ),
      };
    }

    case 'DELETE_INSTALLMENT': {
      return {
        ...state,
        installments: (state.installments || []).filter((inst) => inst.id !== action.payload),
      };
    }

    case 'UPDATE_PROFILE': {
      return {
        ...state,
        profile: { ...(state.profile || DEFAULT_STATE.profile), ...action.payload },
      };
    }

    case 'RESET_ALL': {
      return DEFAULT_STATE;
    }

    default:
      return state;
  }
}

// ─── Provider ───────────────────────────────────────────────────────────────
export function FinanceProvider({ children }) {
  const [persisted, setPersisted] = useLocalStorage('smartspend:v2', null);

  // Seed on first load; otherwise restore from localStorage.
  const [state, dispatch] = useReducer(
    financeReducer,
    persisted
      ? {
          ...DEFAULT_STATE,
          ...persisted,
          routineExpenses: persisted.routineExpenses ?? DEFAULT_STATE.routineExpenses,
          bankAccounts: persisted.bankAccounts ?? DEFAULT_STATE.bankAccounts,
          installments: persisted.installments ?? DEFAULT_STATE.installments,
          profile: persisted.profile ?? DEFAULT_STATE.profile,
        }
      : DEFAULT_STATE
  );

  // Auto-apply recurring monthly income once per month if configured
  useEffect(() => {
    if (!state.profile?.monthlyIncome) return;
    const now = new Date();
    const currentMonthPrefix = now.toISOString().slice(0, 7); // 'YYYY-MM'

    const hasRecurringIncome = state.transactions.some(
      (tx) =>
        tx.type === 'income' &&
        tx.date.startsWith(currentMonthPrefix) &&
        tx.note?.toLowerCase().includes('recurring monthly income')
    );

    if (!hasRecurringIncome) {
      dispatch({
        type: 'ADD_TRANSACTION',
        payload: {
          type: 'income',
          amount: Number(state.profile.monthlyIncome),
          category: 'Other',
          note: 'Recurring Monthly Income (Auto)',
          date: `${currentMonthPrefix}-01`,
        },
      });
    }
  }, [state.profile?.monthlyIncome, state.transactions]);

  // Persist to localStorage after every state change.
  useEffect(() => {
    setPersisted(state);
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  const value = {
    state,
    dispatch,
    transactions: state.transactions,
    budgets: state.budgets,
    goals: state.goals,
    routineExpenses: state.routineExpenses || [],
    bankAccounts: state.bankAccounts || [],
    installments: state.installments || [],
    profile: state.profile || DEFAULT_STATE.profile,
  };

  return (
    <FinanceContext.Provider value={value}>
      {children}
    </FinanceContext.Provider>
  );
}
