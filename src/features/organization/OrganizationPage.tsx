import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, MapPin } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { StatCard } from '../../components/ui/StatCard';
import { formatCompactCurrency, formatNumber } from '../../utils/format';

const orgSchema = z.object({
  name: z.string().min(3, 'Organization name required'),
  legalName: z.string().min(3),
  registrationNo: z.string().min(3),
  gstin: z.string().min(10, 'Valid GSTIN required'),
  headOfficeAddress: z.string().min(5),
  city: z.string().min(2),
  state: z.string().min(2),
  phone: z.string().min(8),
  email: z.string().email(),
  fiscalYearStart: z.string().min(3),
  currency: z.string().min(3),
  apiBaseUrl: z.string().url('Enter valid Spring Boot base URL'),
});

type OrgForm = z.infer<typeof orgSchema>;

export const OrganizationPage: React.FC = () => {
  const { state, updateOrganization } = useApp();

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<OrgForm>({
    resolver: zodResolver(orgSchema),
    defaultValues: state.organization,
  });

  const totalCapacity = state.branches.reduce((s, b) => s + b.kitchenCapacityMealsPerDay, 0);
  const totalRevenue = state.invoices.reduce((s, i) => s + i.totalAmount, 0);

  return (
    <div className="space-y-3.5">
      <PageHeader
        title="Organization Structure"
        subtitle="Head Office master profile, consolidated hierarchy, and fiscal configuration"
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Head Office Entities" value="1" subtext={state.organization.city} />
        <StatCard label="Operating Branches" value={state.branches.length} subtext="Dedicated clinical kitchens" />
        <StatCard label="Daily Meal Capacity" value={formatNumber(totalCapacity)} accent="teal" subtext="Consolidated across branches" />
        <StatCard label="Consolidated Billed" value={formatCompactCurrency(totalRevenue)} subtext="Current cycle invoices" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <form
          onSubmit={handleSubmit((vals) => updateOrganization({ ...vals, id: state.organization.id }))}
          className="lg:col-span-2 rounded-lg border border-slate-200 bg-white p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-semibold text-navy-900">Head Office Profile</h2>
            <Button type="submit" size="sm" disabled={!isDirty}>
              Save Changes
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Display Name" error={errors.name?.message} {...register('name')} />
            <Input label="Legal Entity Name" error={errors.legalName?.message} {...register('legalName')} />
            <Input label="CIN / Registration No." error={errors.registrationNo?.message} {...register('registrationNo')} />
            <Input label="GSTIN" error={errors.gstin?.message} {...register('gstin')} />
            <Input label="Official Email" error={errors.email?.message} {...register('email')} />
            <Input label="Phone" error={errors.phone?.message} {...register('phone')} />
            <Input label="City" error={errors.city?.message} {...register('city')} />
            <Input label="State" error={errors.state?.message} {...register('state')} />
            <div className="sm:col-span-2">
              <Input label="Head Office Address" error={errors.headOfficeAddress?.message} {...register('headOfficeAddress')} />
            </div>
            <Input label="Fiscal Year Start" error={errors.fiscalYearStart?.message} {...register('fiscalYearStart')} />
            <Input label="Base Currency" error={errors.currency?.message} {...register('currency')} />
            <div className="sm:col-span-2">
              <Input label="Spring Boot API Base URL" error={errors.apiBaseUrl?.message} {...register('apiBaseUrl')} />
            </div>
          </div>
        </form>

        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-navy-900 border-b border-slate-100 pb-3">
            Reporting Hierarchy
          </h2>
          <div className="mt-4 space-y-3">
            <div className="flex items-start gap-2.5 rounded-md bg-navy-900 text-white p-3">
              <Building2 className="h-4 w-4 shrink-0 mt-0.5 text-teal-400" />
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{state.organization.name}</p>
                <p className="text-[0.6875rem] text-slate-300">Head Office · {state.organization.city}</p>
              </div>
            </div>
            <div className="ml-4 space-y-2 border-l border-slate-200 pl-3">
              {state.branches.map((b) => {
                const staffCount = state.employees.filter((e) => e.branchId === b.id).length;
                return (
                  <div key={b.id} className="rounded-md border border-slate-200 p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-navy-900 truncate">{b.name}</span>
                      <span className="font-mono text-[0.6875rem] text-slate-500">{b.code}</span>
                    </div>
                    <p className="mt-1 flex items-center gap-1 text-[0.6875rem] text-slate-500">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {b.city} · {staffCount} staff · {formatNumber(b.kitchenCapacityMealsPerDay)} meals/day
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
