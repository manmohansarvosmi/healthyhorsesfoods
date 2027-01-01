import React, { useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Building,
  Building2,
  Calendar,
  CalendarOff,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  GitBranch,
  Hash,
  Home,
  IndianRupee,
  Landmark,
  Mail,
  Phone,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  User,
  UserCog,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { UserRole } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { StatusText } from '../../components/ui/StatusText';
import { ROLE_LABELS } from '../../utils/permissions';
import { formatCurrency, getInitials, todayISO } from '../../utils/format';

const employeeSchema = z.object({
  empCode: z.string().min(3, 'Code must be at least 3 characters'),
  name: z.string().min(2, 'Enter full employee name'),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().min(8, 'Enter a valid mobile number'),
  branchId: z.string().min(1, 'Select a branch'),
  departmentId: z.string().min(1, 'Select a department'),
  designationId: z.string().min(1, 'Select a designation'),
  role: z.nativeEnum(UserRole),
  shiftId: z.string().min(1, 'Select a shift'),
  weeklyOff: z.string().min(3, 'Select weekly off day'),
  joinDate: z.string().min(4, 'Select joining date'),
  status: z.enum(['Active', 'On Leave', 'Inactive']),
  basicSalary: z.coerce.number().min(5000, 'Minimum ₹5,000'),
  hra: z.coerce.number().min(0),
  allowances: z.coerce.number().min(0),
  pfApplicable: z.boolean(),
  esiApplicable: z.boolean(),
  bankAccountNo: z.string().min(5, 'Enter valid bank account number'),
  ifsc: z.string().min(5, 'Enter valid IFSC code'),
});

type EmployeeForm = z.infer<typeof employeeSchema>;

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const EmployeeFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { state, selectedBranchId, upsertEmployee } = useApp();

  const existingEmp = useMemo(
    () => (id ? state.employees.find((e) => e.id === id) || null : null),
    [id, state.employees]
  );
  const isEdit = Boolean(existingEmp);

  const defaultValues: EmployeeForm = useMemo(() => {
    if (existingEmp) {
      return {
        empCode: existingEmp.empCode,
        name: existingEmp.name,
        email: existingEmp.email,
        phone: existingEmp.phone,
        branchId: existingEmp.branchId,
        departmentId: existingEmp.departmentId,
        designationId: existingEmp.designationId,
        role: existingEmp.role,
        shiftId: existingEmp.shiftId,
        weeklyOff: existingEmp.weeklyOff,
        joinDate: existingEmp.joinDate,
        status: existingEmp.status,
        basicSalary: existingEmp.basicSalary,
        hra: existingEmp.hra,
        allowances: existingEmp.allowances,
        pfApplicable: existingEmp.pfApplicable,
        esiApplicable: existingEmp.esiApplicable,
        bankAccountNo: existingEmp.bankAccountNo,
        ifsc: existingEmp.ifsc,
      };
    }
    return {
      empCode: `NC-${Math.floor(7000 + Math.random() * 2999)}`,
      name: '',
      email: '',
      phone: '+91 ',
      branchId: selectedBranchId === 'ALL' ? state.branches[0]?.id || '' : selectedBranchId,
      departmentId: state.departments[0]?.id || '',
      designationId: state.designations[0]?.id || '',
      role: UserRole.KITCHEN_SUPERVISOR,
      shiftId: state.shifts[0]?.id || '',
      weeklyOff: 'Sunday',
      joinDate: todayISO(),
      status: 'Active',
      basicSalary: 18000,
      hra: 7200,
      allowances: 3000,
      pfApplicable: true,
      esiApplicable: true,
      bankAccountNo: '',
      ifsc: 'HDFC0000124',
    };
  }, [existingEmp, selectedBranchId, state.branches, state.departments, state.designations, state.shifts]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<EmployeeForm>({
    resolver: zodResolver(employeeSchema) as never,
    defaultValues,
  });

  useEffect(() => {
    reset(defaultValues);
  }, [defaultValues, reset]);

  const watched = watch();
  const basic = Number(watched.basicSalary) || 0;
  const hra = Number(watched.hra) || 0;
  const allowances = Number(watched.allowances) || 0;
  const grossSalary = Math.round(basic + hra + allowances);
  const pfDeduction = watched.pfApplicable ? Math.min(1800, Math.round(basic * 0.12)) : 0;
  const esiDeduction = watched.esiApplicable && grossSalary <= 21000 ? Math.round(grossSalary * 0.0075) : 0;
  const netEstimated = Math.max(0, grossSalary - pfDeduction - esiDeduction);

  const selectedBranch = state.branches.find((b) => b.id === watched.branchId);
  const selectedDept = state.departments.find((d) => d.id === watched.departmentId);
  const selectedDesig = state.designations.find((d) => d.id === watched.designationId);
  const selectedShift = state.shifts.find((s) => s.id === watched.shiftId);

  const initials = getInitials(watched.name || 'New Employee');

  const personalComplete = Boolean(watched.empCode && watched.name && watched.email && watched.phone?.length >= 8);
  const orgComplete = Boolean(watched.branchId && watched.departmentId && watched.designationId && watched.shiftId);
  const bankComplete = Boolean(watched.bankAccountNo?.length >= 5 && watched.ifsc?.length >= 5 && basic >= 5000);

  const onSubmit = (data: EmployeeForm) => {
    upsertEmployee({
      ...data,
      id: existingEmp?.id || `emp-${Date.now().toString(36)}`,
      documents: existingEmp?.documents || [],
    });
    navigate('/hrms');
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
      <PageHeader
        icon={
          isEdit ? (
            <UserCog className="h-4 w-4 text-teal-700" />
          ) : (
            <UserPlus className="h-4 w-4 text-teal-700" />
          )
        }
        title={isEdit ? `Edit Employee · ${existingEmp?.name}` : 'Add New Employee'}
        subtitle={
          isEdit
            ? 'Update profile details, branch assignment, shift roster, salary structure, and payout bank info'
            : 'Onboard staff with role access, kitchen shift assignment, statutory PF/ESI settings, and bank account'
        }
        actions={
          <>
            <Button type="button" variant="outline" size="sm" onClick={() => navigate('/hrms')}>
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to HRMS
            </Button>
            <Button type="submit" variant="primary" size="sm">
              <Save className="h-3.5 w-3.5" />
              {isEdit ? 'Save Changes' : 'Create Employee'}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT 8 COLS: FORM SECTIONS */}
        <div className="xl:col-span-8 space-y-3.5">
          {/* Section 1: Personal & Contact */}
          <section className="rounded-xl erp-surface overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-slate-200/80 bg-slate-50/70 px-4 py-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-navy-50 text-navy-700 border border-navy-100">
                <User className="h-3.5 w-3.5" />
              </span>
              <div>
                <h2 className="text-xs sm:text-sm font-bold text-navy-900">Personal &amp; Contact Information</h2>
                <p className="text-[0.6875rem] text-slate-500">Basic identity, login email, contact number, and joining date</p>
              </div>
            </div>

            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <div className="flex items-end gap-1.5">
                <Input
                  label="Employee Code"
                  icon={<Hash className="h-3.5 w-3.5" />}
                  placeholder="NC-7042"
                  error={errors.empCode?.message}
                  {...register('empCode')}
                />
                {!isEdit && (
                  <button
                    type="button"
                    title="Generate new employee code"
                    onClick={() => setValue('empCode', `NC-${Math.floor(7000 + Math.random() * 2999)}`)}
                    className="mb-[1px] flex h-[2.375rem] w-[2.375rem] shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200 transition-colors"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <Input
                label="Full Name"
                icon={<User className="h-3.5 w-3.5" />}
                placeholder="e.g. Rohan Deshmukh"
                error={errors.name?.message}
                {...register('name')}
              />

              <Input
                label="Email Address"
                type="email"
                icon={<Mail className="h-3.5 w-3.5" />}
                placeholder="rohan@nutricare-erp.in"
                error={errors.email?.message}
                {...register('email')}
              />

              <Input
                label="Mobile Number"
                icon={<Phone className="h-3.5 w-3.5" />}
                placeholder="+91 98201 55410"
                error={errors.phone?.message}
                {...register('phone')}
              />

              <Input
                label="Date of Joining"
                type="date"
                icon={<Calendar className="h-3.5 w-3.5" />}
                error={errors.joinDate?.message}
                {...register('joinDate')}
              />

              <Select
                label="Employment Status"
                error={errors.status?.message}
                options={[
                  { label: 'Active', value: 'Active' },
                  { label: 'On Leave', value: 'On Leave' },
                  { label: 'Inactive', value: 'Inactive' },
                ]}
                {...register('status')}
              />
            </div>
          </section>

          {/* Section 2: Organization, Role & Shift */}
          <section className="rounded-xl erp-surface overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-slate-200/80 bg-slate-50/70 px-4 py-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-700 border border-teal-100">
                <Building2 className="h-3.5 w-3.5" />
              </span>
              <div>
                <h2 className="text-xs sm:text-sm font-bold text-navy-900">Branch, Role &amp; Shift Assignment</h2>
                <p className="text-[0.6875rem] text-slate-500">Work location, department, ERP permission role, and weekly schedule</p>
              </div>
            </div>

            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <div>
                <div className="flex items-center gap-1 text-xs font-medium text-slate-700 mb-1">
                  <GitBranch className="h-3 w-3 text-slate-400" />
                  <span>Serving Branch</span>
                </div>
                <Select
                  error={errors.branchId?.message}
                  options={state.branches.map((b) => ({ label: `${b.code} — ${b.name}`, value: b.id }))}
                  {...register('branchId')}
                />
              </div>

              <div>
                <div className="flex items-center gap-1 text-xs font-medium text-slate-700 mb-1">
                  <Briefcase className="h-3 w-3 text-slate-400" />
                  <span>Department</span>
                </div>
                <Select
                  error={errors.departmentId?.message}
                  options={state.departments.map((d) => ({ label: d.name, value: d.id }))}
                  {...register('departmentId')}
                />
              </div>

              <div>
                <div className="flex items-center gap-1 text-xs font-medium text-slate-700 mb-1">
                  <BadgeCheck className="h-3 w-3 text-slate-400" />
                  <span>Designation</span>
                </div>
                <Select
                  error={errors.designationId?.message}
                  options={state.designations.map((d) => ({ label: d.name, value: d.id }))}
                  {...register('designationId')}
                />
              </div>

              <div>
                <div className="flex items-center gap-1 text-xs font-medium text-slate-700 mb-1">
                  <ShieldCheck className="h-3 w-3 text-slate-400" />
                  <span>ERP Access Role</span>
                </div>
                <Select
                  error={errors.role?.message}
                  options={Object.values(UserRole).map((r) => ({ label: ROLE_LABELS[r], value: r }))}
                  {...register('role')}
                />
              </div>

              <div>
                <div className="flex items-center gap-1 text-xs font-medium text-slate-700 mb-1">
                  <Clock className="h-3 w-3 text-slate-400" />
                  <span>Assigned Shift</span>
                </div>
                <Select
                  error={errors.shiftId?.message}
                  options={state.shifts.map((s) => ({ label: s.name, value: s.id }))}
                  {...register('shiftId')}
                />
              </div>

              <div>
                <div className="flex items-center gap-1 text-xs font-medium text-slate-700 mb-1">
                  <CalendarOff className="h-3 w-3 text-slate-400" />
                  <span>Weekly Off Day</span>
                </div>
                <Select
                  error={errors.weeklyOff?.message}
                  options={WEEKDAYS.map((d) => ({ label: d, value: d }))}
                  {...register('weeklyOff')}
                />
              </div>
            </div>
          </section>

          {/* Section 3: Salary Structure & Statutory */}
          <section className="rounded-xl erp-surface overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-slate-200/80 bg-slate-50/70 px-4 py-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">
                <Wallet className="h-3.5 w-3.5" />
              </span>
              <div>
                <h2 className="text-xs sm:text-sm font-bold text-navy-900">Salary Structure &amp; Statutory Compliance</h2>
                <p className="text-[0.6875rem] text-slate-500">Monthly CTC earnings and automatic PF / ESI deduction flags</p>
              </div>
            </div>

            <div className="p-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <Input
                  label="Basic Salary (₹/mo)"
                  type="number"
                  icon={<IndianRupee className="h-3.5 w-3.5" />}
                  error={errors.basicSalary?.message}
                  {...register('basicSalary')}
                />
                <Input
                  label="HRA (₹/mo)"
                  type="number"
                  icon={<Home className="h-3.5 w-3.5" />}
                  error={errors.hra?.message}
                  {...register('hra')}
                />
                <Input
                  label="Allowances (₹/mo)"
                  type="number"
                  icon={<Sparkles className="h-3.5 w-3.5" />}
                  error={errors.allowances?.message}
                  {...register('allowances')}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 cursor-pointer transition-all ${
                    watched.pfApplicable
                      ? 'border-teal-500 bg-teal-50/40 ring-1 ring-teal-500/20'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      className="sr-only"
                      {...register('pfApplicable')}
                    />
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        watched.pfApplicable
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {watched.pfApplicable && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-navy-900">Provident Fund (PF) Applicable</p>
                      <p className="text-[0.6875rem] text-slate-500">12% of Basic (capped at ₹1,800/mo)</p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-navy-900 shrink-0 tabular-nums">
                    {watched.pfApplicable ? formatCurrency(pfDeduction) : '—'}
                  </span>
                </label>

                <label
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 cursor-pointer transition-all ${
                    watched.esiApplicable
                      ? 'border-teal-500 bg-teal-50/40 ring-1 ring-teal-500/20'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      className="sr-only"
                      {...register('esiApplicable')}
                    />
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        watched.esiApplicable
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {watched.esiApplicable && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-navy-900">ESI Deduction Applicable</p>
                      <p className="text-[0.6875rem] text-slate-500">0.75% of Gross (when Gross ≤ ₹21,000)</p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-navy-900 shrink-0 tabular-nums">
                    {watched.esiApplicable ? formatCurrency(esiDeduction) : '—'}
                  </span>
                </label>
              </div>
            </div>
          </section>

          {/* Section 4: Bank Account */}
          <section className="rounded-xl erp-surface overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-slate-200/80 bg-slate-50/70 px-4 py-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-700 border border-amber-100">
                <Landmark className="h-3.5 w-3.5" />
              </span>
              <div>
                <h2 className="text-xs sm:text-sm font-bold text-navy-900">Bank &amp; Payroll Payout Details</h2>
                <p className="text-[0.6875rem] text-slate-500">Direct salary transfer bank account and branch IFSC code</p>
              </div>
            </div>

            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Input
                label="Bank Account Number"
                icon={<CreditCard className="h-3.5 w-3.5" />}
                placeholder="e.g. 50100239481209"
                error={errors.bankAccountNo?.message}
                {...register('bankAccountNo')}
              />
              <Input
                label="IFSC Code"
                icon={<Building className="h-3.5 w-3.5" />}
                placeholder="e.g. HDFC0000124"
                error={errors.ifsc?.message}
                {...register('ifsc')}
              />
            </div>
          </section>
        </div>

        {/* RIGHT 4 COLS: LIVE PREVIEW & SALARY SUMMARY */}
        <div className="xl:col-span-4 xl:sticky xl:top-20 space-y-3.5">
          {/* Live Employee Badge Card */}
          <div className="rounded-xl erp-surface overflow-hidden">
            <div className="bg-gradient-to-r from-teal-50 via-white to-[#faf6fa] border-b border-teal-200/70 px-4 py-4 flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-600 font-display text-base font-bold text-white shadow-sm">
                {initials || 'NE'}
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-navy-900 truncate">
                  {watched.name?.trim() || 'New Employee Name'}
                </p>
                <p className="font-mono text-[0.6875rem] font-semibold text-teal-700 mt-0.5">
                  {watched.empCode || 'NC-0000'}
                </p>
                <p className="text-[0.6875rem] text-slate-500 truncate mt-0.5">
                  {selectedDesig?.name || 'Designation'} · {selectedDept?.code || 'DEPT'}
                </p>
              </div>
            </div>

            <div className="p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <GitBranch className="h-3.5 w-3.5 text-slate-400" />
                  Branch
                </span>
                <span className="font-medium text-navy-900 truncate max-w-[11.25rem]">
                  {selectedBranch ? `${selectedBranch.code} · ${selectedBranch.city}` : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  Shift
                </span>
                <span className="font-mono text-[0.6875rem] font-medium text-navy-900">
                  {selectedShift ? `${selectedShift.startTime}–${selectedShift.endTime}` : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <CalendarOff className="h-3.5 w-3.5 text-slate-400" />
                  Weekly Off
                </span>
                <span className="font-medium text-navy-900">{watched.weeklyOff || '—'}</span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <span className="text-slate-500">Status</span>
                <StatusText status={watched.status || 'Active'} />
              </div>
            </div>
          </div>

          {/* Live Monthly Salary Breakdown */}
          <div className="rounded-xl erp-surface p-4 space-y-3 text-xs">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <Wallet className="h-4 w-4 text-teal-700" />
              <h3 className="font-display text-sm font-bold text-navy-900">Live Salary Estimate</h3>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-slate-600">
                <span>Basic Salary</span>
                <span className="font-mono tabular-nums">{formatCurrency(basic)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>HRA</span>
                <span className="font-mono tabular-nums">{formatCurrency(hra)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Allowances</span>
                <span className="font-mono tabular-nums">{formatCurrency(allowances)}</span>
              </div>
              <div className="flex justify-between font-semibold text-navy-900 pt-1.5 border-t border-slate-100">
                <span>Gross Monthly</span>
                <span className="font-mono tabular-nums">{formatCurrency(grossSalary)}</span>
              </div>
              <div className="flex justify-between text-red-600">
                <span>PF Deduction</span>
                <span className="font-mono tabular-nums">−{formatCurrency(pfDeduction)}</span>
              </div>
              <div className="flex justify-between text-red-600">
                <span>ESI Deduction</span>
                <span className="font-mono tabular-nums">−{formatCurrency(esiDeduction)}</span>
              </div>
            </div>

            <div className="flex items-baseline justify-between rounded-lg bg-teal-50 border border-teal-200/70 px-3 py-2.5">
              <span className="text-xs font-bold text-teal-900">Est. Net Take-Home</span>
              <span className="font-mono text-base font-bold text-teal-800 tabular-nums">
                {formatCurrency(netEstimated)}
              </span>
            </div>
          </div>

          {/* Completion Checklist & Save */}
          <div className="rounded-xl erp-surface p-4 space-y-3">
            <p className="text-xs font-bold text-navy-900">Onboarding Checklist</p>
            <div className="space-y-2 text-xs">
              {[
                { label: 'Personal & contact details', done: personalComplete },
                { label: 'Branch, role & shift assigned', done: orgComplete },
                { label: 'Salary & payout bank details', done: bankComplete },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2">
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      item.done ? 'text-emerald-600' : 'text-slate-300'
                    }`}
                  />
                  <span className={item.done ? 'text-navy-900 font-medium' : 'text-slate-500'}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" className="flex-1" onClick={() => navigate('/hrms')}>
                Cancel
              </Button>
              <Button type="submit" variant="accent" size="sm" className="flex-1">
                <Save className="h-3.5 w-3.5" />
                {isEdit ? 'Update' : 'Save Employee'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
};
