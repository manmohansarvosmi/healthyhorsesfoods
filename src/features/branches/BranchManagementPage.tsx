import React, { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus,
  Pencil,
  Trash2,
  GitBranch,
  Hash,
  Building2,
  ChefHat,
  Gauge,
  MapPin,
  Map,
  Home,
  User,
  Phone,
  Hospital,
  Activity,
  Save,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Branch } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { DataTable, ColumnDef } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { StatusText } from '../../components/ui/StatusText';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { formatCompactCurrency, formatNumber } from '../../utils/format';

const branchSchema = z.object({
  code: z.string().min(3, 'Code required (e.g. JPR-07)'),
  name: z.string().min(3, 'Branch name required'),
  city: z.string().min(2),
  state: z.string().min(2),
  address: z.string().min(4),
  managerName: z.string().min(2),
  managerPhone: z.string().min(8),
  kitchenName: z.string().min(3),
  kitchenCapacityMealsPerDay: z.coerce.number().min(100, 'Minimum 100 meals/day'),
  activeHospitals: z.coerce.number().min(0),
  status: z.enum(['Active', 'Maintenance', 'Inactive']),
});

type BranchForm = z.infer<typeof branchSchema>;

export const BranchManagementPage: React.FC = () => {
  const { state, upsertBranch, deleteBranch } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Branch | null>(null);
  const [deleting, setDeleting] = useState<Branch | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BranchForm>({
    resolver: zodResolver(branchSchema) as never,
  });

  const openCreate = () => {
    setEditing(null);
    reset({
      code: '',
      name: '',
      city: '',
      state: '',
      address: '',
      managerName: '',
      managerPhone: '',
      kitchenName: '',
      kitchenCapacityMealsPerDay: 2000,
      activeHospitals: 1,
      status: 'Active',
    });
    setModalOpen(true);
  };

  const openEdit = (b: Branch) => {
    setEditing(b);
    reset({
      code: b.code,
      name: b.name,
      city: b.city,
      state: b.state,
      address: b.address,
      managerName: b.managerName,
      managerPhone: b.managerPhone,
      kitchenName: b.kitchenName,
      kitchenCapacityMealsPerDay: b.kitchenCapacityMealsPerDay,
      activeHospitals: b.activeHospitals,
      status: b.status,
    });
    setModalOpen(true);
  };

  const onSubmit = (data: BranchForm) => {
    upsertBranch({
      ...data,
      id: editing?.id || `br-${Date.now().toString(36)}`,
      openedDate: editing?.openedDate || new Date().toISOString().split('T')[0],
    });
    setModalOpen(false);
  };

  const columns: ColumnDef<Branch>[] = useMemo(
    () => [
      { key: 'code', header: 'Code', sortable: true, render: (r) => <span className="font-mono text-xs font-medium text-navy-900">{r.code}</span> },
      {
        key: 'name',
        header: 'Branch & Kitchen',
        sortable: true,
        render: (r) => (
          <div>
            <p className="font-medium text-navy-900">{r.name}</p>
            <p className="text-xs text-slate-500">{r.kitchenName} · {r.city}</p>
          </div>
        ),
      },
      { key: 'managerName', header: 'Branch Manager', sortable: true, render: (r) => <div><p className="text-sm">{r.managerName}</p><p className="text-xs text-slate-500 font-mono">{r.managerPhone}</p></div> },
      {
        key: 'employees',
        header: 'Staff',
        align: 'right',
        render: (r) => <span className="font-mono">{state.employees.filter((e) => e.branchId === r.id).length}</span>,
        exportValue: (r) => state.employees.filter((e) => e.branchId === r.id).length,
      },
      {
        key: 'kitchenCapacityMealsPerDay',
        header: 'Capacity / Day',
        align: 'right',
        sortable: true,
        render: (r) => <span className="font-mono">{formatNumber(r.kitchenCapacityMealsPerDay)}</span>,
      },
      {
        key: 'invVal',
        header: 'Inventory Value',
        align: 'right',
        render: (r) => {
          const val = state.stockBatches.filter((b) => b.branchId === r.id).reduce((s, b) => s + b.onHandQty * b.unitCost, 0);
          return <span className="font-mono">{formatCompactCurrency(val)}</span>;
        },
        exportValue: (r) => state.stockBatches.filter((b) => b.branchId === r.id).reduce((s, b) => s + b.onHandQty * b.unitCost, 0),
      },
      { key: 'status', header: 'Status', sortable: true, render: (r) => <StatusText status={r.status} /> },
      {
        key: 'actions',
        header: 'Actions',
        align: 'right',
        render: (r) => (
          <div className="inline-flex items-center gap-1">
            <button type="button" onClick={() => openEdit(r)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-900" aria-label="Edit branch">
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={() => setDeleting(r)} className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600" aria-label="Delete branch">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ),
      },
    ],
    [state.employees, state.stockBatches]
  );

  return (
    <div className="space-y-3.5">
      <PageHeader
        icon={<GitBranch className="h-4 w-4 text-teal-700" />}
        title="Branch Management"
        subtitle="Manage 5–20 regional kitchens, branch managers, daily production capacities, and status"
        actions={
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Branch
          </Button>
        }
      />

      <DataTable
        data={state.branches}
        columns={columns}
        searchPlaceholder="Search branch code, city, or manager..."
        exportFilename="branches_report"
        exportTitle="Branch & Kitchen Network"
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Branch · ${editing.code}` : 'Add New Branch'}
        subtitle="Configure regional kitchen unit, location address, manager contact, and meal capacity"
        size="lg"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={handleSubmit(onSubmit)}>
              <Save className="h-3.5 w-3.5" />
              {editing ? 'Update Branch' : 'Create Branch'}
            </Button>
          </>
        }
      >
        <form className="space-y-4">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 space-y-3.5">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-200/70">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-teal-50 text-teal-700 border border-teal-100">
                <ChefHat className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-bold text-navy-900">Branch &amp; Kitchen Details</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Input label="Branch Code" icon={<Hash className="h-3.5 w-3.5" />} placeholder="JPR-07" error={errors.code?.message} {...register('code')} />
              <Input label="Branch Name" icon={<Building2 className="h-3.5 w-3.5" />} placeholder="Jaipur Central Kitchen" error={errors.name?.message} {...register('name')} />
              <Input label="Kitchen Unit Name" icon={<ChefHat className="h-3.5 w-3.5" />} placeholder="Central Diet Kitchen" error={errors.kitchenName?.message} {...register('kitchenName')} />
              <Input label="Capacity (Meals / Day)" type="number" icon={<Gauge className="h-3.5 w-3.5" />} error={errors.kitchenCapacityMealsPerDay?.message} {...register('kitchenCapacityMealsPerDay')} />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 space-y-3.5">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-200/70">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-navy-50 text-navy-700 border border-navy-100">
                <MapPin className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-bold text-navy-900">Location &amp; Operations</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Input label="City" icon={<MapPin className="h-3.5 w-3.5" />} error={errors.city?.message} {...register('city')} />
              <Input label="State" icon={<Map className="h-3.5 w-3.5" />} error={errors.state?.message} {...register('state')} />
              <div className="sm:col-span-2">
                <Input label="Full Address" icon={<Home className="h-3.5 w-3.5" />} error={errors.address?.message} {...register('address')} />
              </div>
              <Input label="Branch Manager" icon={<User className="h-3.5 w-3.5" />} error={errors.managerName?.message} {...register('managerName')} />
              <Input label="Manager Phone" icon={<Phone className="h-3.5 w-3.5" />} error={errors.managerPhone?.message} {...register('managerPhone')} />
              <Input label="Active Hospitals" type="number" icon={<Hospital className="h-3.5 w-3.5" />} error={errors.activeHospitals?.message} {...register('activeHospitals')} />
              <Select
                label="Status"
                icon={<Activity className="h-3.5 w-3.5" />}
                options={[
                  { label: 'Active', value: 'Active' },
                  { label: 'Maintenance', value: 'Maintenance' },
                  { label: 'Inactive', value: 'Inactive' },
                ]}
                {...register('status')}
              />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteBranch(deleting.id)}
        title="Delete Branch"
        description={`Remove "${deleting?.name}" from the branch directory? Related historical records will remain retained for auditing.`}
        confirmLabel="Delete Branch"
      />
    </div>
  );
};
