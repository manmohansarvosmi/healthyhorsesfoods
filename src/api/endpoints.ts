/**
 * Centralized Spring Boot REST API endpoint catalog (Java 21 + Spring Boot 3.x / PostgreSQL).
 * Base URL is configured via VITE_API_BASE_URL in .env.
 */
export const API_ENDPOINTS = {
  auth: {
    login: '/api/v1/auth/login',
    refresh: '/api/v1/auth/refresh',
    me: '/api/v1/auth/me',
    logout: '/api/v1/auth/logout',
  },
  organization: '/api/v1/organization',
  branches: '/api/v1/branches',
  hospitals: '/api/v1/hospitals',
  hrms: {
    employees: '/api/v1/hrms/employees',
    attendance: '/api/v1/hrms/attendance',
    missedPunch: '/api/v1/hrms/missed-punch-requests',
    leaves: '/api/v1/hrms/leaves',
    payroll: '/api/v1/hrms/payroll',
    advances: '/api/v1/hrms/advances',
  },
  patients: '/api/v1/patients',
  hmsSync: '/api/v1/integrations/hms/patients',
  diets: {
    categories: '/api/v1/diets/categories',
    types: '/api/v1/diets/types',
    orders: '/api/v1/diets/orders',
    changes: '/api/v1/diets/change-requests',
  },
  kitchen: {
    recipes: '/api/v1/kitchen/recipes',
    production: '/api/v1/kitchen/production-orders',
  },
  inventory: {
    items: '/api/v1/inventory/items',
    batches: '/api/v1/inventory/batches',
    ledger: '/api/v1/inventory/ledger',
    transfers: '/api/v1/inventory/transfers',
  },
  purchase: {
    vendors: '/api/v1/purchase/vendors',
    requisitions: '/api/v1/purchase/requisitions',
    orders: '/api/v1/purchase/orders',
  },
  billing: {
    rateCards: '/api/v1/billing/rate-cards',
    invoices: '/api/v1/billing/invoices',
  },
  pos: {
    products: '/api/v1/pos/products',
    orders: '/api/v1/pos/orders',
    shiftClose: '/api/v1/pos/shift-closes',
  },
  delivery: '/api/v1/deliveries',
  finance: {
    accounts: '/api/v1/finance/accounts',
    journals: '/api/v1/finance/journal-entries',
    trialBalance: '/api/v1/finance/reports/trial-balance',
  },
  banking: {
    accounts: '/api/v1/banking/accounts',
    transactions: '/api/v1/banking/transactions',
  },
  tasks: '/api/v1/tasks',
  notifications: '/api/v1/notifications',
} as const;
