export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  HEAD_OFFICE_ADMIN = 'HEAD_OFFICE_ADMIN',
  BRANCH_HEAD = 'BRANCH_HEAD',
  HR_MANAGER = 'HR_MANAGER',
  ACCOUNTANT = 'ACCOUNTANT',
  DIETICIAN = 'DIETICIAN',
  KITCHEN_SUPERVISOR = 'KITCHEN_SUPERVISOR',
  STORE_KEEPER = 'STORE_KEEPER',
  POS_OPERATOR = 'POS_OPERATOR',
  DELIVERY_STAFF = 'DELIVERY_STAFF',
}

export type ModuleKey =
  | 'dashboard'
  | 'organization'
  | 'branches'
  | 'hrms'
  | 'hospitals'
  | 'patients'
  | 'diets'
  | 'kitchen'
  | 'production'
  | 'inventory'
  | 'purchase'
  | 'billing'
  | 'pos'
  | 'delivery'
  | 'finance'
  | 'banking'
  | 'reports'
  | 'tasks'
  | 'notifications'
  | 'settings';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  branchId: string | 'ALL';
  employeeId: string;
  designation: string;
  token: string;
  tokenExpiresAt: string;
}

export interface OrganizationProfile {
  id: string;
  name: string;
  legalName: string;
  registrationNo: string;
  gstin: string;
  headOfficeAddress: string;
  city: string;
  state: string;
  phone: string;
  email: string;
  fiscalYearStart: string;
  currency: string;
  apiBaseUrl: string;
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  city: string;
  state: string;
  address: string;
  managerName: string;
  managerPhone: string;
  kitchenName: string;
  kitchenCapacityMealsPerDay: number;
  activeHospitals: number;
  status: 'Active' | 'Maintenance' | 'Inactive';
  openedDate: string;
}

export interface HospitalCustomer {
  id: string;
  code: string;
  name: string;
  branchId: string;
  city: string;
  contactPerson: string;
  phone: string;
  email: string;
  bedCount: number;
  contractNumber: string;
  contractStart: string;
  contractEnd: string;
  ratePerPatientDay: number;
  creditDays: number;
  hmsIntegrationStatus: 'Ready' | 'Connected' | 'Manual';
  status: 'Active' | 'Pending Renewal' | 'Inactive';
}

export interface Department {
  id: string;
  name: string;
  code: string;
  headName: string;
}

export interface Designation {
  id: string;
  name: string;
  departmentId: string;
  grade: string;
}

export interface Shift {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  graceMinutes: number;
  weeklyOff: string;
}

export interface EmployeeDocument {
  id: string;
  title: string;
  type: 'ID Proof' | 'Contract' | 'Food Safety Cert' | 'Medical Fitness' | 'Bank Proof';
  uploadedDate: string;
  referenceNo: string;
}

export interface Employee {
  id: string;
  empCode: string;
  name: string;
  email: string;
  phone: string;
  branchId: string;
  departmentId: string;
  designationId: string;
  role: UserRole;
  shiftId: string;
  weeklyOff: string;
  joinDate: string;
  status: 'Active' | 'On Leave' | 'Inactive';
  basicSalary: number;
  hra: number;
  allowances: number;
  pfApplicable: boolean;
  esiApplicable: boolean;
  bankAccountNo: string;
  ifsc: string;
  documents: EmployeeDocument[];
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Half Day' | 'Early Exit' | 'On Leave' | 'Weekly Off';

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  branchId: string;
  date: string;
  punchIn: string | null;
  punchOut: string | null;
  status: AttendanceStatus;
  overtimeHours: number;
  workHours: number;
  notes?: string;
}

export interface MissedPunchRequest {
  id: string;
  employeeId: string;
  branchId: string;
  date: string;
  requestedPunchIn: string;
  requestedPunchOut: string;
  originalPunchIn: string | null;
  originalPunchOut: string | null;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  submittedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  managerComment?: string;
}

export interface AuditLogEntry {
  id: string;
  module: string;
  entityType: string;
  entityId: string;
  action: string;
  performedBy: string;
  timestamp: string;
  originalValue?: string;
  correctedValue?: string;
  comment?: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  branchId: string;
  type: 'Casual' | 'Sick' | 'Earned' | 'LWP';
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface EmployeeAdvance {
  id: string;
  employeeId: string;
  branchId: string;
  type: 'Advance' | 'Loan';
  amount: number;
  remainingAmount: number;
  monthlyDeduction: number;
  issuedDate: string;
  reason: string;
  status: 'Active' | 'Settled';
}

export interface PayrollRecord {
  id: string;
  month: string; // YYYY-MM
  employeeId: string;
  branchId: string;
  workingDays: number;
  presentDays: number;
  lwpDays: number;
  overtimeHours: number;
  basicSalary: number;
  hra: number;
  allowances: number;
  overtimePay: number;
  bonus: number;
  incentives: number;
  grossSalary: number;
  pfDeduction: number;
  esiDeduction: number;
  lwpDeduction: number;
  advanceDeduction: number;
  otherDeductions: number;
  totalDeductions: number;
  netSalary: number;
  status: 'Draft' | 'Approved' | 'Paid';
  paidDate?: string;
  paymentRef?: string;
}

export interface Patient {
  id: string;
  mrn: string;
  hmsPatientId: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  branchId: string;
  hospitalId: string;
  ward: string;
  bedNo: string;
  admissionDate: string;
  dischargeDate?: string;
  attendingDoctor: string;
  dietCategoryId: string;
  dietTypeId: string;
  restrictions: string[];
  allergies: string[];
  specialInstructions: string;
  status: 'Admitted' | 'Discharged';
}

export interface DietCategory {
  id: string;
  name: string;
  description: string;
  colorCode: string;
}

export interface DietType {
  id: string;
  categoryId: string;
  name: string;
  caloriesTarget: number;
  proteinGrams: number;
  sodiumMg: number;
  ratePerMeal: number;
  suitableFor: string;
}

export type MealSlot = 'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner';

export interface MealSchedule {
  id: string;
  slot: MealSlot;
  preparationStart: string;
  dispatchTime: string;
  wardCutoffTime: string;
  defaultRecipeId: string;
}

export interface DietOrder {
  id: string;
  orderNo: string;
  date: string;
  branchId: string;
  hospitalId: string;
  orderType: 'Bulk' | 'Individual';
  patientId?: string;
  ward?: string;
  dietTypeId: string;
  mealSlot: MealSlot;
  servings: number;
  status: 'Scheduled' | 'Queued for Kitchen' | 'Prepared' | 'Dispatched' | 'Delivered';
  notes?: string;
}

export interface DietChangeRequest {
  id: string;
  patientId: string;
  branchId: string;
  fromDietTypeId: string;
  toDietTypeId: string;
  requestedBy: string;
  reason: string;
  effectiveMeal: MealSlot;
  status: 'Pending' | 'Approved' | 'Rejected';
  createdAt: string;
}

export interface RecipeIngredient {
  itemId: string;
  itemName: string;
  quantityPerServing: number; // e.g. 0.02 kg for 1 serving => 2 kg for 100 servings, 20 kg for 1000 servings
  unit: string;
  unitCost: number;
}

export interface Recipe {
  id: string;
  code: string;
  name: string;
  version: string;
  dietTypeId: string;
  mealSlot: MealSlot;
  baseServings: number;
  prepMinutes: number;
  ingredients: RecipeIngredient[];
  instructions: string;
  status: 'Active' | 'Draft' | 'Archived';
  updatedAt: string;
}

export interface ProductionOrder {
  id: string;
  batchNo: string;
  branchId: string;
  date: string;
  mealSlot: MealSlot;
  recipeId: string;
  plannedServings: number;
  actualServings: number;
  status: 'Planned' | 'Material Reserved' | 'Material Issued' | 'In Kitchen' | 'QC Pending' | 'Completed';
  qcStatus: 'Pending' | 'Passed' | 'Rework';
  qcNotes?: string;
  qcBy?: string;
  wastageKg: number;
  actualConsumptions: { itemId: string; plannedQty: number; actualQty: number; unit: string }[];
  supervisorName: string;
}

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: 'Grains & Pulses' | 'Vegetables' | 'Dairy' | 'Proteins' | 'Spices & Oils' | 'Packaging' | 'Beverages';
  unit: 'kg' | 'L' | 'pcs' | 'pack';
  unitCost: number;
  minStockLevel: number;
  fefoRequired: boolean;
}

export interface Warehouse {
  id: string;
  branchId: string;
  name: string;
  type: 'Central Store' | 'Cold Storage' | 'Dry Store' | 'Kitchen Pantry';
  racks: string[];
}

export interface StockBatch {
  id: string;
  branchId: string;
  warehouseId: string;
  rackBin: string;
  itemId: string;
  batchNo: string;
  receivedDate: string;
  expiryDate: string;
  onHandQty: number;
  reservedQty: number;
  unitCost: number;
}

export type StockTxType =
  | 'Inward (GRN)'
  | 'Reservation'
  | 'Release Reservation'
  | 'Material Issue'
  | 'Outward'
  | 'Transfer Out'
  | 'Transfer In'
  | 'Adjustment'
  | 'Consumption';

export interface StockLedgerEntry {
  id: string;
  date: string;
  branchId: string;
  itemId: string;
  batchNo: string;
  txType: StockTxType;
  quantity: number; // positive = in/add, negative = out/deduct (reservations are tracked separately)
  balanceAfter: number;
  referenceNo: string;
  remarks: string;
  performedBy: string;
}

export interface Vendor {
  id: string;
  code: string;
  name: string;
  category: string;
  contactPerson: string;
  phone: string;
  email: string;
  gstin: string;
  city: string;
  creditDays: number;
  rating: number;
  status: 'Active' | 'Blacklisted' | 'Inactive';
}

export interface PurchaseRequisition {
  id: string;
  prNo: string;
  branchId: string;
  date: string;
  requestedBy: string;
  items: { itemId: string; qty: number; estimatedCost: number }[];
  totalEstimate: number;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Converted to PO';
  remarks?: string;
}

export interface PurchaseOrder {
  id: string;
  poNo: string;
  branchId: string;
  vendorId: string;
  date: string;
  expectedDelivery: string;
  items: { itemId: string; qty: number; unitRate: number; receivedQty: number }[];
  subtotal: number;
  gstAmount: number;
  totalAmount: number;
  status: 'Draft' | 'Issued' | 'Partially Received' | 'GRN Completed' | 'Invoiced' | 'Paid';
  grnNo?: string;
  qcStatus?: 'Pending' | 'Passed' | 'Rejected';
  invoiceNo?: string;
  paidAmount: number;
}

export interface HospitalRateCard {
  id: string;
  hospitalId: string;
  dietTypeId: string;
  mealSlot: MealSlot;
  rate: number;
  effectiveFrom: string;
}

export interface HospitalInvoice {
  id: string;
  invoiceNo: string;
  branchId: string;
  hospitalId: string;
  periodLabel: string;
  invoiceDate: string;
  dueDate: string;
  totalMeals: number;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  collectedAmount: number;
  status: 'Draft' | 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue';
}

export interface PosProduct {
  id: string;
  sku: string;
  name: string;
  category: 'Hot Meals' | 'Snacks' | 'Beverages' | 'Bakery' | 'Combos';
  price: number;
  available: boolean;
  veg: boolean;
}

export interface PosOrder {
  id: string;
  receiptNo: string;
  kotNo: string;
  branchId: string;
  dateTime: string;
  orderType: 'Dine-In' | 'Takeaway';
  items: { productId: string; name: string; qty: number; price: number }[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paymentMode: 'Cash' | 'UPI' | 'Card';
  status: 'Paid' | 'Refunded';
  operatorName: string;
}

export interface PosShiftClose {
  id: string;
  branchId: string;
  closedAt: string;
  operatorName: string;
  cashTotal: number;
  upiTotal: number;
  cardTotal: number;
  refundTotal: number;
  netSales: number;
  orderCount: number;
}

export interface DeliveryOrder {
  id: string;
  deliveryNo: string;
  branchId: string;
  hospitalId: string;
  ward: string;
  patientName?: string;
  mealSlot: MealSlot;
  date: string;
  traysCount: number;
  assignedStaffId: string;
  qrCode: string;
  status: 'Planned' | 'Dispatched' | 'Delivered' | 'Failed' | 'Returned';
  verifiedAt?: string;
  failureReason?: string;
}

export type AccountType = 'Asset' | 'Liability' | 'Equity' | 'Income' | 'Expense';

export interface Account {
  id: string;
  code: string;
  name: string;
  type: AccountType;
  parentCode?: string;
  openingBalance: number;
}

export type VoucherType = 'Journal' | 'Payment' | 'Receipt' | 'Contra' | 'Sales' | 'Purchase' | 'Payroll';

export interface JournalLine {
  accountId: string;
  debit: number;
  credit: number;
  memo?: string;
}

export interface JournalEntry {
  id: string;
  voucherNo: string;
  voucherType: VoucherType;
  date: string;
  branchId: string;
  referenceKey?: string; // Prevents duplicate accounting entries for the same business transaction
  narration: string;
  lines: JournalLine[];
  postedBy: string;
  createdAt: string;
}

export interface BankAccount {
  id: string;
  branchId: string;
  accountName: string;
  bankName: string;
  accountNumber: string;
  ifsc: string;
  type: 'Bank' | 'Cash';
  balance: number;
  upiId?: string;
}

export interface BankTransaction {
  id: string;
  bankAccountId: string;
  branchId: string;
  date: string;
  type: 'Deposit' | 'Withdrawal' | 'Transfer' | 'UPI' | 'Cheque';
  amount: number; // positive = inflow, negative = outflow
  counterparty: string;
  referenceNo: string;
  chequeNo?: string;
  chequeStatus?: 'Cleared' | 'Pending' | 'Bounced';
  reconciled: boolean;
  notes: string;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  branchId: string;
  departmentId: string;
  assigneeId: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  dueDate: string;
  status: 'Todo' | 'In Progress' | 'Review' | 'Completed';
  comments: { id: string; author: string; text: string; createdAt: string }[];
  attachments: string[];
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'Attendance' | 'Inventory' | 'Kitchen' | 'Billing' | 'Finance' | 'Delivery' | 'System';
  branchId: string | 'ALL';
  createdAt: string;
  read: boolean;
  severity: 'info' | 'warning' | 'critical' | 'success';
  linkTo?: string;
}

export interface AppState {
  organization: OrganizationProfile;
  branches: Branch[];
  hospitals: HospitalCustomer[];
  departments: Department[];
  designations: Designation[];
  shifts: Shift[];
  employees: Employee[];
  attendance: AttendanceRecord[];
  missedPunchRequests: MissedPunchRequest[];
  auditLogs: AuditLogEntry[];
  leaveRequests: LeaveRequest[];
  advances: EmployeeAdvance[];
  payroll: PayrollRecord[];
  patients: Patient[];
  dietCategories: DietCategory[];
  dietTypes: DietType[];
  mealSchedules: MealSchedule[];
  dietOrders: DietOrder[];
  dietChangeRequests: DietChangeRequest[];
  recipes: Recipe[];
  productionOrders: ProductionOrder[];
  items: InventoryItem[];
  warehouses: Warehouse[];
  stockBatches: StockBatch[];
  stockLedger: StockLedgerEntry[];
  vendors: Vendor[];
  purchaseRequisitions: PurchaseRequisition[];
  purchaseOrders: PurchaseOrder[];
  rateCards: HospitalRateCard[];
  invoices: HospitalInvoice[];
  posProducts: PosProduct[];
  posOrders: PosOrder[];
  posShiftCloses: PosShiftClose[];
  deliveries: DeliveryOrder[];
  accounts: Account[];
  journalEntries: JournalEntry[];
  bankAccounts: BankAccount[];
  bankTransactions: BankTransaction[];
  tasks: TaskItem[];
  notifications: NotificationItem[];
}
