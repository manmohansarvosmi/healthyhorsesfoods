import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus,
  Pencil,
  Trash2,
  Clock,
  FileText,
  Check,
  X,
  Eye,
  Printer,
  Calculator,
  Users,
  AlertCircle,
  CalendarOff,
  Wallet,
  GanttChart,
  Building2,
  Calendar,
  IndianRupee,
  MessageSquare,
  User,
  Tag,
} from 'lucide-react';
import { ShiftTimeline } from './ShiftTimeline';
import { useApp } from '../../store/AppContext';
import { Employee, PayrollRecord, UserRole } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { Tabs } from '../../components/ui/Tabs';
import { DataTable, ColumnDef } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { StatusText } from '../../components/ui/StatusText';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Avatar } from '../../components/ui/Avatar';
import { canApproveMissedPunch, ROLE_LABELS } from '../../utils/permissions';
import { calculatePayrollBreakdown } from '../../utils/calculations';
import { currentMonthKey, formatCurrency, formatDateTime, todayISO } from '../../utils/format';

const employeeSchema = z.object({
  empCode: z.string().min(3),
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(8),
  branchId: z.string().min(1),
  departmentId: z.string().min(1),
  designationId: z.string().min(1),
  role: z.nativeEnum(UserRole),
  shiftId: z.string().min(1),
  weeklyOff: z.string().min(3),
  joinDate: z.string().min(4),
  status: z.enum(['Active', 'On Leave', 'Inactive']),
  basicSalary: z.coerce.number().min(5000),
  hra: z.coerce.number().min(0),
  allowances: z.coerce.number().min(0),
  pfApplicable: z.boolean(),
  esiApplicable: z.boolean(),
  bankAccountNo: z.string().min(5),
  ifsc: z.string().min(5),
});

type EmployeeForm = z.infer<typeof employeeSchema>;

export const HrmsPage: React.FC = () => {
  const {
    state,
    user,
    selectedBranchId,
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
  } = useApp();

  const navigate = useNavigate();
  const [tab, setTab] = useState('employees');
  const [empModal, setEmpModal] = useState(false);
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [deletingEmp, setDeletingEmp] = useState<Employee | null>(null);

  // Missed punch states
  const [mpModal, setMpModal] = useState(false);
  const [mpEmployeeId, setMpEmployeeId] = useState('');
  const [mpDate, setMpDate] = useState(todayISO());
  const [mpIn, setMpIn] = useState('09:00');
  const [mpOut, setMpOut] = useState('17:30');
  const [mpReason, setMpReason] = useState('');

  const [reviewModal, setReviewModal] = useState<{ id: string; decision: 'Approved' | 'Rejected' } | null>(null);
  const [reviewComment, setReviewComment] = useState('');

  // Leave / Advance modals
  const [leaveModal, setLeaveModal] = useState(false);
  const [lvEmpId, setLvEmpId] = useState('');
  const [lvType, setLvType] = useState<'Casual' | 'Sick' | 'Earned' | 'LWP'>('Casual');
  const [lvFrom, setLvFrom] = useState(todayISO());
  const [lvTo, setLvTo] = useState(todayISO());
  const [lvReason, setLvReason] = useState('');

  const [advModal, setAdvModal] = useState(false);
  const [advEmpId, setAdvEmpId] = useState('');
  const [advType, setAdvType] = useState<'Advance' | 'Loan'>('Advance');
  const [advAmount, setAdvAmount] = useState('10000');
  const [advDeduct, setAdvDeduct] = useState('2500');
  const [advReason, setAdvReason] = useState('');

  // Payroll states
  const [payMonth, setPayMonth] = useState(currentMonthKey());
  const [payslip, setPayslip] = useState<PayrollRecord | null>(null);

  const branchMatch = (bid: string) => selectedBranchId === 'ALL' || bid === selectedBranchId;

  const employees = useMemo(() => state.employees.filter((e) => branchMatch(e.branchId)), [state.employees, selectedBranchId]);
  const attendance = useMemo(() => state.attendance.filter((a) => branchMatch(a.branchId)), [state.attendance, selectedBranchId]);
  const missedPunches = useMemo(() => state.missedPunchRequests.filter((m) => branchMatch(m.branchId)), [state.missedPunchRequests, selectedBranchId]);
  const leaves = useMemo(() => state.leaveRequests.filter((l) => branchMatch(l.branchId)), [state.leaveRequests, selectedBranchId]);
  const advances = useMemo(() => state.advances.filter((a) => branchMatch(a.branchId)), [state.advances, selectedBranchId]);
  const payrolls = useMemo(() => state.payroll.filter((p) => branchMatch(p.branchId)), [state.payroll, selectedBranchId]);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<EmployeeForm>({
    resolver: zodResolver(employeeSchema) as never,
  });

  const openCreateEmp = () => {
    navigate('/hrms/employees/new');
  };

  const openEditEmp = (emp: Employee) => {
    navigate(`/hrms/employees/${emp.id}/edit`);
  };

  const onSaveEmp = (data: EmployeeForm) => {
    upsertEmployee({
      ...data,
      id: editingEmp?.id || `emp-${Date.now().toString(36)}`,
      documents: editingEmp?.documents || [],
    });
    setEmpModal(false);
  };

  const handleRunPayroll = () => {
    const generated: PayrollRecord[] = employees.map((emp) => {
      const empAtt = attendance.filter((a) => a.employeeId === emp.id && a.date.startsWith(payMonth));
      const otHours = empAtt.reduce((s, a) => s + a.overtimeHours, 0);
      const lwpDays = empAtt.filter((a) => a.status === 'Absent').length;
      const presentDays = Math.max(0, 26 - lwpDays);
      const activeAdv = advances
        .filter((a) => a.employeeId === emp.id && a.status === 'Active')
        .reduce((s, a) => s + Math.min(a.remainingAmount, a.monthlyDeduction), 0);
      const calc = calculatePayrollBreakdown({
        employee: emp,
        workingDays: 26,
        presentDays,
        lwpDays,
        overtimeHours: otHours,
        bonus: 0,
        incentives: emp.role === UserRole.BRANCH_HEAD ? 3000 : 500,
        advanceDeduction: activeAdv,
        otherDeductions: emp.basicSalary > 15000 ? 200 : 0,
      });
      return {
        id: `pay-${payMonth}-${emp.id}`,
        month: payMonth,
        employeeId: emp.id,
        branchId: emp.branchId,
        ...calc,
        status: 'Draft',
      };
    });
    savePayrollBatch(generated);
  };

  const empColumns: ColumnDef<Employee>[] = [
    {
      key: 'empCode',
      header: 'Code',
      sortable: true,
      render: (r) => (
        <span className="inline-flex items-center rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 font-mono text-[0.6875rem] font-semibold text-navy-700">
          {r.empCode}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Employee',
      sortable: true,
      render: (r) => (
        <button
          type="button"
          onClick={() => navigate(`/hrms/employees/${r.id}`)}
          className="flex items-center gap-3 min-w-0 text-left group"
        >
          <Avatar name={r.name} size="md" />
          <div className="min-w-0">
            <p className="font-semibold text-navy-900 group-hover:text-teal-700 text-xs sm:text-[0.8125rem] truncate leading-tight transition-colors">
              {r.name}
            </p>
            <p className="text-[0.6875rem] text-slate-500 truncate mt-0.5">{r.email}</p>
          </div>
        </button>
      ),
    },
    {
      key: 'departmentId',
      header: 'Department & Role',
      render: (r) => {
        const dept = state.departments.find((d) => d.id === r.departmentId)?.name;
        return (
          <div>
            <p className="text-xs font-medium text-navy-900">{ROLE_LABELS[r.role]}</p>
            <p className="text-[0.6875rem] text-slate-500 mt-0.5">{dept}</p>
          </div>
        );
      },
      exportValue: (r) => ROLE_LABELS[r.role],
    },
    {
      key: 'branchId',
      header: 'Branch',
      render: (r) => {
        const code = state.branches.find((b) => b.id === r.branchId)?.code || r.branchId;
        return (
          <span className="inline-flex items-center rounded-md bg-teal-50/80 px-2 py-0.5 font-mono text-[0.6875rem] font-semibold text-teal-700 border border-teal-200/60">
            {code}
          </span>
        );
      },
    },
    {
      key: 'basicSalary',
      header: 'Gross CTC',
      align: 'right',
      sortable: true,
      render: (r) => <span className="font-mono">{formatCurrency(r.basicSalary + r.hra + r.allowances)}</span>,
      exportValue: (r) => r.basicSalary + r.hra + r.allowances,
    },
    { key: 'status', header: 'Status', render: (r) => <StatusText status={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <button type="button" onClick={() => navigate(`/hrms/employees/${r.id}`)} className="rounded p-1.5 text-slate-500 hover:bg-teal-50 hover:text-teal-700" title="View full profile">
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => openEditEmp(r)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-900" title="Edit">
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => setDeletingEmp(r)} className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600" title="Delete">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const today = todayISO();
  const canApprove = user ? canApproveMissedPunch(user.role) : false;

  return (
    <div className="space-y-3.5">
      <PageHeader
        icon={<Users className="h-4 w-4 text-teal-700" />}
        title="HRMS & Payroll"
        subtitle="Employees, attendance punch register, shift timeline roster, missed punch approval, leaves, and payroll"
        actions={
          <Button variant="primary" size="sm" onClick={openCreateEmp}>
            <Plus className="h-4 w-4" />
            Add Employee
          </Button>
        }
      />

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: 'employees', label: 'Employees', count: employees.length, icon: <Users className="h-3.5 w-3.5" /> },
          { id: 'attendance', label: 'Attendance & Punch', count: attendance.filter((a) => a.date === today).length, icon: <Clock className="h-3.5 w-3.5" /> },
          { id: 'timeline', label: 'Shift Timeline', icon: <GanttChart className="h-3.5 w-3.5" /> },
          { id: 'missed-punch', label: 'Missed Punch Approval', count: missedPunches.filter((m) => m.status === 'Pending').length, icon: <AlertCircle className="h-3.5 w-3.5" /> },
          { id: 'leaves', label: 'Leaves & Advances', count: leaves.filter((l) => l.status === 'Pending').length, icon: <CalendarOff className="h-3.5 w-3.5" /> },
          { id: 'payroll', label: 'Payroll & Payslips', count: payrolls.length, icon: <Wallet className="h-3.5 w-3.5" /> },
          { id: 'masters', label: 'Depts & Shifts', icon: <Building2 className="h-3.5 w-3.5" /> },
        ]}
      />

      {/* TAB: SHIFT TIMELINE */}
      {tab === 'timeline' && <ShiftTimeline />}

      {/* TAB 1: EMPLOYEES */}
      {tab === 'employees' && (
        <DataTable
          data={employees}
          columns={empColumns}
          searchPlaceholder="Search employee name, code, or email..."
          exportFilename="employees_master"
          exportTitle="Employee Master Directory"
        />
      )}

      {/* TAB 2: ATTENDANCE & PUNCH */}
      {tab === 'attendance' && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl erp-surface px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700 shrink-0">
                <Clock className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-navy-900">Quick Shift Punch ({today})</h3>
                <p className="text-xs text-slate-500">Record live Punch In / Punch Out for employees in your branch.</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="accent" size="sm" onClick={() => punchAttendance(user?.employeeId || employees[0]?.id, 'in')}>
                <Clock className="h-3.5 w-3.5" />
                My Punch In
              </Button>
              <Button variant="outline" size="sm" onClick={() => punchAttendance(user?.employeeId || employees[0]?.id, 'out')}>
                <Clock className="h-3.5 w-3.5" />
                My Punch Out
              </Button>
            </div>
          </div>

          <DataTable
            data={attendance}
            searchPlaceholder="Search attendance date or status..."
            exportFilename="attendance_register"
            exportTitle="Attendance Register"
            columns={[
              { key: 'date', header: 'Date', sortable: true, render: (r) => <span className="font-mono text-xs text-slate-600">{r.date}</span> },
              {
                key: 'employeeId',
                header: 'Employee',
                render: (r) => {
                  const e = state.employees.find((x) => x.id === r.employeeId);
                  return (
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={e?.name || r.employeeId} size="sm" />
                      <div className="min-w-0">
                        <p className="font-semibold text-navy-900 text-xs sm:text-[0.8125rem] truncate">{e?.name || r.employeeId}</p>
                        <p className="text-[0.6875rem] font-mono text-slate-500">{e?.empCode}</p>
                      </div>
                    </div>
                  );
                },
                exportValue: (r) => state.employees.find((x) => x.id === r.employeeId)?.name || r.employeeId,
              },
              { key: 'punchIn', header: 'Punch In', render: (r) => <span className="font-mono text-xs text-navy-900">{r.punchIn || '—'}</span> },
              { key: 'punchOut', header: 'Punch Out', render: (r) => <span className="font-mono text-xs text-navy-900">{r.punchOut || '—'}</span> },
              { key: 'workHours', header: 'Work Hrs', align: 'right', render: (r) => <span className="font-mono text-xs font-medium">{r.workHours.toFixed(1)}</span> },
              { key: 'overtimeHours', header: 'OT Hrs', align: 'right', render: (r) => <span className="font-mono text-xs text-slate-600">{r.overtimeHours.toFixed(1)}</span> },
              { key: 'status', header: 'Status', render: (r) => <StatusText status={r.status} /> },
              {
                key: 'actions',
                header: 'Punch Action',
                align: 'right',
                render: (r) => {
                  if (r.date !== today) {
                    return <span className="text-xs text-slate-400">Logged</span>;
                  }
                  if (r.punchIn && r.punchOut) {
                    return <span className="text-xs font-medium text-emerald-700">Completed</span>;
                  }
                  return (
                    <div className="inline-flex items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                      <button
                        type="button"
                        onClick={() => punchAttendance(r.employeeId, 'in')}
                        disabled={Boolean(r.punchIn)}
                        className={`rounded-md px-2.5 py-1 text-[0.6875rem] font-semibold transition-colors whitespace-nowrap ${
                          r.punchIn
                            ? 'text-slate-400 cursor-not-allowed'
                            : 'bg-teal-600 text-white shadow-2xs hover:bg-teal-700'
                        }`}
                      >
                        In
                      </button>
                      <button
                        type="button"
                        onClick={() => punchAttendance(r.employeeId, 'out')}
                        className={`rounded-md px-2.5 py-1 text-[0.6875rem] font-semibold transition-colors whitespace-nowrap ${
                          r.punchIn && !r.punchOut
                            ? 'bg-navy-900 text-white shadow-2xs hover:bg-navy-800'
                            : 'text-slate-600 hover:bg-white hover:text-navy-900'
                        }`}
                      >
                        Out
                      </button>
                    </div>
                  );
                },
              },
            ]}
          />
        </div>
      )}

      {/* TAB 3: MISSED PUNCH APPROVAL + AUDIT LOG */}
      {tab === 'missed-punch' && (
        <div className="space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-sm text-slate-600">
              Manager approval automatically updates attendance and preserves original vs corrected timestamps in the audit log.
            </p>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setMpEmployeeId(employees[0]?.id || '');
                setMpDate(todayISO());
                setMpIn('05:30');
                setMpOut('14:15');
                setMpReason('');
                setMpModal(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Submit Missed Punch
            </Button>
          </div>

          <DataTable
            data={missedPunches}
            searchPlaceholder="Search reason or status..."
            exportFilename="missed_punch_requests"
            exportTitle="Missed Punch Approval Register"
            columns={[
              { key: 'date', header: 'Attendance Date', render: (r) => <span className="font-mono text-xs">{r.date}</span> },
              {
                key: 'employeeId',
                header: 'Employee',
                render: (r) => state.employees.find((e) => e.id === r.employeeId)?.name || r.employeeId,
              },
              {
                key: 'original',
                header: 'Original Punch',
                render: (r) => (
                  <span className="font-mono text-xs text-slate-500">
                    {r.originalPunchIn || 'Missing'} / {r.originalPunchOut || 'Missing'}
                  </span>
                ),
              },
              {
                key: 'requested',
                header: 'Requested Punch',
                render: (r) => (
                  <span className="font-mono text-xs font-medium text-navy-900">
                    {r.requestedPunchIn} / {r.requestedPunchOut}
                  </span>
                ),
              },
              { key: 'reason', header: 'Reason', className: 'max-w-[13.75rem] truncate' },
              { key: 'status', header: 'Status', render: (r) => <StatusText status={r.status} /> },
              {
                key: 'actions',
                header: 'Decision',
                align: 'right',
                render: (r) =>
                  r.status === 'Pending' && canApprove ? (
                    <div className="inline-flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="accent"
                        onClick={() => {
                          setReviewComment('');
                          setReviewModal({ id: r.id, decision: 'Approved' });
                        }}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setReviewComment('');
                          setReviewModal({ id: r.id, decision: 'Rejected' });
                        }}
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </Button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500">{r.managerComment || r.reviewedBy || '—'}</span>
                  ),
              },
            ]}
          />

          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-3 bg-slate-50">
              <h3 className="text-sm font-semibold text-navy-900">Attendance Correction Audit Log</h3>
              <p className="text-xs text-slate-500">Immutable record preserving original and corrected punch values.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-white text-slate-500">
                    <th className="px-4 py-2 font-semibold">Timestamp</th>
                    <th className="px-4 py-2 font-semibold">Action</th>
                    <th className="px-4 py-2 font-semibold">Original Value</th>
                    <th className="px-4 py-2 font-semibold">Corrected Value</th>
                    <th className="px-4 py-2 font-semibold">Reviewed By</th>
                    <th className="px-4 py-2 font-semibold">Comment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-4 py-2.5 font-mono whitespace-nowrap">{formatDateTime(log.timestamp)}</td>
                      <td className="px-4 py-2.5 font-medium text-navy-900">{log.action}</td>
                      <td className="px-4 py-2.5 font-mono text-red-700">{log.originalValue}</td>
                      <td className="px-4 py-2.5 font-mono text-emerald-700">{log.correctedValue}</td>
                      <td className="px-4 py-2.5">{log.performedBy}</td>
                      <td className="px-4 py-2.5 text-slate-600">{log.comment || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: LEAVES & ADVANCES */}
      {tab === 'leaves' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-navy-900">Leave Requests</h3>
              <Button size="sm" variant="outline" onClick={() => { setLvEmpId(employees[0]?.id || ''); setLeaveModal(true); }}>
                <Plus className="h-3.5 w-3.5" /> Apply Leave
              </Button>
            </div>
            <DataTable
              data={leaves}
              pageSize={6}
              columns={[
                { key: 'employeeId', header: 'Employee', render: (r) => state.employees.find((e) => e.id === r.employeeId)?.name || r.employeeId },
                { key: 'type', header: 'Type' },
                { key: 'fromDate', header: 'Dates', render: (r) => <span className="font-mono text-xs">{r.fromDate} ({r.days}d)</span> },
                { key: 'status', header: 'Status', render: (r) => <StatusText status={r.status} /> },
                {
                  key: 'actions',
                  header: 'Action',
                  align: 'right',
                  render: (r) =>
                    r.status === 'Pending' && canApprove ? (
                      <div className="inline-flex gap-1">
                        <Button size="sm" variant="accent" onClick={() => reviewLeave(r.id, 'Approved')}>Approve</Button>
                        <Button size="sm" variant="outline" onClick={() => reviewLeave(r.id, 'Rejected')}>Reject</Button>
                      </div>
                    ) : '—',
                },
              ]}
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-navy-900">Employee Advances &amp; Loans</h3>
              <Button size="sm" variant="outline" onClick={() => { setAdvEmpId(employees[0]?.id || ''); setAdvModal(true); }}>
                <Plus className="h-3.5 w-3.5" /> Issue Advance
              </Button>
            </div>
            <DataTable
              data={advances}
              pageSize={6}
              columns={[
                { key: 'employeeId', header: 'Employee', render: (r) => state.employees.find((e) => e.id === r.employeeId)?.name || r.employeeId },
                { key: 'type', header: 'Type' },
                { key: 'remainingAmount', header: 'Balance', align: 'right', render: (r) => <span className="font-mono">{formatCurrency(r.remainingAmount)}</span> },
                { key: 'monthlyDeduction', header: 'EMI / Mo', align: 'right', render: (r) => <span className="font-mono">{formatCurrency(r.monthlyDeduction)}</span> },
                { key: 'status', header: 'Status', render: (r) => <StatusText status={r.status} /> },
              ]}
            />
          </div>
        </div>
      )}

      {/* TAB 5: PAYROLL & PAYSLIPS */}
      {tab === 'payroll' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-3">
              <label htmlFor="pay-month" className="text-xs font-medium text-slate-600">Payroll Month</label>
              <input
                id="pay-month"
                type="month"
                value={payMonth}
                onChange={(e) => setPayMonth(e.target.value)}
                className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
              />
            </div>
            <Button variant="primary" size="sm" onClick={handleRunPayroll}>
              <Calculator className="h-3.5 w-3.5" />
              Calculate Monthly Payroll
            </Button>
          </div>

          <DataTable
            data={payrolls}
            searchPlaceholder="Search payroll employee or month..."
            exportFilename={`payroll_${payMonth}`}
            exportTitle={`Payroll Register (${payMonth})`}
            columns={[
              { key: 'month', header: 'Month', render: (r) => <span className="font-mono text-xs">{r.month}</span> },
              {
                key: 'employeeId',
                header: 'Employee',
                render: (r) => state.employees.find((e) => e.id === r.employeeId)?.name || r.employeeId,
              },
              { key: 'grossSalary', header: 'Gross', align: 'right', render: (r) => <span className="font-mono">{formatCurrency(r.grossSalary)}</span> },
              { key: 'totalDeductions', header: 'Deductions', align: 'right', render: (r) => <span className="font-mono text-red-700">{formatCurrency(r.totalDeductions)}</span> },
              { key: 'netSalary', header: 'Net Salary', align: 'right', render: (r) => <span className="font-mono font-semibold text-navy-900">{formatCurrency(r.netSalary)}</span> },
              { key: 'status', header: 'Status', render: (r) => <StatusText status={r.status} /> },
              {
                key: 'actions',
                header: 'Workflow',
                align: 'right',
                render: (r) => (
                  <div className="inline-flex items-center gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setPayslip(r)}>
                      <FileText className="h-3.5 w-3.5" /> Payslip
                    </Button>
                    {r.status === 'Draft' && (
                      <Button size="sm" variant="outline" onClick={() => updatePayrollStatus(r.id, 'Approved')}>
                        Approve
                      </Button>
                    )}
                    {r.status === 'Approved' && (
                      <Button
                        size="sm"
                        variant="accent"
                        onClick={() => updatePayrollStatus(r.id, 'Paid', `NEFT-${Date.now().toString().slice(-6)}`)}
                      >
                        Mark Paid
                      </Button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {/* TAB 6: DEPARTMENTS & SHIFTS */}
      {tab === 'masters' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-3 bg-slate-50 font-semibold text-sm text-navy-900">Departments</div>
            <div className="divide-y divide-slate-100">
              {state.departments.map((d) => (
                <div key={d.id} className="flex items-center justify-between px-5 py-3 text-xs">
                  <div>
                    <p className="font-medium text-navy-900">{d.name}</p>
                    <p className="text-slate-500">Head: {d.headName}</p>
                  </div>
                  <span className="font-mono text-slate-500">{d.code}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-3 bg-slate-50 font-semibold text-sm text-navy-900">Shift Schedules</div>
            <div className="divide-y divide-slate-100">
              {state.shifts.map((sh) => (
                <div key={sh.id} className="flex items-center justify-between px-5 py-3 text-xs">
                  <div>
                    <p className="font-medium text-navy-900">{sh.name}</p>
                    <p className="text-slate-500">Grace: {sh.graceMinutes} mins · Off: {sh.weeklyOff}</p>
                  </div>
                  <span className="font-mono text-slate-700">{sh.startTime}–{sh.endTime}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Employee Create/Edit Modal */}
      <Modal
        open={empModal}
        onClose={() => setEmpModal(false)}
        title={editingEmp ? `Edit Employee (${editingEmp.empCode})` : 'Add New Employee'}
        size="lg"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setEmpModal(false)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={handleSubmit(onSaveEmp)}>Save Employee</Button>
          </>
        }
      >
        <form className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Employee Code" error={errors.empCode?.message} {...register('empCode')} />
          <Input label="Full Name" error={errors.name?.message} {...register('name')} />
          <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
          <Input label="Phone" error={errors.phone?.message} {...register('phone')} />
          <Select label="Branch" options={state.branches.map((b) => ({ label: `${b.code} — ${b.name}`, value: b.id }))} {...register('branchId')} />
          <Select label="Department" options={state.departments.map((d) => ({ label: d.name, value: d.id }))} {...register('departmentId')} />
          <Select label="Designation" options={state.designations.map((d) => ({ label: d.name, value: d.id }))} {...register('designationId')} />
          <Select label="ERP Role" options={Object.values(UserRole).map((r) => ({ label: ROLE_LABELS[r], value: r }))} {...register('role')} />
          <Select label="Shift" options={state.shifts.map((s) => ({ label: s.name, value: s.id }))} {...register('shiftId')} />
          <Input label="Weekly Off" {...register('weeklyOff')} />
          <Input label="Join Date" type="date" {...register('joinDate')} />
          <Select label="Status" options={[{ label: 'Active', value: 'Active' }, { label: 'On Leave', value: 'On Leave' }, { label: 'Inactive', value: 'Inactive' }]} {...register('status')} />
          <Input label="Basic Salary (₹)" type="number" error={errors.basicSalary?.message} {...register('basicSalary')} />
          <Input label="HRA (₹)" type="number" {...register('hra')} />
          <Input label="Allowances (₹)" type="number" {...register('allowances')} />
          <Input label="Bank Account No." error={errors.bankAccountNo?.message} {...register('bankAccountNo')} />
          <Input label="IFSC Code" error={errors.ifsc?.message} {...register('ifsc')} />
          <div className="flex items-center gap-6 pt-5 text-xs">
            <label className="flex items-center gap-2"><input type="checkbox" {...register('pfApplicable')} /> PF Applicable</label>
            <label className="flex items-center gap-2"><input type="checkbox" {...register('esiApplicable')} /> ESI Applicable</label>
          </div>
        </form>
      </Modal>

      {/* Missed Punch Submit Modal */}
      <Modal
        open={mpModal}
        onClose={() => setMpModal(false)}
        title="Submit Missed Punch Request"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setMpModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                if (!mpEmployeeId || !mpReason.trim()) return;
                const emp = state.employees.find((e) => e.id === mpEmployeeId);
                const existing = state.attendance.find((a) => a.employeeId === mpEmployeeId && a.date === mpDate);
                submitMissedPunch({
                  employeeId: mpEmployeeId,
                  branchId: emp?.branchId || 'br-mum',
                  date: mpDate,
                  requestedPunchIn: mpIn,
                  requestedPunchOut: mpOut,
                  originalPunchIn: existing?.punchIn || null,
                  originalPunchOut: existing?.punchOut || null,
                  reason: mpReason,
                });
                setMpModal(false);
              }}
            >
              Submit Request
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <Select label="Employee" icon={<User className="h-3.5 w-3.5" />} value={mpEmployeeId} onChange={(e) => setMpEmployeeId(e.target.value)} options={employees.map((e) => ({ label: `${e.name} (${e.empCode})`, value: e.id }))} />
          <Input label="Attendance Date" type="date" icon={<Calendar className="h-3.5 w-3.5" />} value={mpDate} onChange={(e) => setMpDate(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Requested Punch In" type="time" icon={<Clock className="h-3.5 w-3.5" />} value={mpIn} onChange={(e) => setMpIn(e.target.value)} />
            <Input label="Requested Punch Out" type="time" icon={<Clock className="h-3.5 w-3.5" />} value={mpOut} onChange={(e) => setMpOut(e.target.value)} />
          </div>
          <Input label="Reason" icon={<MessageSquare className="h-3.5 w-3.5" />} placeholder="Explain missed biometric punch..." value={mpReason} onChange={(e) => setMpReason(e.target.value)} />
        </div>
      </Modal>

      {/* Manager Review Modal */}
      <Modal
        open={!!reviewModal}
        onClose={() => setReviewModal(null)}
        title={reviewModal?.decision === 'Approved' ? 'Approve Missed Punch' : 'Reject Missed Punch'}
        iconTone={reviewModal?.decision === 'Approved' ? 'success' : 'danger'}
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setReviewModal(null)}>Cancel</Button>
            <Button
              variant={reviewModal?.decision === 'Approved' ? 'accent' : 'danger'}
              size="sm"
              onClick={() => {
                if (reviewModal) reviewMissedPunch(reviewModal.id, reviewModal.decision, reviewComment);
                setReviewModal(null);
              }}
            >
              Confirm {reviewModal?.decision}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-slate-600">
            Both original and corrected attendance values will be stored permanently in the audit log.
          </p>
          <Input label="Manager Comments" icon={<MessageSquare className="h-3.5 w-3.5" />} placeholder="Verification notes..." value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} />
        </div>
      </Modal>

      {/* Leave Modal */}
      <Modal
        open={leaveModal}
        onClose={() => setLeaveModal(false)}
        title="Apply Employee Leave"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setLeaveModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                const emp = state.employees.find((e) => e.id === lvEmpId);
                if (!emp) return;
                const d1 = new Date(lvFrom);
                const d2 = new Date(lvTo);
                const days = Math.max(1, Math.round((d2.getTime() - d1.getTime()) / 86400000) + 1);
                addLeaveRequest({ employeeId: emp.id, branchId: emp.branchId, type: lvType, fromDate: lvFrom, toDate: lvTo, days, reason: lvReason || 'Personal' });
                setLeaveModal(false);
              }}
            >
              Submit Leave
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <Select label="Employee" icon={<User className="h-3.5 w-3.5" />} value={lvEmpId} onChange={(e) => setLvEmpId(e.target.value)} options={employees.map((e) => ({ label: e.name, value: e.id }))} />
          <Select label="Leave Type" icon={<Tag className="h-3.5 w-3.5" />} value={lvType} onChange={(e) => setLvType(e.target.value as 'Casual')} options={['Casual', 'Sick', 'Earned', 'LWP'].map((v) => ({ label: v, value: v }))} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="From" type="date" icon={<Calendar className="h-3.5 w-3.5" />} value={lvFrom} onChange={(e) => setLvFrom(e.target.value)} />
            <Input label="To" type="date" icon={<Calendar className="h-3.5 w-3.5" />} value={lvTo} onChange={(e) => setLvTo(e.target.value)} />
          </div>
          <Input label="Reason" icon={<MessageSquare className="h-3.5 w-3.5" />} placeholder="Reason for leave..." value={lvReason} onChange={(e) => setLvReason(e.target.value)} />
        </div>
      </Modal>

      {/* Advance Modal */}
      <Modal
        open={advModal}
        onClose={() => setAdvModal(false)}
        title="Record Employee Advance / Loan"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setAdvModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                const emp = state.employees.find((e) => e.id === advEmpId);
                if (!emp) return;
                addAdvance({
                  employeeId: emp.id,
                  branchId: emp.branchId,
                  type: advType,
                  amount: Number(advAmount) || 0,
                  monthlyDeduction: Number(advDeduct) || 0,
                  issuedDate: todayISO(),
                  reason: advReason || 'Staff advance',
                });
                setAdvModal(false);
              }}
            >
              Record Advance
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <Select label="Employee" icon={<User className="h-3.5 w-3.5" />} value={advEmpId} onChange={(e) => setAdvEmpId(e.target.value)} options={employees.map((e) => ({ label: e.name, value: e.id }))} />
          <Select label="Type" icon={<Tag className="h-3.5 w-3.5" />} value={advType} onChange={(e) => setAdvType(e.target.value as 'Advance')} options={[{ label: 'Advance', value: 'Advance' }, { label: 'Loan', value: 'Loan' }]} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Amount (₹)" type="number" icon={<IndianRupee className="h-3.5 w-3.5" />} value={advAmount} onChange={(e) => setAdvAmount(e.target.value)} />
            <Input label="Monthly Deduction (₹)" type="number" icon={<IndianRupee className="h-3.5 w-3.5" />} value={advDeduct} onChange={(e) => setAdvDeduct(e.target.value)} />
          </div>
          <Input label="Reason" icon={<MessageSquare className="h-3.5 w-3.5" />} placeholder="Purpose of advance..." value={advReason} onChange={(e) => setAdvReason(e.target.value)} />
        </div>
      </Modal>

      {/* Printable Payslip Modal */}
      <Modal
        open={!!payslip}
        onClose={() => setPayslip(null)}
        title="Employee Payslip"
        subtitle={payslip ? `Pay Period: ${payslip.month}` : ''}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" /> Print Payslip
            </Button>
            <Button variant="primary" size="sm" onClick={() => setPayslip(null)}>Close</Button>
          </>
        }
      >
        {payslip && (() => {
          const emp = state.employees.find((e) => e.id === payslip.employeeId);
          return (
            <div className="space-y-4 text-xs">
              <div className="flex justify-between border-b border-slate-200 pb-3">
                <div>
                  <p className="font-display text-sm font-semibold text-navy-900">{state.organization.name}</p>
                  <p className="text-slate-500">{emp?.name} · {emp?.empCode}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-medium">Month: {payslip.month}</p>
                  <p className="text-slate-500">Present: {payslip.presentDays}/{payslip.workingDays} · LWP: {payslip.lwpDays}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <p className="font-semibold text-navy-900 border-b border-slate-100 pb-1">Earnings</p>
                  <div className="flex justify-between"><span>Basic Salary</span><span className="font-mono">{formatCurrency(payslip.basicSalary)}</span></div>
                  <div className="flex justify-between"><span>HRA</span><span className="font-mono">{formatCurrency(payslip.hra)}</span></div>
                  <div className="flex justify-between"><span>Allowances</span><span className="font-mono">{formatCurrency(payslip.allowances)}</span></div>
                  <div className="flex justify-between"><span>Overtime ({payslip.overtimeHours}h)</span><span className="font-mono">{formatCurrency(payslip.overtimePay)}</span></div>
                  <div className="flex justify-between"><span>Bonus &amp; Incentives</span><span className="font-mono">{formatCurrency(payslip.bonus + payslip.incentives)}</span></div>
                  <div className="flex justify-between font-semibold border-t border-slate-200 pt-1"><span>Gross Earnings</span><span className="font-mono">{formatCurrency(payslip.grossSalary)}</span></div>
                </div>
                <div className="space-y-1.5">
                  <p className="font-semibold text-navy-900 border-b border-slate-100 pb-1">Deductions</p>
                  <div className="flex justify-between"><span>Provident Fund (PF)</span><span className="font-mono">{formatCurrency(payslip.pfDeduction)}</span></div>
                  <div className="flex justify-between"><span>ESI</span><span className="font-mono">{formatCurrency(payslip.esiDeduction)}</span></div>
                  <div className="flex justify-between"><span>Leave Without Pay</span><span className="font-mono">{formatCurrency(payslip.lwpDeduction)}</span></div>
                  <div className="flex justify-between"><span>Advance Recovery</span><span className="font-mono">{formatCurrency(payslip.advanceDeduction)}</span></div>
                  <div className="flex justify-between"><span>Other / PT</span><span className="font-mono">{formatCurrency(payslip.otherDeductions)}</span></div>
                  <div className="flex justify-between font-semibold border-t border-slate-200 pt-1 text-red-700"><span>Total Deductions</span><span className="font-mono">{formatCurrency(payslip.totalDeductions)}</span></div>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-md bg-navy-900 text-white px-4 py-3">
                <span className="font-medium">Net Salary Payable</span>
                <span className="font-mono text-base font-semibold">{formatCurrency(payslip.netSalary)}</span>
              </div>
              {payslip.paymentRef && <p className="text-right text-slate-500 font-mono">Payment Ref: {payslip.paymentRef}</p>}
            </div>
          );
        })()}
      </Modal>

      <ConfirmDialog
        open={!!deletingEmp}
        onClose={() => setDeletingEmp(null)}
        onConfirm={() => deletingEmp && deleteEmployee(deletingEmp.id)}
        title="Delete Employee"
        description={`Remove ${deletingEmp?.name} (${deletingEmp?.empCode}) from active roster?`}
        confirmLabel="Remove"
      />
    </div>
  );
};
