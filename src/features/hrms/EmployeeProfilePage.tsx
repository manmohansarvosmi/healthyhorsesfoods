import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Building2,
  Calendar,
  CalendarOff,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  FileBadge2,
  FileCheck2,
  FileText,
  GitBranch,
  HeartPulse,
  IndianRupee,
  Landmark,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Printer,
  ShieldCheck,
  Trash2,
  User,
  Wallet,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { EmployeeDocument, PayrollRecord } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { StatusText } from '../../components/ui/StatusText';
import { Tabs } from '../../components/ui/Tabs';
import { DataTable } from '../../components/ui/DataTable';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ROLE_LABELS } from '../../utils/permissions';
import { formatCurrency, todayISO } from '../../utils/format';

const DOC_TYPES: EmployeeDocument['type'][] = [
  'ID Proof',
  'Contract',
  'Food Safety Cert',
  'Medical Fitness',
  'Bank Proof',
];

function getTenureLabel(joinDate: string): string {
  const start = new Date(joinDate);
  if (Number.isNaN(start.getTime())) return '—';
  const now = new Date();
  let months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
  if (months < 0) return 'Upcoming';
  if (months < 1) return 'Less than 1 mo';
  const years = Math.floor(months / 12);
  months %= 12;
  if (years === 0) return `${months} mo${months > 1 ? 's' : ''}`;
  if (months === 0) return `${years} yr${years > 1 ? 's' : ''}`;
  return `${years} yr ${months} mo`;
}

function getDocMeta(type: EmployeeDocument['type']) {
  switch (type) {
    case 'ID Proof':
      return { icon: FileBadge2, tone: 'bg-teal-50 text-teal-700 border-teal-100' };
    case 'Contract':
      return { icon: FileText, tone: 'bg-sky-50 text-sky-700 border-sky-100' };
    case 'Food Safety Cert':
      return { icon: ShieldCheck, tone: 'bg-emerald-50 text-emerald-700 border-emerald-100' };
    case 'Medical Fitness':
      return { icon: HeartPulse, tone: 'bg-rose-50 text-rose-700 border-rose-100' };
    case 'Bank Proof':
      return { icon: Landmark, tone: 'bg-amber-50 text-amber-700 border-amber-100' };
    default:
      return { icon: FileCheck2, tone: 'bg-slate-50 text-slate-600 border-slate-200' };
  }
}

export const EmployeeProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { state, punchAttendance, upsertEmployee, deleteEmployee } = useApp();

  const [tab, setTab] = useState('overview');
  const [showAccount, setShowAccount] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [payslip, setPayslip] = useState<PayrollRecord | null>(null);
  const [docModal, setDocModal] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState<EmployeeDocument['type']>('ID Proof');
  const [docRef, setDocRef] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const employee = useMemo(
    () => state.employees.find((e) => e.id === id) || null,
    [state.employees, id]
  );

  const branch = employee ? state.branches.find((b) => b.id === employee.branchId) : null;
  const dept = employee ? state.departments.find((d) => d.id === employee.departmentId) : null;
  const desig = employee ? state.designations.find((d) => d.id === employee.designationId) : null;
  const shift = employee ? state.shifts.find((s) => s.id === employee.shiftId) : null;

  const empAttendance = useMemo(
    () =>
      employee
        ? [...state.attendance]
            .filter((a) => a.employeeId === employee.id)
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [state.attendance, employee]
  );

  const empMissed = useMemo(
    () =>
      employee
        ? state.missedPunchRequests.filter((m) => m.employeeId === employee.id)
        : [],
    [state.missedPunchRequests, employee]
  );

  const empLeaves = useMemo(
    () => (employee ? state.leaveRequests.filter((l) => l.employeeId === employee.id) : []),
    [state.leaveRequests, employee]
  );

  const empAdvances = useMemo(
    () => (employee ? state.advances.filter((a) => a.employeeId === employee.id) : []),
    [state.advances, employee]
  );

  const empPayrolls = useMemo(
    () =>
      employee
        ? [...state.payroll]
            .filter((p) => p.employeeId === employee.id)
            .sort((a, b) => b.month.localeCompare(a.month))
        : [],
    [state.payroll, employee]
  );

  if (!employee) {
    return (
      <div className="space-y-4">
        <PageHeader
          icon={<User className="h-4 w-4 text-teal-700" />}
          title="Employee Not Found"
          subtitle="This employee record may have been removed or the link is invalid."
          actions={
            <Button variant="outline" size="sm" onClick={() => navigate('/hrms')}>
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to HRMS
            </Button>
          }
        />
        <div className="rounded-xl erp-surface p-10 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
            <User className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-navy-900">Unable to load employee profile</p>
          <p className="text-xs text-slate-500">Return to the employee directory to pick another staff member.</p>
          <Button variant="primary" size="sm" onClick={() => navigate('/hrms')}>
            Go to Employee Directory
          </Button>
        </div>
      </div>
    );
  }

  const today = todayISO();
  const todayAtt = empAttendance.find((a) => a.date === today);

  const grossSalary = employee.basicSalary + employee.hra + employee.allowances;
  const pfDeduction = employee.pfApplicable ? Math.min(1800, Math.round(employee.basicSalary * 0.12)) : 0;
  const esiDeduction = employee.esiApplicable && grossSalary <= 21000 ? Math.round(grossSalary * 0.0075) : 0;
  const netEstimated = Math.max(0, grossSalary - pfDeduction - esiDeduction);

  const basicPct = grossSalary > 0 ? Math.round((employee.basicSalary / grossSalary) * 100) : 0;
  const hraPct = grossSalary > 0 ? Math.round((employee.hra / grossSalary) * 100) : 0;
  const allowPct = Math.max(0, 100 - basicPct - hraPct);

  const presentCount = empAttendance.filter(
    (a) => a.status === 'Present' || a.status === 'Late' || a.status === 'Half Day'
  ).length;
  const totalOt = empAttendance.reduce((sum, a) => sum + a.overtimeHours, 0);
  const pendingLeaves = empLeaves.filter((l) => l.status === 'Pending').length;
  const activeAdvanceBalance = empAdvances
    .filter((a) => a.status === 'Active')
    .reduce((sum, a) => sum + a.remainingAmount, 0);

  const maskedAccount =
    employee.bankAccountNo.length > 4
      ? `${'•'.repeat(Math.max(4, employee.bankAccountNo.length - 4))}${employee.bankAccountNo.slice(-4)}`
      : employee.bankAccountNo;

  const copyValue = (key: string, text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
  };

  const handleAddDocument = () => {
    if (!docTitle.trim() || !docRef.trim()) return;
    const newDoc: EmployeeDocument = {
      id: `doc-${Date.now().toString(36)}`,
      title: docTitle.trim(),
      type: docType,
      referenceNo: docRef.trim().toUpperCase(),
      uploadedDate: todayISO(),
    };
    upsertEmployee({
      ...employee,
      documents: [...employee.documents, newDoc],
    });
    setDocTitle('');
    setDocRef('');
    setDocType('ID Proof');
    setDocModal(false);
  };

  const handleDeleteDocument = (docId: string) => {
    upsertEmployee({
      ...employee,
      documents: employee.documents.filter((d) => d.id !== docId),
    });
  };

  const latestPayroll = empPayrolls[0] || null;

  return (
    <div className="space-y-3.5">
      <PageHeader
        icon={<User className="h-4 w-4 text-teal-700" />}
        title="Employee Profile"
        subtitle={`${employee.empCode} · ${ROLE_LABELS[employee.role]} · ${branch?.name || employee.branchId}`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => navigate('/hrms')}>
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to HRMS
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              Print Profile
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigate(`/hrms/employees/${employee.id}/edit`)}>
              <Pencil className="h-3.5 w-3.5" />
              Edit Employee
            </Button>
          </>
        }
      />

      {/* HERO PROFILE BANNER */}
      <section className="rounded-xl erp-surface overflow-hidden">
        <div className="bg-gradient-to-r from-teal-50/80 via-white to-[#faf6fa] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
            <Avatar
              name={employee.name}
              size="lg"
              className="h-16 w-16 text-xl ring-2 ring-teal-200/90 shadow-sm"
            />
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg sm:text-xl font-bold text-navy-900 tracking-tight truncate">
                  {employee.name}
                </h2>
                <span className="inline-flex items-center rounded-md border border-slate-200/90 bg-white px-2 py-0.5 font-mono text-[0.6875rem] font-semibold text-navy-700 shadow-2xs">
                  {employee.empCode}
                </span>
                <span className="inline-flex items-center rounded-md border border-teal-200/80 bg-teal-50 px-2 py-0.5 font-mono text-[0.6875rem] font-semibold text-teal-700">
                  {branch?.code || employee.branchId}
                </span>
                <StatusText status={employee.status} className="ml-1" />
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium text-navy-800">
                  <BadgeCheck className="h-3.5 w-3.5 text-teal-600" />
                  {desig?.name || ROLE_LABELS[employee.role]}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                  {dept?.name || 'Department'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {shift ? `${shift.name} (${shift.startTime}–${shift.endTime})` : 'Unassigned Shift'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => copyValue('email', employee.email)}
                  className="inline-flex items-center gap-1.5 hover:text-teal-700 transition-colors"
                  title="Click to copy email"
                >
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  <span>{employee.email}</span>
                  {copiedKey === 'email' ? (
                    <Check className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <Copy className="h-3 w-3 opacity-50" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => copyValue('phone', employee.phone)}
                  className="inline-flex items-center gap-1.5 font-mono hover:text-teal-700 transition-colors"
                  title="Click to copy phone"
                >
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  <span>{employee.phone}</span>
                  {copiedKey === 'phone' ? (
                    <Check className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <Copy className="h-3 w-3 opacity-50" />
                  )}
                </button>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  Joined <span className="font-mono text-navy-800">{employee.joinDate}</span> ({getTenureLabel(employee.joinDate)})
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 lg:border-l lg:border-slate-200/80 lg:pl-4">
            <Button
              variant="accent"
              size="sm"
              disabled={Boolean(todayAtt?.punchIn)}
              onClick={() => punchAttendance(employee.id, 'in')}
            >
              <Clock className="h-3.5 w-3.5" />
              {todayAtt?.punchIn ? `In: ${todayAtt.punchIn}` : 'Punch In'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={Boolean(todayAtt?.punchOut)}
              onClick={() => punchAttendance(employee.id, 'out')}
            >
              <Clock className="h-3.5 w-3.5" />
              {todayAtt?.punchOut ? `Out: ${todayAtt.punchOut}` : 'Punch Out'}
            </Button>
            {latestPayroll && (
              <Button variant="outline" size="sm" onClick={() => setPayslip(latestPayroll)}>
                <FileText className="h-3.5 w-3.5" />
                Latest Payslip
              </Button>
            )}
          </div>
        </div>

        {/* 4-COLUMN KPI SUMMARY STRIP */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200/80 border-t border-slate-200/80 bg-white">
          <div className="p-3.5 sm:p-4 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[0.6875rem] font-medium text-slate-500">Monthly Gross CTC</p>
              <p className="font-mono text-base sm:text-lg font-bold text-navy-900 tabular-nums mt-0.5">
                {formatCurrency(grossSalary)}
              </p>
              <p className="text-[0.6875rem] text-slate-500 mt-0.5">
                {employee.pfApplicable ? 'PF On' : 'PF Off'} · {employee.esiApplicable ? 'ESI On' : 'ESI Off'}
              </p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-700 border border-navy-100">
              <IndianRupee className="h-4 w-4" />
            </span>
          </div>

          <div className="p-3.5 sm:p-4 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[0.6875rem] font-medium text-slate-500">Est. Net Take-Home</p>
              <p className="font-mono text-base sm:text-lg font-bold text-teal-700 tabular-nums mt-0.5">
                {formatCurrency(netEstimated)}
              </p>
              <p className="text-[0.6875rem] text-slate-500 mt-0.5 font-mono">
                Ded. −{formatCurrency(pfDeduction + esiDeduction)}/mo
              </p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 border border-teal-100">
              <Wallet className="h-4 w-4" />
            </span>
          </div>

          <div className="p-3.5 sm:p-4 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[0.6875rem] font-medium text-slate-500">Attendance Logged</p>
              <p className="font-mono text-base sm:text-lg font-bold text-navy-900 tabular-nums mt-0.5">
                {presentCount} <span className="text-xs font-medium text-slate-400">/ {empAttendance.length} days</span>
              </p>
              <p className="text-[0.6875rem] text-emerald-700 font-medium mt-0.5">
                {totalOt.toFixed(1)} hrs overtime
              </p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>

          <div className="p-3.5 sm:p-4 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[0.6875rem] font-medium text-slate-500">Leaves &amp; Advances</p>
              <p className="font-mono text-base sm:text-lg font-bold text-navy-900 tabular-nums mt-0.5">
                {formatCurrency(activeAdvanceBalance)}
              </p>
              <p className="text-[0.6875rem] text-slate-500 mt-0.5">
                {pendingLeaves} pending leave{pendingLeaves === 1 ? '' : 's'} · {employee.documents.length} doc{employee.documents.length === 1 ? '' : 's'}
              </p>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700 border border-amber-100">
              <Landmark className="h-4 w-4" />
            </span>
          </div>
        </div>
      </section>

      {/* SECTION TABS */}
      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: 'overview', label: 'Overview', icon: <User className="h-3.5 w-3.5" /> },
          { id: 'attendance', label: 'Attendance & Punches', count: empAttendance.length, icon: <Clock className="h-3.5 w-3.5" /> },
          { id: 'leaves', label: 'Leaves & Advances', count: empLeaves.length + empAdvances.length, icon: <CalendarOff className="h-3.5 w-3.5" /> },
          { id: 'payroll', label: 'Payroll & Payslips', count: empPayrolls.length, icon: <Wallet className="h-3.5 w-3.5" /> },
          { id: 'documents', label: 'Documents & KYC', count: employee.documents.length, icon: <FileBadge2 className="h-3.5 w-3.5" /> },
        ]}
      />

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Left 7 cols */}
          <div className="xl:col-span-7 space-y-3.5">
            {/* Personal & Contact Card */}
            <section className="rounded-xl erp-surface overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50/70 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-navy-50 text-navy-700 border border-navy-100">
                    <User className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-navy-900">Personal &amp; Contact Information</h3>
                    <p className="text-[0.6875rem] text-slate-500">Identity, work email, contact phone, and employment timeline</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => navigate(`/hrms/employees/${employee.id}/edit`)}>
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Button>
              </div>
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="text-[0.6875rem] text-slate-500">Employee Code</p>
                  <p className="font-mono font-semibold text-navy-900 mt-1">{employee.empCode}</p>
                </div>
                <div>
                  <p className="text-[0.6875rem] text-slate-500">Full Name</p>
                  <p className="font-semibold text-navy-900 mt-1">{employee.name}</p>
                </div>
                <div>
                  <p className="text-[0.6875rem] text-slate-500">Status</p>
                  <div className="mt-1"><StatusText status={employee.status} /></div>
                </div>
                <div>
                  <p className="text-[0.6875rem] text-slate-500">Official Email</p>
                  <p className="font-medium text-navy-900 mt-1 break-all">{employee.email}</p>
                </div>
                <div>
                  <p className="text-[0.6875rem] text-slate-500">Mobile Number</p>
                  <p className="font-mono font-medium text-navy-900 mt-1">{employee.phone}</p>
                </div>
                <div>
                  <p className="text-[0.6875rem] text-slate-500">Date of Joining</p>
                  <p className="font-mono font-medium text-navy-900 mt-1">
                    {employee.joinDate} <span className="font-sans text-slate-500">({getTenureLabel(employee.joinDate)})</span>
                  </p>
                </div>
              </div>
            </section>

            {/* Organization & Shift Card */}
            <section className="rounded-xl erp-surface overflow-hidden">
              <div className="flex items-center gap-2.5 border-b border-slate-200/80 bg-slate-50/70 px-4 py-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-700 border border-teal-100">
                  <Building2 className="h-3.5 w-3.5" />
                </span>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-navy-900">Organization, Role &amp; Shift Roster</h3>
                  <p className="text-[0.6875rem] text-slate-500">Serving branch location, department head, and daily duty schedule</p>
                </div>
              </div>
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="text-[0.6875rem] text-slate-500 inline-flex items-center gap-1"><GitBranch className="h-3 w-3" /> Branch</p>
                  <p className="font-semibold text-navy-900 mt-1">{branch ? `${branch.code} — ${branch.name}` : employee.branchId}</p>
                  {branch && <p className="text-[0.6875rem] text-slate-500 mt-0.5 inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{branch.city}, {branch.state}</p>}
                </div>
                <div>
                  <p className="text-[0.6875rem] text-slate-500 inline-flex items-center gap-1"><Briefcase className="h-3 w-3" /> Department</p>
                  <p className="font-semibold text-navy-900 mt-1">{dept?.name || '—'}</p>
                  {dept && <p className="text-[0.6875rem] text-slate-500 mt-0.5">Head: {dept.headName}</p>}
                </div>
                <div>
                  <p className="text-[0.6875rem] text-slate-500 inline-flex items-center gap-1"><BadgeCheck className="h-3 w-3" /> Designation</p>
                  <p className="font-semibold text-navy-900 mt-1">{desig?.name || '—'}</p>
                  {desig && <p className="text-[0.6875rem] text-slate-500 mt-0.5 font-mono">Grade: {desig.grade}</p>}
                </div>
                <div>
                  <p className="text-[0.6875rem] text-slate-500 inline-flex items-center gap-1"><ShieldCheck className="h-3 w-3" /> ERP Access Role</p>
                  <p className="font-semibold text-teal-700 mt-1">{ROLE_LABELS[employee.role]}</p>
                </div>
                <div>
                  <p className="text-[0.6875rem] text-slate-500 inline-flex items-center gap-1"><Clock className="h-3 w-3" /> Assigned Shift</p>
                  <p className="font-semibold text-navy-900 mt-1">{shift?.name || '—'}</p>
                  {shift && <p className="text-[0.6875rem] text-slate-500 mt-0.5 font-mono">{shift.startTime}–{shift.endTime} · Grace {shift.graceMinutes}m</p>}
                </div>
                <div>
                  <p className="text-[0.6875rem] text-slate-500 inline-flex items-center gap-1"><CalendarOff className="h-3 w-3" /> Weekly Off</p>
                  <p className="font-semibold text-navy-900 mt-1">{employee.weeklyOff}</p>
                </div>
              </div>
            </section>

            {/* Uploaded Documents Preview */}
            <section className="rounded-xl erp-surface overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50/70 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">
                    <FileBadge2 className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-navy-900">KYC &amp; Compliance Documents</h3>
                    <p className="text-[0.6875rem] text-slate-500">{employee.documents.length} verified record{employee.documents.length === 1 ? '' : 's'} on file</p>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={() => setDocModal(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Document
                </Button>
              </div>
              <div className="p-4">
                {employee.documents.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3 text-center">No documents uploaded yet. Click &ldquo;Add Document&rdquo; to attach ID or certificates.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {employee.documents.map((doc) => {
                      const meta = getDocMeta(doc.type);
                      const Icon = meta.icon;
                      return (
                        <div
                          key={doc.id}
                          className="flex items-center gap-3 rounded-lg border border-slate-200/80 bg-white px-3 py-2.5 hover:border-teal-200 transition-colors"
                        >
                          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${meta.tone}`}>
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-navy-900 truncate">{doc.title}</p>
                            <p className="text-[0.6875rem] text-slate-500 truncate">
                              {doc.type} · <span className="font-mono">{doc.referenceNo}</span>
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Right 5 cols */}
          <div className="xl:col-span-5 space-y-3.5">
            {/* Compensation Breakdown Card */}
            <section className="rounded-xl erp-surface overflow-hidden">
              <div className="flex items-center gap-2.5 border-b border-slate-200/80 bg-slate-50/70 px-4 py-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">
                  <Wallet className="h-3.5 w-3.5" />
                </span>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-navy-900">Compensation &amp; Statutory Breakdown</h3>
                  <p className="text-[0.6875rem] text-slate-500">Monthly earnings structure &amp; automatic deductions</p>
                </div>
              </div>
              <div className="p-4 space-y-3.5 text-xs">
                {/* Visual composition bar */}
                <div className="space-y-1.5">
                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="bg-navy-900 h-full" style={{ width: `${basicPct}%` }} title={`Basic ${basicPct}%`} />
                    <div className="bg-teal-600 h-full" style={{ width: `${hraPct}%` }} title={`HRA ${hraPct}%`} />
                    <div className="bg-amber-500 h-full" style={{ width: `${allowPct}%` }} title={`Allowances ${allowPct}%`} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[0.6875rem] text-slate-500">
                    <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-navy-900" /> Basic ({basicPct}%)</span>
                    <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-teal-600" /> HRA ({hraPct}%)</span>
                    <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-500" /> Allowances ({allowPct}%)</span>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Basic Salary</span>
                    <span className="font-mono font-medium text-navy-900 tabular-nums">{formatCurrency(employee.basicSalary)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">House Rent Allowance (HRA)</span>
                    <span className="font-mono font-medium text-navy-900 tabular-nums">{formatCurrency(employee.hra)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Special Allowances</span>
                    <span className="font-mono font-medium text-navy-900 tabular-nums">{formatCurrency(employee.allowances)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-2 font-semibold text-navy-900">
                    <span>Gross Monthly Salary</span>
                    <span className="font-mono tabular-nums">{formatCurrency(grossSalary)}</span>
                  </div>
                </div>

                <div className="space-y-2 rounded-lg bg-slate-50 border border-slate-200/70 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 inline-flex items-center gap-1.5">
                      Provident Fund (PF)
                      {employee.pfApplicable ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-slate-300" />
                      )}
                    </span>
                    <span className="font-mono text-red-600 tabular-nums">
                      {employee.pfApplicable ? `−${formatCurrency(pfDeduction)}` : 'Not Applicable'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 inline-flex items-center gap-1.5">
                      ESI Contribution
                      {employee.esiApplicable ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-slate-300" />
                      )}
                    </span>
                    <span className="font-mono text-red-600 tabular-nums">
                      {employee.esiApplicable ? `−${formatCurrency(esiDeduction)}` : 'Not Applicable'}
                    </span>
                  </div>
                </div>

                <div className="flex items-baseline justify-between rounded-lg bg-teal-50 border border-teal-200/80 px-3.5 py-2.5">
                  <div>
                    <p className="text-xs font-bold text-teal-900">Est. Net Take-Home</p>
                    <p className="text-[0.625rem] text-teal-700/80">Annual CTC approx. {formatCurrency(grossSalary * 12)}</p>
                  </div>
                  <span className="font-mono text-base font-bold text-teal-800 tabular-nums">
                    {formatCurrency(netEstimated)}
                  </span>
                </div>
              </div>
            </section>

            {/* Bank & Payout Card */}
            <section className="rounded-xl erp-surface overflow-hidden">
              <div className="flex items-center gap-2.5 border-b border-slate-200/80 bg-slate-50/70 px-4 py-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-700 border border-amber-100">
                  <Landmark className="h-3.5 w-3.5" />
                </span>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-navy-900">Bank &amp; Payroll Payout Account</h3>
                  <p className="text-[0.6875rem] text-slate-500">Direct NEFT/IMPS salary transfer details</p>
                </div>
              </div>
              <div className="p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/50 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[0.6875rem] text-slate-500 inline-flex items-center gap-1"><CreditCard className="h-3 w-3" /> Account Number</p>
                    <p className="font-mono text-sm font-semibold text-navy-900 mt-0.5 tracking-wide">
                      {showAccount ? employee.bankAccountNo : maskedAccount}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowAccount((s) => !s)}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-white hover:text-navy-900 border border-transparent hover:border-slate-200 transition-colors"
                      title={showAccount ? 'Hide account number' : 'Show account number'}
                    >
                      {showAccount ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => copyValue('bank', employee.bankAccountNo)}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-white hover:text-teal-700 border border-transparent hover:border-slate-200 transition-colors"
                      title="Copy account number"
                    >
                      {copiedKey === 'bank' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/50 px-3 py-2.5">
                  <div>
                    <p className="text-[0.6875rem] text-slate-500">IFSC Code</p>
                    <p className="font-mono text-sm font-semibold text-navy-900 mt-0.5">{employee.ifsc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyValue('ifsc', employee.ifsc)}
                    className="rounded-md p-1.5 text-slate-500 hover:bg-white hover:text-teal-700 border border-transparent hover:border-slate-200 transition-colors"
                    title="Copy IFSC code"
                  >
                    {copiedKey === 'ifsc' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[0.6875rem] text-slate-500">Danger Zone</span>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[0.6875rem] font-semibold text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove Employee
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: ATTENDANCE & PUNCHES */}
      {tab === 'attendance' && (
        <div className="space-y-3.5">
          <DataTable
            data={empAttendance}
            searchPlaceholder="Search date or status..."
            exportFilename={`attendance_${employee.empCode}`}
            exportTitle={`${employee.name} — Attendance Register`}
            columns={[
              { key: 'date', header: 'Date', sortable: true, render: (r) => <span className="font-mono text-xs">{r.date}</span> },
              { key: 'punchIn', header: 'Punch In', render: (r) => <span className="font-mono text-xs text-navy-900">{r.punchIn || '—'}</span> },
              { key: 'punchOut', header: 'Punch Out', render: (r) => <span className="font-mono text-xs text-navy-900">{r.punchOut || '—'}</span> },
              { key: 'workHours', header: 'Work Hrs', align: 'right', render: (r) => <span className="font-mono text-xs font-medium">{r.workHours.toFixed(1)}</span> },
              { key: 'overtimeHours', header: 'OT Hrs', align: 'right', render: (r) => <span className="font-mono text-xs text-slate-600">{r.overtimeHours.toFixed(1)}</span> },
              { key: 'status', header: 'Status', render: (r) => <StatusText status={r.status} /> },
              { key: 'notes', header: 'Notes', render: (r) => <span className="text-xs text-slate-500">{r.notes || '—'}</span> },
            ]}
          />

          {empMissed.length > 0 && (
            <div className="rounded-xl erp-surface overflow-hidden">
              <div className="flex items-center gap-2 border-b border-slate-200/80 bg-slate-50/70 px-4 py-3">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                <h3 className="text-xs sm:text-sm font-bold text-navy-900">Missed Punch Regularization Requests</h3>
              </div>
              <div className="divide-y divide-slate-100">
                {empMissed.map((m) => (
                  <div key={m.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 text-xs">
                    <div>
                      <p className="font-semibold text-navy-900">
                        <span className="font-mono">{m.date}</span> · Requested {m.requestedPunchIn}–{m.requestedPunchOut}
                      </p>
                      <p className="text-slate-500 mt-0.5">{m.reason}</p>
                    </div>
                    <StatusText status={m.status} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LEAVES & ADVANCES */}
      {tab === 'leaves' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2">
              <CalendarOff className="h-4 w-4 text-teal-700" />
              Leave History ({empLeaves.length})
            </h3>
            <DataTable
              data={empLeaves}
              pageSize={6}
              searchPlaceholder="Search leave type or reason..."
              columns={[
                { key: 'type', header: 'Type', render: (r) => <span className="font-medium text-navy-900">{r.type}</span> },
                { key: 'fromDate', header: 'Period', render: (r) => <span className="font-mono text-xs">{r.fromDate} → {r.toDate}</span> },
                { key: 'days', header: 'Days', align: 'right', render: (r) => <span className="font-mono">{r.days}</span> },
                { key: 'reason', header: 'Reason', className: 'max-w-[11.25rem] truncate' },
                { key: 'status', header: 'Status', render: (r) => <StatusText status={r.status} /> },
              ]}
            />
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2">
              <IndianRupee className="h-4 w-4 text-amber-700" />
              Advances &amp; Loans ({empAdvances.length})
            </h3>
            <DataTable
              data={empAdvances}
              pageSize={6}
              searchPlaceholder="Search advance reason..."
              columns={[
                { key: 'type', header: 'Type', render: (r) => <span className="font-medium text-navy-900">{r.type}</span> },
                { key: 'issuedDate', header: 'Issued', render: (r) => <span className="font-mono text-xs">{r.issuedDate}</span> },
                { key: 'amount', header: 'Total', align: 'right', render: (r) => <span className="font-mono">{formatCurrency(r.amount)}</span> },
                { key: 'remainingAmount', header: 'Balance', align: 'right', render: (r) => <span className="font-mono font-semibold text-navy-900">{formatCurrency(r.remainingAmount)}</span> },
                { key: 'monthlyDeduction', header: 'EMI / Mo', align: 'right', render: (r) => <span className="font-mono">{formatCurrency(r.monthlyDeduction)}</span> },
                { key: 'status', header: 'Status', render: (r) => <StatusText status={r.status} /> },
              ]}
            />
          </div>
        </div>
      )}

      {/* TAB 4: PAYROLL & PAYSLIPS */}
      {tab === 'payroll' && (
        <DataTable
          data={empPayrolls}
          searchPlaceholder="Search payroll month..."
          exportFilename={`payroll_${employee.empCode}`}
          exportTitle={`${employee.name} — Payroll History`}
          columns={[
            { key: 'month', header: 'Month', sortable: true, render: (r) => <span className="font-mono text-xs font-semibold text-navy-900">{r.month}</span> },
            { key: 'presentDays', header: 'Present / Days', render: (r) => <span className="font-mono text-xs">{r.presentDays}/{r.workingDays} (LWP: {r.lwpDays})</span> },
            { key: 'grossSalary', header: 'Gross', align: 'right', render: (r) => <span className="font-mono">{formatCurrency(r.grossSalary)}</span> },
            { key: 'totalDeductions', header: 'Deductions', align: 'right', render: (r) => <span className="font-mono text-red-600">−{formatCurrency(r.totalDeductions)}</span> },
            { key: 'netSalary', header: 'Net Salary', align: 'right', render: (r) => <span className="font-mono font-bold text-teal-700">{formatCurrency(r.netSalary)}</span> },
            { key: 'status', header: 'Status', render: (r) => <StatusText status={r.status} /> },
            {
              key: 'actions',
              header: 'Payslip',
              align: 'right',
              render: (r) => (
                <Button size="sm" variant="ghost" onClick={() => setPayslip(r)}>
                  <FileText className="h-3.5 w-3.5" />
                  View
                </Button>
              ),
            },
          ]}
        />
      )}

      {/* TAB 5: DOCUMENTS & KYC */}
      {tab === 'documents' && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl erp-surface px-4 py-3">
            <div>
              <h3 className="text-sm font-bold text-navy-900">Employee Document Vault</h3>
              <p className="text-xs text-slate-500">ID proofs, signed contracts, food safety &amp; medical fitness certificates, and bank proof.</p>
            </div>
            <Button variant="primary" size="sm" onClick={() => setDocModal(true)}>
              <Plus className="h-3.5 w-3.5" />
              Add Document
            </Button>
          </div>

          {employee.documents.length === 0 ? (
            <div className="rounded-xl erp-surface p-10 text-center space-y-2">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                <FileBadge2 className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-navy-900">No documents attached yet</p>
              <p className="text-xs text-slate-500">Add Aadhaar/PAN, employment contract, or FSSAI hygiene certificates.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {employee.documents.map((doc) => {
                const meta = getDocMeta(doc.type);
                const Icon = meta.icon;
                return (
                  <div
                    key={doc.id}
                    className="rounded-xl erp-surface p-4 flex flex-col justify-between gap-3 hover:border-teal-200 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${meta.tone}`}>
                          <Icon className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-navy-900 truncate">{doc.title}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{doc.type}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteDocument(doc.id)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors shrink-0"
                        title="Remove document"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 text-[0.6875rem]">
                      <span className="font-mono font-semibold text-navy-700 bg-slate-50 border border-slate-200/80 rounded px-2 py-0.5">
                        {doc.referenceNo}
                      </span>
                      <span className="text-slate-500 font-mono">Added {doc.uploadedDate}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ADD DOCUMENT MODAL */}
      <Modal
        open={docModal}
        onClose={() => setDocModal(false)}
        title="Add Employee Document"
        subtitle={`Attach a verified document record for ${employee.name}`}
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setDocModal(false)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={handleAddDocument}>
              <Plus className="h-3.5 w-3.5" />
              Save Document
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input
            label="Document Title"
            placeholder="e.g. Aadhaar & PAN Verification"
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            icon={<FileText className="h-3.5 w-3.5" />}
          />
          <Select
            label="Document Type"
            value={docType}
            onChange={(e) => setDocType(e.target.value as EmployeeDocument['type'])}
            options={DOC_TYPES.map((t) => ({ label: t, value: t }))}
          />
          <Input
            label="Reference / Certificate No."
            placeholder="e.g. ID-RK-901"
            value={docRef}
            onChange={(e) => setDocRef(e.target.value)}
            icon={<FileBadge2 className="h-3.5 w-3.5" />}
          />
        </div>
      </Modal>

      {/* PAYSLIP MODAL */}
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
        {payslip && (
          <div className="space-y-4 text-xs">
            <div className="flex justify-between border-b border-slate-200 pb-3">
              <div>
                <p className="font-display text-sm font-semibold text-navy-900">{state.organization.name}</p>
                <p className="text-slate-500">{employee.name} · {employee.empCode}</p>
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
        )}
      </Modal>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          deleteEmployee(employee.id);
          navigate('/hrms');
        }}
        title="Delete Employee"
        description={`Remove ${employee.name} (${employee.empCode}) from active roster?`}
        confirmLabel="Remove"
      />
    </div>
  );
};
