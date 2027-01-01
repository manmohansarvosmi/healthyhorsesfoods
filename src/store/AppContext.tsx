import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  AppState,
  AttendanceRecord,
  AuthUser,
  BankAccount,
  BankTransaction,
  Branch,
  DeliveryOrder,
  DietChangeRequest,
  DietOrder,
  DietType,
  Employee,
  EmployeeAdvance,
  HospitalCustomer,
  HospitalInvoice,
  HospitalRateCard,
  InventoryItem,
  JournalEntry,
  LeaveRequest,
  MissedPunchRequest,
  NotificationItem,
  OrganizationProfile,
  Patient,
  PayrollRecord,
  PosOrder,
  PosShiftClose,
  ProductionOrder,
  PurchaseOrder,
  PurchaseRequisition,
  Recipe,
  StockBatch,
  StockLedgerEntry,
  TaskItem,
  UserRole,
  Vendor,
} from '../types';
import { loadAppState, loadSession, resetAppState, saveAppState, saveSession } from '../api/storage';
import { createDemoJwt } from '../api/client';
import { canSwitchAllBranches, ROLE_LABELS } from '../utils/permissions';
import { calculateRecipeRequirements, validateJournalBalance } from '../utils/calculations';
import { todayISO } from '../utils/format';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'error' | 'warning' | 'info';
}

interface AppContextValue {
  state: AppState;
  user: AuthUser | null;
  selectedBranchId: string | 'ALL';
  setSelectedBranchId: (id: string | 'ALL') => void;
  globalSearch: string;
  setGlobalSearch: (s: string) => void;
  dateFilter: string;
  setDateFilter: (d: string) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (title: string, description?: string, variant?: ToastMessage['variant']) => void;
  // Auth
  login: (email: string, role?: UserRole, branchId?: string | 'ALL') => void;
  logout: () => void;
  switchRole: (role: UserRole) => void;
  resetDemo: () => void;
  // Org & Branch
  updateOrganization: (org: OrganizationProfile) => void;
  upsertBranch: (branch: Branch) => void;
  deleteBranch: (id: string) => void;
  // Hospitals
  upsertHospital: (hospital: HospitalCustomer) => void;
  deleteHospital: (id: string) => void;
  // HRMS
  upsertEmployee: (emp: Employee) => void;
  deleteEmployee: (id: string) => void;
  punchAttendance: (employeeId: string, type: 'in' | 'out') => void;
  submitMissedPunch: (req: Omit<MissedPunchRequest, 'id' | 'status' | 'submittedAt'>) => void;
  reviewMissedPunch: (id: string, decision: 'Approved' | 'Rejected', comment: string) => void;
  addLeaveRequest: (req: Omit<LeaveRequest, 'id' | 'status'>) => void;
  reviewLeave: (id: string, decision: 'Approved' | 'Rejected') => void;
  addAdvance: (adv: Omit<EmployeeAdvance, 'id' | 'status' | 'remainingAmount'>) => void;
  savePayrollBatch: (records: PayrollRecord[]) => void;
  updatePayrollStatus: (id: string, status: PayrollRecord['status'], paymentRef?: string) => void;
  // Patients & Diets
  upsertPatient: (pat: Patient) => void;
  dischargePatient: (id: string) => void;
  addDietType: (dt: DietType) => void;
  addDietOrder: (order: Omit<DietOrder, 'id' | 'orderNo'>) => void;
  updateDietOrderStatus: (id: string, status: DietOrder['status']) => void;
  addDietChangeRequest: (req: Omit<DietChangeRequest, 'id' | 'status' | 'createdAt'>) => void;
  reviewDietChangeRequest: (id: string, decision: 'Approved' | 'Rejected') => void;
  // Kitchen & Production
  upsertRecipe: (recipe: Recipe) => void;
  createProductionOrder: (order: Omit<ProductionOrder, 'id' | 'batchNo' | 'status' | 'qcStatus' | 'actualServings' | 'actualConsumptions' | 'wastageKg'>) => void;
  reserveProductionMaterial: (orderId: string) => void;
  issueProductionMaterial: (orderId: string) => void;
  completeProductionOrder: (orderId: string, actualServings: number, wastageKg: number, qcPassed: boolean, qcNotes: string) => void;
  // Inventory
  upsertItem: (item: InventoryItem) => void;
  addStockInward: (batch: Omit<StockBatch, 'id' | 'reservedQty'>, referenceNo: string, remarks: string) => void;
  adjustStock: (batchId: string, deltaQty: number, remarks: string) => void;
  transferStock: (batchId: string, toBranchId: string, qty: number, remarks: string) => void;
  // Purchase
  upsertVendor: (v: Vendor) => void;
  addRequisition: (pr: Omit<PurchaseRequisition, 'id' | 'prNo' | 'status'>) => void;
  updateRequisitionStatus: (id: string, status: PurchaseRequisition['status']) => void;
  createPurchaseOrder: (po: Omit<PurchaseOrder, 'id' | 'poNo' | 'paidAmount' | 'status'>) => void;
  receivePOGrn: (poId: string, qcStatus: 'Passed' | 'Rejected') => void;
  payPurchaseOrder: (poId: string, amount: number, bankAccountId: string) => void;
  // Billing
  addRateCard: (rc: Omit<HospitalRateCard, 'id'>) => void;
  createInvoice: (inv: Omit<HospitalInvoice, 'id' | 'invoiceNo' | 'collectedAmount' | 'status'>) => void;
  collectInvoicePayment: (invoiceId: string, amount: number, bankAccountId: string) => void;
  // POS
  createPosOrder: (order: Omit<PosOrder, 'id' | 'receiptNo' | 'kotNo' | 'dateTime' | 'status'>) => PosOrder;
  refundPosOrder: (orderId: string) => void;
  closePosShift: (branchId: string) => PosShiftClose;
  // Delivery
  createDelivery: (dlv: Omit<DeliveryOrder, 'id' | 'deliveryNo' | 'qrCode' | 'status'>) => void;
  updateDeliveryStatus: (id: string, status: DeliveryOrder['status'], reason?: string) => void;
  // Finance & Banking
  addAccount: (acc: AppState['accounts'][number]) => void;
  postJournalEntry: (entry: Omit<JournalEntry, 'id' | 'voucherNo' | 'createdAt' | 'postedBy'>) => { ok: boolean; error?: string };
  addBankAccount: (ba: Omit<BankAccount, 'id'>) => void;
  addBankTransaction: (tx: Omit<BankTransaction, 'id'>) => void;
  toggleBankReconcile: (txId: string) => void;
  // Tasks & Notifications
  upsertTask: (task: TaskItem) => void;
  addTaskComment: (taskId: string, text: string) => void;
  deleteTask: (taskId: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  deleteNotification: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [user, setUser] = useState<AuthUser | null>(() => loadSession());
  const [selectedBranchId, setSelectedBranchIdState] = useState<string | 'ALL'>(() => {
    const s = loadSession();
    return s && !canSwitchAllBranches(s.role) && s.branchId !== 'ALL' ? s.branchId : 'ALL';
  });
  const [globalSearch, setGlobalSearch] = useState('');
  const [dateFilter, setDateFilter] = useState<string>(todayISO());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (title: string, description?: string, variant: ToastMessage['variant'] = 'success') => {
      const id = uid('toast');
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      setTimeout(() => dismissToast(id), 4000);
    },
    [dismissToast]
  );

  const setSelectedBranchId = useCallback(
    (id: string | 'ALL') => {
      if (user && !canSwitchAllBranches(user.role) && id === 'ALL') {
        notify('Branch access restricted', 'Your role is scoped to your assigned branch.', 'warning');
        return;
      }
      setSelectedBranchIdState(id);
    },
    [user, notify]
  );

  const login = useCallback(
    (email: string, role: UserRole = UserRole.SUPER_ADMIN, branchId: string | 'ALL' = 'ALL') => {
      const matched = state.employees.find((e) => e.email.toLowerCase() === email.toLowerCase());
      const resolvedRole = matched ? (role ?? matched.role) : role;
      const resolvedBranch = canSwitchAllBranches(resolvedRole)
        ? branchId
        : matched?.branchId || (branchId === 'ALL' ? state.branches[0]?.id || 'br-mum' : branchId);
      const token = createDemoJwt({ sub: email, role: resolvedRole, branchId: resolvedBranch });
      const authUser: AuthUser = {
        id: matched?.id || 'usr-admin',
        name: matched?.name || (resolvedRole === UserRole.SUPER_ADMIN ? 'Arvind Mehta (HO)' : ROLE_LABELS[resolvedRole]),
        email: email || 'admin@nutricare-erp.in',
        role: resolvedRole,
        branchId: resolvedBranch,
        employeeId: matched?.id || 'emp-1',
        designation: ROLE_LABELS[resolvedRole],
        token,
        tokenExpiresAt: new Date(Date.now() + 8 * 3600 * 1000).toISOString(),
      };
      setUser(authUser);
      saveSession(authUser);
      setSelectedBranchIdState(canSwitchAllBranches(resolvedRole) ? 'ALL' : (resolvedBranch as string));
      notify(`Signed in as ${authUser.name}`, `Role: ${ROLE_LABELS[resolvedRole]}`, 'success');
    },
    [state.employees, state.branches, notify]
  );

  const logout = useCallback(() => {
    setUser(null);
    saveSession(null);
    notify('Signed out', 'Your JWT session has been cleared.', 'info');
  }, [notify]);

  const switchRole = useCallback(
    (role: UserRole) => {
      if (!user) return;
      const newBranch = canSwitchAllBranches(role) ? selectedBranchId : state.branches[0]?.id || 'br-mum';
      const updated: AuthUser = {
        ...user,
        role,
        branchId: newBranch,
        designation: ROLE_LABELS[role],
        token: createDemoJwt({ sub: user.email, role, branchId: newBranch }),
      };
      setUser(updated);
      saveSession(updated);
      if (!canSwitchAllBranches(role)) {
        setSelectedBranchIdState(newBranch);
      }
      notify(`Role switched to ${ROLE_LABELS[role]}`, 'Navigation and permissions updated.', 'info');
    },
    [user, selectedBranchId, state.branches, notify]
  );

  const resetDemo = useCallback(() => {
    const fresh = resetAppState();
    setState(fresh);
    notify('Demo data restored', 'All ERP modules reset to initial seed state.', 'info');
  }, [notify]);

  // Org & Branch
  const updateOrganization = useCallback((org: OrganizationProfile) => {
    setState((s) => ({ ...s, organization: org }));
    notify('Organization updated', 'Head office details saved.');
  }, [notify]);

  const upsertBranch = useCallback((branch: Branch) => {
    setState((s) => {
      const exists = s.branches.some((b) => b.id === branch.id);
      return {
        ...s,
        branches: exists ? s.branches.map((b) => (b.id === branch.id ? branch : b)) : [...s.branches, branch],
      };
    });
    notify('Branch saved', branch.name);
  }, [notify]);

  const deleteBranch = useCallback((id: string) => {
    setState((s) => ({ ...s, branches: s.branches.filter((b) => b.id !== id) }));
    notify('Branch removed', undefined, 'info');
  }, [notify]);

  // Hospitals
  const upsertHospital = useCallback((hospital: HospitalCustomer) => {
    setState((s) => {
      const exists = s.hospitals.some((h) => h.id === hospital.id);
      return {
        ...s,
        hospitals: exists ? s.hospitals.map((h) => (h.id === hospital.id ? hospital : h)) : [...s.hospitals, hospital],
      };
    });
    notify('Hospital saved', hospital.name);
  }, [notify]);

  const deleteHospital = useCallback((id: string) => {
    setState((s) => ({ ...s, hospitals: s.hospitals.filter((h) => h.id !== id) }));
    notify('Hospital deleted', undefined, 'info');
  }, [notify]);

  // HRMS
  const upsertEmployee = useCallback((emp: Employee) => {
    setState((s) => {
      const exists = s.employees.some((e) => e.id === emp.id);
      return {
        ...s,
        employees: exists ? s.employees.map((e) => (e.id === emp.id ? emp : e)) : [emp, ...s.employees],
      };
    });
    notify('Employee saved', `${emp.name} (${emp.empCode})`);
  }, [notify]);

  const deleteEmployee = useCallback((id: string) => {
    setState((s) => ({ ...s, employees: s.employees.filter((e) => e.id !== id) }));
    notify('Employee removed', undefined, 'info');
  }, [notify]);

  const punchAttendance = useCallback((employeeId: string, type: 'in' | 'out') => {
    const today = todayISO();
    const nowTime = new Date().toTimeString().slice(0, 5);
    setState((s) => {
      const emp = s.employees.find((e) => e.id === employeeId);
      if (!emp) return s;
      const existing = s.attendance.find((a) => a.employeeId === employeeId && a.date === today);
      if (type === 'in') {
        const isLate = nowTime > '09:15';
        const rec: AttendanceRecord = existing
          ? { ...existing, punchIn: existing.punchIn || nowTime, status: existing.status === 'Absent' ? (isLate ? 'Late' : 'Present') : existing.status }
          : {
              id: uid('att'),
              employeeId,
              branchId: emp.branchId,
              date: today,
              punchIn: nowTime,
              punchOut: null,
              status: isLate ? 'Late' : 'Present',
              overtimeHours: 0,
              workHours: 0,
            };
        return {
          ...s,
          attendance: existing ? s.attendance.map((a) => (a.id === existing.id ? rec : a)) : [rec, ...s.attendance],
        };
      } else {
        const target = existing || {
          id: uid('att'),
          employeeId,
          branchId: emp.branchId,
          date: today,
          punchIn: '09:00',
          punchOut: null,
          status: 'Present' as const,
          overtimeHours: 0,
          workHours: 0,
        };
        const [inH, inM] = (target.punchIn || '09:00').split(':').map(Number);
        const [outH, outM] = nowTime.split(':').map(Number);
        const worked = Math.max(0, Number((((outH * 60 + outM) - (inH * 60 + inM)) / 60).toFixed(1)));
        const ot = Math.max(0, Number((worked - 8.5).toFixed(1)));
        const updated: AttendanceRecord = {
          ...target,
          punchOut: nowTime,
          workHours: worked,
          overtimeHours: ot,
          status: worked < 4.5 ? 'Half Day' : target.status === 'Absent' ? 'Present' : target.status,
        };
        return {
          ...s,
          attendance: existing ? s.attendance.map((a) => (a.id === existing.id ? updated : a)) : [updated, ...s.attendance],
        };
      }
    });
    notify(`Punch ${type === 'in' ? 'In' : 'Out'} recorded`, `Timestamp: ${nowTime}`);
  }, [notify]);

  const submitMissedPunch = useCallback((req: Omit<MissedPunchRequest, 'id' | 'status' | 'submittedAt'>) => {
    const newReq: MissedPunchRequest = {
      ...req,
      id: uid('mp'),
      status: 'Pending',
      submittedAt: new Date().toISOString(),
    };
    setState((s) => ({
      ...s,
      missedPunchRequests: [newReq, ...s.missedPunchRequests],
      notifications: [
        {
          id: uid('ntf'),
          title: 'New Missed Punch Request',
          message: `Regularization requested for ${req.date}.`,
          category: 'Attendance',
          branchId: req.branchId,
          createdAt: new Date().toISOString(),
          read: false,
          severity: 'warning',
          linkTo: '/hrms',
        },
        ...s.notifications,
      ],
    }));
    notify('Missed punch submitted', 'Sent to branch manager for approval.');
  }, [notify]);

  const reviewMissedPunch = useCallback(
    (id: string, decision: 'Approved' | 'Rejected', comment: string) => {
      const reviewer = user?.name || 'Manager';
      const now = new Date().toISOString();
      setState((s) => {
        const req = s.missedPunchRequests.find((r) => r.id === id);
        if (!req || req.status !== 'Pending') return s;

        const updatedReqs = s.missedPunchRequests.map((r) =>
          r.id === id ? { ...r, status: decision, reviewedBy: reviewer, reviewedAt: now, managerComment: comment } : r
        );

        let updatedAtt = s.attendance;
        if (decision === 'Approved') {
          const existingAtt = s.attendance.find((a) => a.employeeId === req.employeeId && a.date === req.date);
          const [inH, inM] = req.requestedPunchIn.split(':').map(Number);
          const [outH, outM] = req.requestedPunchOut.split(':').map(Number);
          const workHours = Math.max(0, Number((((outH * 60 + outM) - (inH * 60 + inM)) / 60).toFixed(1)));
          const overtimeHours = Math.max(0, Number((workHours - 8.5).toFixed(1)));

          if (existingAtt) {
            updatedAtt = s.attendance.map((a) =>
              a.id === existingAtt.id
                ? {
                    ...a,
                    punchIn: req.requestedPunchIn,
                    punchOut: req.requestedPunchOut,
                    workHours,
                    overtimeHours,
                    status: 'Present',
                    notes: `Regularized (${comment || 'Approved'})`,
                  }
                : a
            );
          } else {
            updatedAtt = [
              {
                id: uid('att'),
                employeeId: req.employeeId,
                branchId: req.branchId,
                date: req.date,
                punchIn: req.requestedPunchIn,
                punchOut: req.requestedPunchOut,
                workHours,
                overtimeHours,
                status: 'Present',
                notes: `Regularized (${comment || 'Approved'})`,
              },
              ...s.attendance,
            ];
          }
        }

        const auditEntry = {
          id: uid('aud'),
          module: 'HRMS / Missed Punch',
          entityType: 'AttendanceRecord',
          entityId: req.employeeId,
          action: `Missed Punch ${decision}`,
          performedBy: reviewer,
          timestamp: now,
          originalValue: `In: ${req.originalPunchIn || 'Missing'} | Out: ${req.originalPunchOut || 'Missing'}`,
          correctedValue:
            decision === 'Approved'
              ? `In: ${req.requestedPunchIn} | Out: ${req.requestedPunchOut}`
              : 'Unchanged (Rejected)',
          comment,
        };

        return {
          ...s,
          missedPunchRequests: updatedReqs,
          attendance: updatedAtt,
          auditLogs: [auditEntry, ...s.auditLogs],
        };
      });
      notify(
        `Missed punch ${decision.toLowerCase()}`,
        decision === 'Approved' ? 'Attendance updated & audit log preserved.' : 'Request rejected and logged.',
        decision === 'Approved' ? 'success' : 'info'
      );
    },
    [user, notify]
  );

  const addLeaveRequest = useCallback((req: Omit<LeaveRequest, 'id' | 'status'>) => {
    setState((s) => ({
      ...s,
      leaveRequests: [{ ...req, id: uid('lv'), status: 'Pending' }, ...s.leaveRequests],
    }));
    notify('Leave request submitted');
  }, [notify]);

  const reviewLeave = useCallback((id: string, decision: 'Approved' | 'Rejected') => {
    setState((s) => ({
      ...s,
      leaveRequests: s.leaveRequests.map((l) => (l.id === id ? { ...l, status: decision } : l)),
    }));
    notify(`Leave ${decision.toLowerCase()}`);
  }, [notify]);

  const addAdvance = useCallback((adv: Omit<EmployeeAdvance, 'id' | 'status' | 'remainingAmount'>) => {
    setState((s) => ({
      ...s,
      advances: [{ ...adv, id: uid('adv'), remainingAmount: adv.amount, status: 'Active' }, ...s.advances],
    }));
    notify('Advance/Loan recorded');
  }, [notify]);

  const savePayrollBatch = useCallback((records: PayrollRecord[]) => {
    setState((s) => {
      const merged = [...s.payroll];
      records.forEach((rec) => {
        const idx = merged.findIndex((p) => p.month === rec.month && p.employeeId === rec.employeeId);
        if (idx >= 0) {
          if (merged[idx].status !== 'Paid') merged[idx] = rec;
        } else {
          merged.unshift(rec);
        }
      });
      return { ...s, payroll: merged };
    });
    notify('Payroll calculated', `${records.length} employee payslips generated.`);
  }, [notify]);

  const updatePayrollStatus = useCallback((id: string, status: PayrollRecord['status'], paymentRef?: string) => {
    setState((s) => ({
      ...s,
      payroll: s.payroll.map((p) =>
        p.id === id ? { ...p, status, paidDate: status === 'Paid' ? todayISO() : p.paidDate, paymentRef: paymentRef || p.paymentRef } : p
      ),
    }));
    notify(`Payroll marked ${status}`);
  }, [notify]);

  // Patients & Diets
  const upsertPatient = useCallback((pat: Patient) => {
    setState((s) => {
      const exists = s.patients.some((p) => p.id === pat.id);
      return {
        ...s,
        patients: exists ? s.patients.map((p) => (p.id === pat.id ? pat : p)) : [pat, ...s.patients],
      };
    });
    notify('Patient saved', `${pat.name} (${pat.mrn})`);
  }, [notify]);

  const dischargePatient = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      patients: s.patients.map((p) => (p.id === id ? { ...p, status: 'Discharged', dischargeDate: todayISO() } : p)),
    }));
    notify('Patient discharged', undefined, 'info');
  }, [notify]);

  const addDietType = useCallback((dt: DietType) => {
    setState((s) => ({ ...s, dietTypes: [...s.dietTypes, dt] }));
    notify('Diet type added', dt.name);
  }, [notify]);

  const addDietOrder = useCallback((order: Omit<DietOrder, 'id' | 'orderNo'>) => {
    // Note: Creating a diet order NEVER reduces inventory stock directly.
    const orderNo = `DO-${todayISO().slice(5).replace('-', '')}-${Math.floor(100 + Math.random() * 900)}`;
    setState((s) => ({
      ...s,
      dietOrders: [{ ...order, id: uid('do'), orderNo }, ...s.dietOrders],
    }));
    notify('Diet order created', `${orderNo} queued without deducting inventory.`);
  }, [notify]);

  const updateDietOrderStatus = useCallback((id: string, status: DietOrder['status']) => {
    setState((s) => ({
      ...s,
      dietOrders: s.dietOrders.map((o) => (o.id === id ? { ...o, status } : o)),
    }));
    notify(`Diet order ${status}`);
  }, [notify]);

  const addDietChangeRequest = useCallback((req: Omit<DietChangeRequest, 'id' | 'status' | 'createdAt'>) => {
    setState((s) => ({
      ...s,
      dietChangeRequests: [{ ...req, id: uid('dcr'), status: 'Pending', createdAt: new Date().toISOString() }, ...s.dietChangeRequests],
    }));
    notify('Diet change request submitted');
  }, [notify]);

  const reviewDietChangeRequest = useCallback((id: string, decision: 'Approved' | 'Rejected') => {
    setState((s) => {
      const req = s.dietChangeRequests.find((r) => r.id === id);
      if (!req) return s;
      const newDiet = s.dietTypes.find((dt) => dt.id === req.toDietTypeId);
      return {
        ...s,
        dietChangeRequests: s.dietChangeRequests.map((r) => (r.id === id ? { ...r, status: decision } : r)),
        patients:
          decision === 'Approved' && newDiet
            ? s.patients.map((p) => (p.id === req.patientId ? { ...p, dietTypeId: newDiet.id, dietCategoryId: newDiet.categoryId } : p))
            : s.patients,
      };
    });
    notify(`Diet change ${decision.toLowerCase()}`);
  }, [notify]);

  // Kitchen & Production
  const upsertRecipe = useCallback((recipe: Recipe) => {
    setState((s) => {
      const exists = s.recipes.some((r) => r.id === recipe.id);
      return {
        ...s,
        recipes: exists ? s.recipes.map((r) => (r.id === recipe.id ? recipe : r)) : [recipe, ...s.recipes],
      };
    });
    notify('Recipe saved', `${recipe.name} (${recipe.version})`);
  }, [notify]);

  const createProductionOrder = useCallback(
    (order: Omit<ProductionOrder, 'id' | 'batchNo' | 'status' | 'qcStatus' | 'actualServings' | 'actualConsumptions' | 'wastageKg'>) => {
      const batchNo = `BTH-${order.branchId.slice(3, 6).toUpperCase()}-${Math.floor(1000 + Math.random() * 8999)}`;
      const newOrder: ProductionOrder = {
        ...order,
        id: uid('prod'),
        batchNo,
        status: 'Planned',
        qcStatus: 'Pending',
        actualServings: 0,
        wastageKg: 0,
        actualConsumptions: [],
      };
      setState((s) => ({ ...s, productionOrders: [newOrder, ...s.productionOrders] }));
      notify('Production order planned', `${batchNo} created. Reserve & issue stock before cooking.`);
    },
    [notify]
  );

  const reserveProductionMaterial = useCallback((orderId: string) => {
    setState((s) => {
      const order = s.productionOrders.find((o) => o.id === orderId);
      if (!order || order.status !== 'Planned') return s;
      const recipe = s.recipes.find((r) => r.id === order.recipeId);
      if (!recipe) return s;

      const reqs = calculateRecipeRequirements(recipe, order.plannedServings).ingredients;
      const batches = [...s.stockBatches];
      const ledger: StockLedgerEntry[] = [];

      reqs.forEach((req) => {
        let remaining = req.requiredQty;
        // FEFO order (earliest expiry first)
        const candidates = batches
          .filter((b) => b.branchId === order.branchId && b.itemId === req.itemId && b.onHandQty - b.reservedQty > 0)
          .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
        candidates.forEach((cand) => {
          if (remaining <= 0) return;
          const avail = cand.onHandQty - cand.reservedQty;
          const take = Math.min(avail, remaining);
          cand.reservedQty = Number((cand.reservedQty + take).toFixed(3));
          remaining = Number((remaining - take).toFixed(3));
          ledger.push({
            id: uid('sl'),
            date: todayISO(),
            branchId: order.branchId,
            itemId: req.itemId,
            batchNo: cand.batchNo,
            txType: 'Reservation',
            quantity: take,
            balanceAfter: cand.onHandQty,
            referenceNo: order.batchNo,
            remarks: `Reserved for ${order.plannedServings} servings (on-hand intact)`,
            performedBy: user?.name || 'System',
          });
        });
      });

      return {
        ...s,
        stockBatches: batches,
        stockLedger: [...ledger, ...s.stockLedger],
        productionOrders: s.productionOrders.map((o) => (o.id === orderId ? { ...o, status: 'Material Reserved' } : o)),
      };
    });
    notify('Raw materials reserved (FEFO)', 'On-hand stock remains unchanged until material issue.');
  }, [user, notify]);

  const issueProductionMaterial = useCallback((orderId: string) => {
    setState((s) => {
      const order = s.productionOrders.find((o) => o.id === orderId);
      if (!order || (order.status !== 'Material Reserved' && order.status !== 'Planned')) return s;
      const recipe = s.recipes.find((r) => r.id === order.recipeId);
      if (!recipe) return s;

      const reqs = calculateRecipeRequirements(recipe, order.plannedServings).ingredients;
      const batches = [...s.stockBatches];
      const ledger: StockLedgerEntry[] = [];
      const actualConsumptions: ProductionOrder['actualConsumptions'] = [];

      reqs.forEach((req) => {
        let remaining = req.requiredQty;
        const candidates = batches
          .filter((b) => b.branchId === order.branchId && b.itemId === req.itemId && b.onHandQty > 0)
          .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
        let issued = 0;
        candidates.forEach((cand) => {
          if (remaining <= 0) return;
          const take = Math.min(cand.onHandQty, remaining);
          cand.onHandQty = Number((cand.onHandQty - take).toFixed(3));
          cand.reservedQty = Math.max(0, Number((cand.reservedQty - take).toFixed(3)));
          remaining = Number((remaining - take).toFixed(3));
          issued = Number((issued + take).toFixed(3));
          ledger.push({
            id: uid('sl'),
            date: todayISO(),
            branchId: order.branchId,
            itemId: req.itemId,
            batchNo: cand.batchNo,
            txType: 'Material Issue',
            quantity: -take,
            balanceAfter: cand.onHandQty,
            referenceNo: order.batchNo,
            remarks: `Issued to kitchen for ${order.plannedServings} servings`,
            performedBy: user?.name || 'Store Keeper',
          });
        });
        actualConsumptions.push({
          itemId: req.itemId,
          plannedQty: req.requiredQty,
          actualQty: issued || req.requiredQty,
          unit: req.unit,
        });
      });

      return {
        ...s,
        stockBatches: batches,
        stockLedger: [...ledger, ...s.stockLedger],
        productionOrders: s.productionOrders.map((o) =>
          o.id === orderId ? { ...o, status: 'In Kitchen', actualConsumptions } : o
        ),
      };
    });
    notify('Material issued to kitchen', 'Inventory deducted via FEFO stock ledger transactions.');
  }, [user, notify]);

  const completeProductionOrder = useCallback(
    (orderId: string, actualServings: number, wastageKg: number, qcPassed: boolean, qcNotes: string) => {
      setState((s) => ({
        ...s,
        productionOrders: s.productionOrders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                actualServings,
                wastageKg,
                qcStatus: qcPassed ? 'Passed' : 'Rework',
                qcNotes,
                qcBy: user?.name || 'Supervisor',
                status: qcPassed ? 'Completed' : 'QC Pending',
              }
            : o
        ),
      }));
      notify(qcPassed ? 'Production batch completed & QC passed' : 'Batch flagged for rework');
    },
    [user, notify]
  );

  // Inventory
  const upsertItem = useCallback((item: InventoryItem) => {
    setState((s) => {
      const exists = s.items.some((i) => i.id === item.id);
      return { ...s, items: exists ? s.items.map((i) => (i.id === item.id ? item : i)) : [...s.items, item] };
    });
    notify('Item master saved', item.name);
  }, [notify]);

  const addStockInward = useCallback(
    (batch: Omit<StockBatch, 'id' | 'reservedQty'>, referenceNo: string, remarks: string) => {
      const newBatch: StockBatch = { ...batch, id: uid('sb'), reservedQty: 0 };
      const ledgerEntry: StockLedgerEntry = {
        id: uid('sl'),
        date: todayISO(),
        branchId: batch.branchId,
        itemId: batch.itemId,
        batchNo: batch.batchNo,
        txType: 'Inward (GRN)',
        quantity: batch.onHandQty,
        balanceAfter: batch.onHandQty,
        referenceNo,
        remarks,
        performedBy: user?.name || 'Store Keeper',
      };
      setState((s) => ({
        ...s,
        stockBatches: [newBatch, ...s.stockBatches],
        stockLedger: [ledgerEntry, ...s.stockLedger],
      }));
      notify('Stock inward recorded', `Batch ${batch.batchNo} added.`);
    },
    [user, notify]
  );

  const adjustStock = useCallback(
    (batchId: string, deltaQty: number, remarks: string) => {
      setState((s) => {
        const batch = s.stockBatches.find((b) => b.id === batchId);
        if (!batch) return s;
        const newBal = Math.max(0, Number((batch.onHandQty + deltaQty).toFixed(3)));
        const entry: StockLedgerEntry = {
          id: uid('sl'),
          date: todayISO(),
          branchId: batch.branchId,
          itemId: batch.itemId,
          batchNo: batch.batchNo,
          txType: 'Adjustment',
          quantity: deltaQty,
          balanceAfter: newBal,
          referenceNo: `ADJ-${Date.now().toString().slice(-4)}`,
          remarks,
          performedBy: user?.name || 'Store Keeper',
        };
        return {
          ...s,
          stockBatches: s.stockBatches.map((b) => (b.id === batchId ? { ...b, onHandQty: newBal } : b)),
          stockLedger: [entry, ...s.stockLedger],
        };
      });
      notify('Stock adjusted', remarks);
    },
    [user, notify]
  );

  const transferStock = useCallback(
    (batchId: string, toBranchId: string, qty: number, remarks: string) => {
      setState((s) => {
        const src = s.stockBatches.find((b) => b.id === batchId);
        if (!src || qty <= 0 || qty > src.onHandQty - src.reservedQty) return s;
        const ref = `TRF-${Date.now().toString().slice(-4)}`;
        const destWh = s.warehouses.find((w) => w.branchId === toBranchId);
        const destBatch: StockBatch = {
          id: uid('sb'),
          branchId: toBranchId,
          warehouseId: destWh?.id || src.warehouseId,
          rackBin: destWh?.racks[0] || 'A1',
          itemId: src.itemId,
          batchNo: `${src.batchNo}-T`,
          receivedDate: todayISO(),
          expiryDate: src.expiryDate,
          onHandQty: qty,
          reservedQty: 0,
          unitCost: src.unitCost,
        };
        const outBal = Number((src.onHandQty - qty).toFixed(3));
        const ledgerOut: StockLedgerEntry = {
          id: uid('sl'), date: todayISO(), branchId: src.branchId, itemId: src.itemId,
          batchNo: src.batchNo, txType: 'Transfer Out', quantity: -qty, balanceAfter: outBal,
          referenceNo: ref, remarks: `To ${toBranchId}: ${remarks}`, performedBy: user?.name || 'Store Keeper',
        };
        const ledgerIn: StockLedgerEntry = {
          id: uid('sl'), date: todayISO(), branchId: toBranchId, itemId: src.itemId,
          batchNo: destBatch.batchNo, txType: 'Transfer In', quantity: qty, balanceAfter: qty,
          referenceNo: ref, remarks: `From ${src.branchId}: ${remarks}`, performedBy: user?.name || 'Store Keeper',
        };
        return {
          ...s,
          stockBatches: [destBatch, ...s.stockBatches.map((b) => (b.id === batchId ? { ...b, onHandQty: outBal } : b))],
          stockLedger: [ledgerIn, ledgerOut, ...s.stockLedger],
        };
      });
      notify('Branch stock transfer completed');
    },
    [user, notify]
  );

  // Purchase
  const upsertVendor = useCallback((v: Vendor) => {
    setState((s) => {
      const exists = s.vendors.some((x) => x.id === v.id);
      return { ...s, vendors: exists ? s.vendors.map((x) => (x.id === v.id ? v : x)) : [v, ...s.vendors] };
    });
    notify('Vendor saved', v.name);
  }, [notify]);

  const addRequisition = useCallback((pr: Omit<PurchaseRequisition, 'id' | 'prNo' | 'status'>) => {
    const prNo = `PR-${Date.now().toString().slice(-4)}`;
    setState((s) => ({
      ...s,
      purchaseRequisitions: [{ ...pr, id: uid('pr'), prNo, status: 'Pending' }, ...s.purchaseRequisitions],
    }));
    notify('Purchase requisition created', prNo);
  }, [notify]);

  const updateRequisitionStatus = useCallback((id: string, status: PurchaseRequisition['status']) => {
    setState((s) => ({
      ...s,
      purchaseRequisitions: s.purchaseRequisitions.map((p) => (p.id === id ? { ...p, status } : p)),
    }));
    notify(`Requisition ${status}`);
  }, [notify]);

  const createPurchaseOrder = useCallback((po: Omit<PurchaseOrder, 'id' | 'poNo' | 'paidAmount' | 'status'>) => {
    const poNo = `PO-${Date.now().toString().slice(-4)}`;
    setState((s) => ({
      ...s,
      purchaseOrders: [{ ...po, id: uid('po'), poNo, paidAmount: 0, status: 'Issued' }, ...s.purchaseOrders],
    }));
    notify('Purchase order issued', poNo);
  }, [notify]);

  const receivePOGrn = useCallback((poId: string, qcStatus: 'Passed' | 'Rejected') => {
    setState((s) => {
      const po = s.purchaseOrders.find((p) => p.id === poId);
      if (!po) return s;
      const grnNo = `GRN-${Date.now().toString().slice(-4)}`;
      const wh = s.warehouses.find((w) => w.branchId === po.branchId);
      const newBatches: StockBatch[] = [];
      const newLedger: StockLedgerEntry[] = [];

      if (qcStatus === 'Passed') {
        po.items.forEach((it) => {
          const bNo = `${grnNo}-${it.itemId.slice(-3).toUpperCase()}`;
          newBatches.push({
            id: uid('sb'), branchId: po.branchId, warehouseId: wh?.id || 'wh-mum-1', rackBin: wh?.racks[0] || 'A1',
            itemId: it.itemId, batchNo: bNo, receivedDate: todayISO(),
            expiryDate: new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0],
            onHandQty: it.qty, reservedQty: 0, unitCost: it.unitRate,
          });
          newLedger.push({
            id: uid('sl'), date: todayISO(), branchId: po.branchId, itemId: it.itemId, batchNo: bNo,
            txType: 'Inward (GRN)', quantity: it.qty, balanceAfter: it.qty, referenceNo: grnNo,
            remarks: `Received against ${po.poNo}`, performedBy: user?.name || 'Store Keeper',
          });
        });
      }

      // Auto double-entry accounting (duplicate guarded by referenceKey)
      const refKey = `GRN-PO-${po.poNo}`;
      const alreadyPosted = s.journalEntries.some((j) => j.referenceKey === refKey);
      const newJE: JournalEntry[] =
        qcStatus === 'Passed' && !alreadyPosted
          ? [
              {
                id: uid('je'), voucherNo: `PV-${Date.now().toString().slice(-4)}`, voucherType: 'Purchase',
                date: todayISO(), branchId: po.branchId, referenceKey: refKey,
                narration: `Auto purchase entry for ${po.poNo} (${grnNo})`,
                lines: [
                  { accountId: 'acc-1200', debit: po.totalAmount, credit: 0 },
                  { accountId: 'acc-2000', debit: 0, credit: po.totalAmount },
                ],
                postedBy: user?.name || 'System', createdAt: new Date().toISOString(),
              },
            ]
          : [];

      return {
        ...s,
        stockBatches: [...newBatches, ...s.stockBatches],
        stockLedger: [...newLedger, ...s.stockLedger],
        journalEntries: [...newJE, ...s.journalEntries],
        purchaseOrders: s.purchaseOrders.map((p) =>
          p.id === poId
            ? {
                ...p,
                grnNo,
                qcStatus,
                status: qcStatus === 'Passed' ? 'GRN Completed' : 'Issued',
                items: p.items.map((it) => ({ ...it, receivedQty: qcStatus === 'Passed' ? it.qty : 0 })),
              }
            : p
        ),
      };
    });
    notify(qcStatus === 'Passed' ? 'GRN completed & stock added' : 'GRN rejected at QC');
  }, [user, notify]);

  const payPurchaseOrder = useCallback((poId: string, amount: number, bankAccountId: string) => {
    setState((s) => {
      const po = s.purchaseOrders.find((p) => p.id === poId);
      if (!po) return s;
      const newPaid = Math.min(po.totalAmount, po.paidAmount + amount);
      return {
        ...s,
        purchaseOrders: s.purchaseOrders.map((p) =>
          p.id === poId ? { ...p, paidAmount: newPaid, status: newPaid >= p.totalAmount ? 'Paid' : 'Invoiced' } : p
        ),
        bankAccounts: s.bankAccounts.map((b) => (b.id === bankAccountId ? { ...b, balance: b.balance - amount } : b)),
        bankTransactions: [
          {
            id: uid('bt'), bankAccountId, branchId: po.branchId, date: todayISO(), type: 'Withdrawal',
            amount: -amount, counterparty: s.vendors.find((v) => v.id === po.vendorId)?.name || 'Vendor',
            referenceNo: `PAY-${po.poNo}-${Date.now().toString().slice(-3)}`, reconciled: false, notes: `Vendor payment for ${po.poNo}`,
          },
          ...s.bankTransactions,
        ],
        journalEntries: [
          {
            id: uid('je'), voucherNo: `PV-${Date.now().toString().slice(-4)}`, voucherType: 'Payment',
            date: todayISO(), branchId: po.branchId, narration: `Vendor payment against ${po.poNo}`,
            lines: [
              { accountId: 'acc-2000', debit: amount, credit: 0 },
              { accountId: 'acc-1000', debit: 0, credit: amount },
            ],
            postedBy: user?.name || 'Accountant', createdAt: new Date().toISOString(),
          },
          ...s.journalEntries,
        ],
      };
    });
    notify('Vendor payment recorded', 'Bank balance & payable ledger updated.');
  }, [user, notify]);

  // Billing
  const addRateCard = useCallback((rc: Omit<HospitalRateCard, 'id'>) => {
    setState((s) => ({ ...s, rateCards: [{ ...rc, id: uid('rc') }, ...s.rateCards] }));
    notify('Rate card saved');
  }, [notify]);

  const createInvoice = useCallback((inv: Omit<HospitalInvoice, 'id' | 'invoiceNo' | 'collectedAmount' | 'status'>) => {
    const invoiceNo = `INV-2026-${Math.floor(100 + Math.random() * 899)}`;
    const newInv: HospitalInvoice = { ...inv, id: uid('inv'), invoiceNo, collectedAmount: 0, status: 'Issued' };
    setState((s) => ({
      ...s,
      invoices: [newInv, ...s.invoices],
      journalEntries: [
        {
          id: uid('je'), voucherNo: `SV-${Date.now().toString().slice(-4)}`, voucherType: 'Sales',
          date: inv.invoiceDate, branchId: inv.branchId, referenceKey: invoiceNo,
          narration: `Hospital invoice ${invoiceNo} (${inv.periodLabel})`,
          lines: [
            { accountId: 'acc-1100', debit: inv.totalAmount, credit: 0 },
            { accountId: 'acc-4000', debit: 0, credit: inv.subtotal },
            ...(inv.taxAmount > 0 ? [{ accountId: 'acc-2100', debit: 0, credit: inv.taxAmount }] : []),
          ],
          postedBy: user?.name || 'Accountant', createdAt: new Date().toISOString(),
        },
        ...s.journalEntries,
      ],
    }));
    notify('Invoice generated', `${invoiceNo} posted to accounts receivable.`);
  }, [user, notify]);

  const collectInvoicePayment = useCallback((invoiceId: string, amount: number, bankAccountId: string) => {
    setState((s) => {
      const inv = s.invoices.find((i) => i.id === invoiceId);
      if (!inv) return s;
      const newCol = Math.min(inv.totalAmount, inv.collectedAmount + amount);
      const hosp = s.hospitals.find((h) => h.id === inv.hospitalId);
      return {
        ...s,
        invoices: s.invoices.map((i) =>
          i.id === invoiceId ? { ...i, collectedAmount: newCol, status: newCol >= i.totalAmount ? 'Paid' : 'Partially Paid' } : i
        ),
        bankAccounts: s.bankAccounts.map((b) => (b.id === bankAccountId ? { ...b, balance: b.balance + amount } : b)),
        bankTransactions: [
          {
            id: uid('bt'), bankAccountId, branchId: inv.branchId, date: todayISO(), type: 'Deposit',
            amount, counterparty: hosp?.name || 'Hospital', referenceNo: `REC-${inv.invoiceNo}-${Date.now().toString().slice(-3)}`,
            reconciled: false, notes: `Collection against ${inv.invoiceNo}`,
          },
          ...s.bankTransactions,
        ],
        journalEntries: [
          {
            id: uid('je'), voucherNo: `RV-${Date.now().toString().slice(-4)}`, voucherType: 'Receipt',
            date: todayISO(), branchId: inv.branchId, narration: `Payment received for ${inv.invoiceNo}`,
            lines: [
              { accountId: 'acc-1000', debit: amount, credit: 0 },
              { accountId: 'acc-1100', debit: 0, credit: amount },
            ],
            postedBy: user?.name || 'Accountant', createdAt: new Date().toISOString(),
          },
          ...s.journalEntries,
        ],
      };
    });
    notify('Payment collected', 'Receipt voucher & bank ledger updated.');
  }, [user, notify]);

  // POS
  const createPosOrder = useCallback(
    (order: Omit<PosOrder, 'id' | 'receiptNo' | 'kotNo' | 'dateTime' | 'status'>): PosOrder => {
      const receiptNo = `RCP-${Date.now().toString().slice(-6)}`;
      const kotNo = `KOT-${Math.floor(100 + Math.random() * 899)}`;
      const fullOrder: PosOrder = {
        ...order,
        id: uid('pos'),
        receiptNo,
        kotNo,
        dateTime: new Date().toISOString(),
        status: 'Paid',
      };
      setState((s) => ({
        ...s,
        posOrders: [fullOrder, ...s.posOrders],
        journalEntries: [
          {
            id: uid('je'), voucherNo: `POS-${receiptNo.slice(-4)}`, voucherType: 'Sales',
            date: todayISO(), branchId: order.branchId, referenceKey: receiptNo,
            narration: `Canteen POS ${receiptNo} (${order.paymentMode})`,
            lines: [
              { accountId: order.paymentMode === 'Cash' ? 'acc-1020' : 'acc-1000', debit: order.total, credit: 0 },
              { accountId: 'acc-4100', debit: 0, credit: order.total },
            ],
            postedBy: order.operatorName, createdAt: new Date().toISOString(),
          },
          ...s.journalEntries,
        ],
      }));
      notify('POS order completed', `${receiptNo} · ${kotNo}`);
      return fullOrder;
    },
    [notify]
  );

  const refundPosOrder = useCallback((orderId: string) => {
    setState((s) => ({
      ...s,
      posOrders: s.posOrders.map((o) => (o.id === orderId ? { ...o, status: 'Refunded' } : o)),
    }));
    notify('Order refunded', undefined, 'warning');
  }, [notify]);

  const closePosShift = useCallback((branchId: string): PosShiftClose => {
    const today = todayISO();
    const orders = state.posOrders.filter((o) => o.branchId === branchId && o.dateTime.startsWith(today));
    const cashTotal = orders.filter((o) => o.paymentMode === 'Cash' && o.status === 'Paid').reduce((s, o) => s + o.total, 0);
    const upiTotal = orders.filter((o) => o.paymentMode === 'UPI' && o.status === 'Paid').reduce((s, o) => s + o.total, 0);
    const cardTotal = orders.filter((o) => o.paymentMode === 'Card' && o.status === 'Paid').reduce((s, o) => s + o.total, 0);
    const refundTotal = orders.filter((o) => o.status === 'Refunded').reduce((s, o) => s + o.total, 0);
    const closeRec: PosShiftClose = {
      id: uid('shc'),
      branchId,
      closedAt: new Date().toISOString(),
      operatorName: user?.name || 'POS Operator',
      cashTotal,
      upiTotal,
      cardTotal,
      refundTotal,
      netSales: cashTotal + upiTotal + cardTotal,
      orderCount: orders.length,
    };
    setState((s) => ({ ...s, posShiftCloses: [closeRec, ...s.posShiftCloses] }));
    notify('POS shift closed', `Net sales: ₹${closeRec.netSales.toFixed(0)}`);
    return closeRec;
  }, [state.posOrders, user, notify]);

  // Delivery
  const createDelivery = useCallback((dlv: Omit<DeliveryOrder, 'id' | 'deliveryNo' | 'qrCode' | 'status'>) => {
    const num = Math.floor(1000 + Math.random() * 8999);
    const deliveryNo = `DLV-${num}`;
    const qrCode = `QR-NC-${num}-${dlv.branchId.slice(3, 6).toUpperCase()}`;
    setState((s) => ({
      ...s,
      deliveries: [{ ...dlv, id: uid('dlv'), deliveryNo, qrCode, status: 'Planned' }, ...s.deliveries],
    }));
    notify('Delivery scheduled', `${deliveryNo} · QR ready`);
  }, [notify]);

  const updateDeliveryStatus = useCallback((id: string, status: DeliveryOrder['status'], reason?: string) => {
    setState((s) => ({
      ...s,
      deliveries: s.deliveries.map((d) =>
        d.id === id
          ? {
              ...d,
              status,
              verifiedAt: status === 'Delivered' ? new Date().toISOString() : d.verifiedAt,
              failureReason: reason || d.failureReason,
            }
          : d
      ),
    }));
    notify(`Delivery marked ${status}`);
  }, [notify]);

  // Finance & Banking
  const addAccount = useCallback((acc: AppState['accounts'][number]) => {
    setState((s) => ({ ...s, accounts: [...s.accounts, acc] }));
    notify('Account added', `${acc.code} ${acc.name}`);
  }, [notify]);

  const postJournalEntry = useCallback(
    (entry: Omit<JournalEntry, 'id' | 'voucherNo' | 'createdAt' | 'postedBy'>) => {
      const check = validateJournalBalance(entry.lines);
      if (!check.balanced) {
        return { ok: false, error: `Unbalanced entry. Debits (₹${check.totalDebit}) must equal Credits (₹${check.totalCredit}).` };
      }
      if (entry.referenceKey && state.journalEntries.some((j) => j.referenceKey === entry.referenceKey)) {
        return { ok: false, error: `Duplicate reference key "${entry.referenceKey}". Accounting entry already exists.` };
      }
      const prefix = entry.voucherType.slice(0, 2).toUpperCase();
      const voucherNo = `${prefix}-${Date.now().toString().slice(-5)}`;
      const fullEntry: JournalEntry = {
        ...entry,
        id: uid('je'),
        voucherNo,
        postedBy: user?.name || 'Accountant',
        createdAt: new Date().toISOString(),
      };
      setState((s) => ({ ...s, journalEntries: [fullEntry, ...s.journalEntries] }));
      notify('Voucher posted', `${voucherNo} · Double-entry verified.`);
      return { ok: true };
    },
    [state.journalEntries, user, notify]
  );

  const addBankAccount = useCallback((ba: Omit<BankAccount, 'id'>) => {
    setState((s) => ({ ...s, bankAccounts: [...s.bankAccounts, { ...ba, id: uid('ba') }] }));
    notify('Bank account added', ba.accountName);
  }, [notify]);

  const addBankTransaction = useCallback((tx: Omit<BankTransaction, 'id'>) => {
    setState((s) => ({
      ...s,
      bankTransactions: [{ ...tx, id: uid('bt') }, ...s.bankTransactions],
      bankAccounts: s.bankAccounts.map((b) => (b.id === tx.bankAccountId ? { ...b, balance: b.balance + tx.amount } : b)),
    }));
    notify('Bank transaction recorded', tx.referenceNo);
  }, [notify]);

  const toggleBankReconcile = useCallback((txId: string) => {
    setState((s) => ({
      ...s,
      bankTransactions: s.bankTransactions.map((t) => (t.id === txId ? { ...t, reconciled: !t.reconciled } : t)),
    }));
    notify('Reconciliation status updated');
  }, [notify]);

  // Tasks & Notifications
  const upsertTask = useCallback((task: TaskItem) => {
    setState((s) => {
      const exists = s.tasks.some((t) => t.id === task.id);
      return { ...s, tasks: exists ? s.tasks.map((t) => (t.id === task.id ? task : t)) : [task, ...s.tasks] };
    });
    notify('Task saved', task.title);
  }, [notify]);

  const addTaskComment = useCallback((taskId: string, text: string) => {
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              comments: [...t.comments, { id: uid('tc'), author: user?.name || 'User', text, createdAt: new Date().toISOString() }],
            }
          : t
      ),
    }));
    notify('Comment added');
  }, [user, notify]);

  const deleteTask = useCallback((taskId: string) => {
    setState((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== taskId) }));
    notify('Task deleted', undefined, 'info');
  }, [notify]);

  const markNotificationRead = useCallback((id: string) => {
    setState((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
    notify('All notifications marked read');
  }, [notify]);

  const deleteNotification = useCallback((id: string) => {
    setState((s) => ({ ...s, notifications: s.notifications.filter((n) => n.id !== id) }));
  }, []);

  return (
    <AppContext.Provider
      value={{
        state,
        user,
        selectedBranchId,
        setSelectedBranchId,
        globalSearch,
        setGlobalSearch,
        dateFilter,
        setDateFilter,
        toasts,
        dismissToast,
        notify,
        login,
        logout,
        switchRole,
        resetDemo,
        updateOrganization,
        upsertBranch,
        deleteBranch,
        upsertHospital,
        deleteHospital,
        upsertEmployee,
        deleteEmployee,
        punchAttendance,
        submitMissedPunch,
        reviewMissedPunch,
        addLeaveRequest,
        reviewLeave,
        addAdvance,
        savePayrollBatch,
        updatePayrollStatus,
        upsertPatient,
        dischargePatient,
        addDietType,
        addDietOrder,
        updateDietOrderStatus,
        addDietChangeRequest,
        reviewDietChangeRequest,
        upsertRecipe,
        createProductionOrder,
        reserveProductionMaterial,
        issueProductionMaterial,
        completeProductionOrder,
        upsertItem,
        addStockInward,
        adjustStock,
        transferStock,
        upsertVendor,
        addRequisition,
        updateRequisitionStatus,
        createPurchaseOrder,
        receivePOGrn,
        payPurchaseOrder,
        addRateCard,
        createInvoice,
        collectInvoicePayment,
        createPosOrder,
        refundPosOrder,
        closePosShift,
        createDelivery,
        updateDeliveryStatus,
        addAccount,
        postJournalEntry,
        addBankAccount,
        addBankTransaction,
        toggleBankReconcile,
        upsertTask,
        addTaskComment,
        deleteTask,
        markNotificationRead,
        markAllNotificationsRead,
        deleteNotification,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
