import React, { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { HospitalCustomer } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { DataTable, ColumnDef } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { StatusText } from '../../components/ui/StatusText';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { formatCurrency } from '../../utils/format';

const hospitalSchema = z.object({
  code: z.string().min(3),
  name: z.string().min(3),
  branchId: z.string().min(1),
  city: z.string().min(2),
  contactPerson: z.string().min(2),
  phone: z.string().min(8),
  email: z.string().email(),
  bedCount: z.coerce.number().min(10),
  contractNumber: z.string().min(3),
  contractStart: z.string().min(4),
  contractEnd: z.string().min(4),
  ratePerPatientDay: z.coerce.number().min(50),
  creditDays: z.coerce.number().min(0),
  hmsIntegrationStatus: z.enum(['Ready', 'Connected', 'Manual']),
  status: z.enum(['Active', 'Pending Renewal', 'Inactive']),
});

type HospitalForm = z.infer<typeof hospitalSchema>;

export const HospitalsPage: React.FC = () => {
  const { state, selectedBranchId, upsertHospital, deleteHospital } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<HospitalCustomer | null>(null);
  const [deleting, setDeleting] = useState<HospitalCustomer | null>(null);

  const filtered = useMemo(
    () => state.hospitals.filter((h) => selectedBranchId === 'ALL' || h.branchId === selectedBranchId),
    [state.hospitals, selectedBranchId]
  );

  const { register, handleSubmit, reset, formState: { errors } } = useForm<HospitalForm>({
    resolver: zodResolver(hospitalSchema) as never,
  });

  const openCreate = () => {
    setEditing(null);
    reset({
      code: `HOSP-00${state.hospitals.length + 1}`,
      name: '',
      branchId: selectedBranchId === 'ALL' ? state.branches[0]?.id || '' : selectedBranchId,
      city: '',
      contactPerson: '',
      phone: '',
      email: '',
      bedCount: 250,
      contractNumber: '',
      contractStart: '2026-01-01',
      contractEnd: '2027-12-31',
      ratePerPatientDay: 460,
      creditDays: 30,
      hmsIntegrationStatus: 'Ready',
      status: 'Active',
    });
    setModalOpen(true);
  };

  const openEdit = (h: HospitalCustomer) => {
    setEditing(h);
    reset(h);
    setModalOpen(true);
  };

  const onSubmit = (data: HospitalForm) => {
    upsertHospital({ ...data, id: editing?.id || `hosp-${Date.now().toString(36)}` });
    setModalOpen(false);
  };

  const columns: ColumnDef<HospitalCustomer>[] = [
    { key: 'code', header: 'Code', sortable: true, render: (r) => <span className="font-mono text-xs">{r.code}</span> },
    {
      key: 'name',
      header: 'Hospital Name',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-medium text-navy-900">{r.name}</p>
          <p className="text-xs text-slate-500">{r.contractNumber} · {r.city}</p>
        </div>
      ),
    },
    {
      key: 'branchId',
      header: 'Serving Branch',
      render: (r) => state.branches.find((b) => b.id === r.branchId)?.code || r.branchId,
      exportValue: (r) => state.branches.find((b) => b.id === r.branchId)?.name || r.branchId,
    },
    { key: 'bedCount', header: 'Beds', align: 'right', sortable: true },
    { key: 'ratePerPatientDay', header: 'Rate / Patient-Day', align: 'right', sortable: true, render: (r) => <span className="font-mono">{formatCurrency(r.ratePerPatientDay)}</span> },
    { key: 'hmsIntegrationStatus', header: 'HMS Link', render: (r) => <StatusText status={r.hmsIntegrationStatus} /> },
    { key: 'status', header: 'Status', render: (r) => <StatusText status={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <button type="button" onClick={() => openEdit(r)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-900" aria-label="Edit hospital">
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => setDeleting(r)} className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600" aria-label="Delete hospital">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-3.5">
      <PageHeader
        title="Hospitals & Customers"
        subtitle="Partner hospital contracts, bed capacities, daily patient-meal rates, and HMS integration readiness"
        actions={
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Hospital
          </Button>
        }
      />
      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search hospital name, contract, or city..."
        exportFilename="hospitals_contracts"
        exportTitle="Hospital Customers & Contracts"
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Hospital Contract' : 'Add Hospital Customer'}
        size="lg"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={handleSubmit(onSubmit)}>Save Hospital</Button>
          </>
        }
      >
        <form className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Code" error={errors.code?.message} {...register('code')} />
          <Input label="Hospital Name" error={errors.name?.message} {...register('name')} />
          <Select label="Serving Branch" options={state.branches.map((b) => ({ label: `${b.code} — ${b.name}`, value: b.id }))} {...register('branchId')} />
          <Input label="City" error={errors.city?.message} {...register('city')} />
          <Input label="Contact Person" error={errors.contactPerson?.message} {...register('contactPerson')} />
          <Input label="Email" error={errors.email?.message} {...register('email')} />
          <Input label="Phone" error={errors.phone?.message} {...register('phone')} />
          <Input label="Bed Count" type="number" error={errors.bedCount?.message} {...register('bedCount')} />
          <Input label="Contract Number" error={errors.contractNumber?.message} {...register('contractNumber')} />
          <Input label="Rate / Patient-Day (₹)" type="number" error={errors.ratePerPatientDay?.message} {...register('ratePerPatientDay')} />
          <Input label="Contract Start" type="date" {...register('contractStart')} />
          <Input label="Contract End" type="date" {...register('contractEnd')} />
          <Input label="Credit Days" type="number" {...register('creditDays')} />
          <Select
            label="HMS Integration Status"
            options={[
              { label: 'Ready', value: 'Ready' },
              { label: 'Connected', value: 'Connected' },
              { label: 'Manual', value: 'Manual' },
            ]}
            {...register('hmsIntegrationStatus')}
          />
          <Select
            label="Contract Status"
            options={[
              { label: 'Active', value: 'Active' },
              { label: 'Pending Renewal', value: 'Pending Renewal' },
              { label: 'Inactive', value: 'Inactive' },
            ]}
            {...register('status')}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteHospital(deleting.id)}
        title="Delete Hospital"
        description={`Remove "${deleting?.name}"? Existing invoices will remain in financial history.`}
        confirmLabel="Delete"
      />
    </div>
  );
};
