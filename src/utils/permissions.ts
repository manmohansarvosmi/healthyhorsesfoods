import { ModuleKey, UserRole } from '../types';

export const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.SUPER_ADMIN]: 'Super Admin',
  [UserRole.HEAD_OFFICE_ADMIN]: 'Head Office Admin',
  [UserRole.BRANCH_HEAD]: 'Branch Head',
  [UserRole.HR_MANAGER]: 'HR Manager',
  [UserRole.ACCOUNTANT]: 'Accountant',
  [UserRole.DIETICIAN]: 'Dietician',
  [UserRole.KITCHEN_SUPERVISOR]: 'Kitchen Supervisor',
  [UserRole.STORE_KEEPER]: 'Store Keeper',
  [UserRole.POS_OPERATOR]: 'POS Operator',
  [UserRole.DELIVERY_STAFF]: 'Delivery Staff',
};

const ALL_MODULES: ModuleKey[] = [
  'dashboard',
  'organization',
  'branches',
  'hrms',
  'hospitals',
  'patients',
  'diets',
  'kitchen',
  'production',
  'inventory',
  'purchase',
  'billing',
  'pos',
  'delivery',
  'finance',
  'banking',
  'reports',
  'tasks',
  'notifications',
  'settings',
];

export const ROLE_PERMISSIONS: Record<UserRole, ModuleKey[]> = {
  [UserRole.SUPER_ADMIN]: ALL_MODULES,
  [UserRole.HEAD_OFFICE_ADMIN]: ALL_MODULES,
  [UserRole.BRANCH_HEAD]: [
    'dashboard', 'branches', 'hrms', 'hospitals', 'patients', 'diets',
    'kitchen', 'production', 'inventory', 'purchase', 'billing', 'pos',
    'delivery', 'reports', 'tasks', 'notifications', 'settings',
  ],
  [UserRole.HR_MANAGER]: ['dashboard', 'hrms', 'reports', 'tasks', 'notifications'],
  [UserRole.ACCOUNTANT]: ['dashboard', 'billing', 'purchase', 'finance', 'banking', 'reports', 'tasks', 'notifications'],
  [UserRole.DIETICIAN]: ['dashboard', 'hospitals', 'patients', 'diets', 'kitchen', 'reports', 'tasks', 'notifications'],
  [UserRole.KITCHEN_SUPERVISOR]: ['dashboard', 'diets', 'kitchen', 'production', 'inventory', 'tasks', 'notifications'],
  [UserRole.STORE_KEEPER]: ['dashboard', 'inventory', 'purchase', 'production', 'reports', 'tasks', 'notifications'],
  [UserRole.POS_OPERATOR]: ['dashboard', 'pos', 'reports', 'tasks', 'notifications'],
  [UserRole.DELIVERY_STAFF]: ['dashboard', 'delivery', 'tasks', 'notifications'],
};

export function canAccessModule(role: UserRole, module: ModuleKey): boolean {
  return ROLE_PERMISSIONS[role]?.includes(module) ?? false;
}

export function canSwitchAllBranches(role: UserRole): boolean {
  return role === UserRole.SUPER_ADMIN || role === UserRole.HEAD_OFFICE_ADMIN || role === UserRole.ACCOUNTANT;
}

export function canApproveMissedPunch(role: UserRole): boolean {
  return [UserRole.SUPER_ADMIN, UserRole.HEAD_OFFICE_ADMIN, UserRole.BRANCH_HEAD, UserRole.HR_MANAGER].includes(role);
}
