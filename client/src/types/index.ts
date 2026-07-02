// ===== User Types =====
export interface Parent {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface Child {
  id: string;
  parentId?: string;
  name: string;
  username: string;
  openingBalance: number;
  monthlyBudget: number;
  currentBalance: number;
  totalCredits: number;
  totalDebits: number;
  monthlySpending: number;
  todaySpending: number;
  streak?: number;
  isFrozen?: boolean;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email?: string;
  username?: string;
  role: 'parent' | 'child';
}

// ===== Transaction Types =====
export type TransactionType = 'CREDIT' | 'DEBIT';

export interface Transaction {
  id: string;
  childId?: string;
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
  note?: string | null;
  createdAt: string;
  createdBy: string;
}

export interface CreateTransactionInput {
  childId: string;
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
  note?: string;
}

// ===== API Response Types =====
export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data: T;
}

export interface PaginatedResponse<T> {
  transactions: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ===== Auth Types =====
export interface LoginInput {
  identifier: string;
  password: string;
  role: 'parent' | 'child';
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

// ===== Dashboard Types =====
export interface ParentDashboardData {
  totalBalance: number;
  totalMonthlySpending: number;
  activeAccounts: number;
  children: Child[];
  recentActivity: (Transaction & { child: { name: string; username: string } })[];
  insights: { id: string; type: string; content: string; createdAt: string }[];
}

export interface Goal {
  id: string;
  childId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
  isCompleted: boolean;
  createdAt: string;
}

export interface ChildDashboardData extends Child {
  recentTransactions: Transaction[];
  activeGoals: Goal[];
}

// ===== Filter Types =====
export interface TransactionFilters {
  search?: string;
  category?: string;
  type?: TransactionType;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

// ===== Create Child =====
export interface CreateChildInput {
  name: string;
  username: string;
  password: string;
  openingBalance: number;
}
