import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ShieldCheck, ArrowRight } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { UserRole } from '../../types';
import { ROLE_LABELS } from '../../utils/permissions';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';

const loginSchema = z.object({
  email: z.string().email('Enter a valid work email address'),
  password: z.string().min(4, 'Password must be at least 4 characters'),
  role: z.nativeEnum(UserRole),
});

type LoginForm = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const { login, state } = useApp();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'admin@nutricare-erp.in',
      password: 'demo-password',
      role: UserRole.SUPER_ADMIN,
    },
  });

  const onSubmit = (data: LoginForm) => {
    setSubmitting(true);
    setTimeout(() => {
      login(data.email, data.role, 'ALL');
      setSubmitting(false);
    }, 250);
  };

  const quickRoles: { role: UserRole; email: string; branch: string | 'ALL' }[] = [
    { role: UserRole.SUPER_ADMIN, email: 'admin@nutricare-erp.in', branch: 'ALL' },
    { role: UserRole.BRANCH_HEAD, email: 'rajesh@nutricare-erp.in', branch: 'br-mum' },
    { role: UserRole.HR_MANAGER, email: 'meera@nutricare-erp.in', branch: 'br-mum' },
    { role: UserRole.ACCOUNTANT, email: 'suresh@nutricare-erp.in', branch: 'ALL' },
    { role: UserRole.DIETICIAN, email: 'ananya@nutricare-erp.in', branch: 'br-mum' },
    { role: UserRole.KITCHEN_SUPERVISOR, email: 'vikram@nutricare-erp.in', branch: 'br-mum' },
    { role: UserRole.STORE_KEEPER, email: 'ramesh@nutricare-erp.in', branch: 'br-mum' },
    { role: UserRole.POS_OPERATOR, email: 'deepak@nutricare-erp.in', branch: 'br-mum' },
    { role: UserRole.DELIVERY_STAFF, email: 'imran@nutricare-erp.in', branch: 'br-mum' },
  ];

  return (
    <div className="min-h-screen bg-[#f7f4f7] flex flex-col lg:flex-row">
      {/* Left Brand Hero Panel with Photorealistic Clinical Kitchen Backdrop */}
      <div className="relative lg:w-[54%] overflow-hidden bg-[#330624] text-white flex flex-col justify-between p-8 lg:p-14 min-h-[23.75rem]">
        <img
          src="/src/assets/images/clinical_kitchen_hero_1798739493348.jpg"
          alt="Modern hospital central kitchen facility"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#29041c] via-[#4a0934]/80 to-[#330624]/75"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-14 items-center justify-center rounded-xl bg-white p-1 shadow-md ring-1 ring-white/30 overflow-hidden">
            <img
              src="/assets/aistudio/WhatsApp_Image_2026-12-31_at_10.06.21_PM_e6a2b0a5.jpeg"
              alt="Healthy Horse logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="font-display text-lg font-bold tracking-tight">Healthy Horse</p>
            <p className="text-xs text-teal-200/90">Hospital Food &amp; Operations ERP</p>
          </div>
        </div>

        <div className="relative z-10 my-10 max-w-xl">
          <h1 className="font-display text-3xl lg:text-[2.5rem] font-bold tracking-tight leading-[1.15]">
            Clinical nutrition and multi-branch kitchen operations, unified.
          </h1>
          <p className="mt-4 text-sm lg:text-[0.9375rem] text-slate-200/90 leading-relaxed max-w-lg">
            End-to-end operational control across Head Office and {state.branches.length} hospital kitchens —
            spanning HRMS, attendance &amp; payroll, patient diets, recipe scaling, batch production, FEFO
            inventory, billing, canteen POS, ward delivery, and double-entry finance.
          </p>

          <div className="mt-10 grid grid-cols-3 gap-6 border-t border-white/20 pt-6">
            <div>
              <p className="font-display text-3xl font-bold tabular-nums">{state.branches.length}</p>
              <p className="text-xs text-slate-300 mt-1">Active Kitchens</p>
            </div>
            <div>
              <p className="font-display text-3xl font-bold tabular-nums">{state.hospitals.length}</p>
              <p className="text-xs text-slate-300 mt-1">Partner Hospitals</p>
            </div>
            <div>
              <p className="font-display text-3xl font-bold tabular-nums">{state.employees.length}</p>
              <p className="text-xs text-slate-300 mt-1">Staff Roster</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-slate-200/90">
          <ShieldCheck className="h-4 w-4 text-teal-400 shrink-0" />
          <span>Role-based access control · Ready for Java 21, Spring Boot &amp; PostgreSQL</span>
        </div>
      </div>

      {/* Right Sign-in Panel */}
      <div className="lg:w-[46%] flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-2xl erp-surface p-7 sm:p-9">
          <h2 className="font-display text-2xl font-bold text-navy-900 tracking-tight">
            Sign in to workspace
          </h2>
          <p className="mt-1.5 text-xs text-slate-500">
            Select a role or enter credentials to launch the interactive ERP console.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <Input
              label="Work Email"
              type="email"
              placeholder="name@nutricare-erp.in"
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              error={errors.password?.message}
              {...register('password')}
            />
            <Select
              label="Role"
              error={errors.role?.message}
              options={Object.values(UserRole).map((r) => ({ label: ROLE_LABELS[r], value: r }))}
              {...register('role')}
            />

            <Button type="submit" variant="primary" className="w-full py-2.5" loading={submitting}>
              Launch ERP Workspace
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-7 border-t border-slate-200/80 pt-5">
            <p className="text-xs font-medium text-slate-500 mb-3">Quick Demo Role Sign-In</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {quickRoles.map((qr) => (
                <button
                  key={qr.role}
                  type="button"
                  onClick={() => {
                    setValue('email', qr.email);
                    setValue('role', qr.role);
                    login(qr.email, qr.role, qr.branch);
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-2 text-[0.6875rem] font-medium text-slate-700 hover:border-teal-600 hover:bg-teal-50 hover:text-navy-900 transition-all truncate"
                >
                  {ROLE_LABELS[qr.role]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
