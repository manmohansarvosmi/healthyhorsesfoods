import React, { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus,
  Pencil,
  LogOut,
  Eye,
  Server,
  Hash,
  User,
  Calendar,
  GitBranch,
  Building2,
  BedDouble,
  Stethoscope,
  Utensils,
  Ban,
  AlertTriangle,
  FileText,
  Save,
  UserPlus,
  HeartPulse,
  ShieldAlert,
  DoorOpen,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Patient } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { DataTable, ColumnDef } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Avatar } from '../../components/ui/Avatar';
import { StatusText } from '../../components/ui/StatusText';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { API_ENDPOINTS } from '../../api/endpoints';
import { todayISO } from '../../utils/format';

const patientSchema = z.object({
  mrn: z.string().min(4),
  hmsPatientId: z.string().min(3),
  name: z.string().min(2),
  age: z.coerce.number().min(0).max(120),
  gender: z.enum(['Male', 'Female', 'Other']),
  branchId: z.string().min(1),
  hospitalId: z.string().min(1),
  ward: z.string().min(1),
  bedNo: z.string().min(1),
  admissionDate: z.string().min(4),
  attendingDoctor: z.string().min(2),
  dietTypeId: z.string().min(1),
  restrictionsText: z.string().optional(),
  allergiesText: z.string().optional(),
  specialInstructions: z.string().optional(),
});

type PatientForm = z.infer<typeof patientSchema>;

export const PatientsPage: React.FC = () => {
  const { state, selectedBranchId, upsertPatient, dischargePatient } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Patient | null>(null);
  const [viewing, setViewing] = useState<Patient | null>(null);
  const [discharging, setDischarging] = useState<Patient | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Admitted' | 'Discharged'>('ALL');

  const filtered = useMemo(
    () =>
      state.patients.filter(
        (p) =>
          (selectedBranchId === 'ALL' || p.branchId === selectedBranchId) &&
          (statusFilter === 'ALL' || p.status === statusFilter)
      ),
    [state.patients, selectedBranchId, statusFilter]
  );

  const { register, handleSubmit, reset, formState: { errors } } = useForm<PatientForm>({
    resolver: zodResolver(patientSchema) as never,
  });

  const openCreate = () => {
    setEditing(null);
    const defaultBranch = selectedBranchId === 'ALL' ? state.branches[0]?.id || '' : selectedBranchId;
    const defaultHosp = state.hospitals.find((h) => h.branchId === defaultBranch) || state.hospitals[0];
    reset({
      mrn: `MRN-${Math.floor(91000 + Math.random() * 8999)}`,
      hmsPatientId: `HMS-${Math.floor(1000 + Math.random() * 8999)}`,
      name: '',
      age: 45,
      gender: 'Male',
      branchId: defaultBranch,
      hospitalId: defaultHosp?.id || '',
      ward: 'General-1',
      bedNo: '01',
      admissionDate: todayISO(),
      attendingDoctor: 'Dr. ',
      dietTypeId: state.dietTypes[0]?.id || '',
      restrictionsText: '',
      allergiesText: '',
      specialInstructions: '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Patient) => {
    setEditing(p);
    reset({
      mrn: p.mrn,
      hmsPatientId: p.hmsPatientId,
      name: p.name,
      age: p.age,
      gender: p.gender,
      branchId: p.branchId,
      hospitalId: p.hospitalId,
      ward: p.ward,
      bedNo: p.bedNo,
      admissionDate: p.admissionDate,
      attendingDoctor: p.attendingDoctor,
      dietTypeId: p.dietTypeId,
      restrictionsText: p.restrictions.join(', '),
      allergiesText: p.allergies.join(', '),
      specialInstructions: p.specialInstructions,
    });
    setModalOpen(true);
  };

  const onSubmit = (data: PatientForm) => {
    const dt = state.dietTypes.find((d) => d.id === data.dietTypeId);
    upsertPatient({
      id: editing?.id || `pat-${Date.now().toString(36)}`,
      mrn: data.mrn,
      hmsPatientId: data.hmsPatientId,
      name: data.name,
      age: data.age,
      gender: data.gender,
      branchId: data.branchId,
      hospitalId: data.hospitalId,
      ward: data.ward,
      bedNo: data.bedNo,
      admissionDate: data.admissionDate,
      dischargeDate: editing?.dischargeDate,
      attendingDoctor: data.attendingDoctor,
      dietCategoryId: dt?.categoryId || state.dietCategories[0]?.id || '',
      dietTypeId: data.dietTypeId,
      restrictions: (data.restrictionsText || '').split(',').map((s) => s.trim()).filter(Boolean),
      allergies: (data.allergiesText || '').split(',').map((s) => s.trim()).filter(Boolean),
      specialInstructions: data.specialInstructions || '',
      status: editing?.status || 'Admitted',
    });
    setModalOpen(false);
  };

  const columns: ColumnDef<Patient>[] = [
    { key: 'mrn', header: 'MRN / HMS ID', render: (r) => <div><p className="font-mono text-xs font-medium text-navy-900">{r.mrn}</p><p className="font-mono text-[0.6875rem] text-slate-500">{r.hmsPatientId}</p></div> },
    {
      key: 'name',
      header: 'Patient',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-medium text-navy-900">{r.name}</p>
          <p className="text-xs text-slate-500">{r.age}y · {r.gender} · {r.attendingDoctor}</p>
        </div>
      ),
    },
    {
      key: 'ward',
      header: 'Hospital & Bed',
      render: (r) => {
        const h = state.hospitals.find((x) => x.id === r.hospitalId);
        return (
          <div>
            <p className="text-xs text-slate-800">{h?.name || r.hospitalId}</p>
            <p className="text-[0.6875rem] text-slate-500">Ward {r.ward} · Bed {r.bedNo}</p>
          </div>
        );
      },
    },
    {
      key: 'dietTypeId',
      header: 'Diet & Restrictions',
      render: (r) => {
        const dt = state.dietTypes.find((d) => d.id === r.dietTypeId);
        return (
          <div>
            <p className="text-xs font-medium text-teal-700">{dt?.name || r.dietTypeId}</p>
            <p className="text-[0.6875rem] text-slate-500 truncate max-w-[12.5rem]">
              {r.restrictions.length > 0 ? r.restrictions.join(', ') : 'No restrictions'}
            </p>
          </div>
        );
      },
    },
    { key: 'status', header: 'Status', render: (r) => <StatusText status={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <button type="button" onClick={() => setViewing(r)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" title="View profile">
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => openEdit(r)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" title="Edit">
            <Pencil className="h-3.5 w-3.5" />
          </button>
          {r.status === 'Admitted' && (
            <button type="button" onClick={() => setDischarging(r)} className="rounded p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-700" title="Discharge">
              <LogOut className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-3.5">
      <PageHeader
        icon={<Stethoscope className="h-4 w-4 text-teal-700" />}
        title="Patient Management"
        subtitle="Admissions, ward & bed assignments, therapeutic diet profiles, restrictions, and discharge"
        actions={
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Admit Patient
          </Button>
        }
      />

      <div className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
        <Server className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-navy-900">External HMS Integration Ready: </span>
          Patient records retain <span className="font-mono">hmsPatientId</span> for HL7/FHIR sync via{' '}
          <span className="font-mono text-navy-800">{API_ENDPOINTS.hmsSync}</span> when connected to the Spring Boot backend.
        </div>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search patient name, MRN, ward, or HMS ID..."
        exportFilename="patients_census"
        exportTitle="Hospital Patient Diet Census"
        toolbarExtra={
          <div className="flex items-center gap-1 rounded-md bg-slate-100 p-0.5">
            {(['ALL', 'Admitted', 'Discharged'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded px-2.5 py-1 text-xs font-medium ${statusFilter === st ? 'bg-white text-navy-900 shadow-xs' : 'text-slate-600'}`}
              >
                {st === 'ALL' ? 'All' : st}
              </button>
            ))}
          </div>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Patient · ${editing.name}` : 'Admit New Patient'}
        subtitle={
          editing
            ? `Update ward assignment, doctor, or therapeutic diet plan (${editing.mrn})`
            : 'Register patient identity, hospital bed assignment, and clinical dietary restrictions'
        }
        icon={editing ? <Pencil className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
        size="lg"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSubmit(onSubmit)}>
              <Save className="h-3.5 w-3.5" />
              {editing ? 'Update Patient' : 'Save Patient'}
            </Button>
          </>
        }
      >
        <form className="space-y-4">
          {/* Section 1: Identity & Admission */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 space-y-3.5">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-200/70">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-navy-50 text-navy-700 border border-navy-100">
                <User className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-bold text-navy-900">Patient Identity &amp; Admission</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Input
                label="MRN Number"
                icon={<Hash className="h-3.5 w-3.5" />}
                placeholder="MRN-95244"
                error={errors.mrn?.message}
                {...register('mrn')}
              />
              <Input
                label="HMS Patient ID"
                icon={<Server className="h-3.5 w-3.5" />}
                placeholder="HMS-7837"
                error={errors.hmsPatientId?.message}
                {...register('hmsPatientId')}
              />
              <Input
                label="Patient Full Name"
                icon={<User className="h-3.5 w-3.5" />}
                placeholder="e.g. Rajesh Sharma"
                error={errors.name?.message}
                {...register('name')}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Age (Yrs)"
                  type="number"
                  icon={<HeartPulse className="h-3.5 w-3.5" />}
                  error={errors.age?.message}
                  {...register('age')}
                />
                <Select
                  label="Gender"
                  icon={<User className="h-3.5 w-3.5" />}
                  options={[
                    { label: 'Male', value: 'Male' },
                    { label: 'Female', value: 'Female' },
                    { label: 'Other', value: 'Other' },
                  ]}
                  {...register('gender')}
                />
              </div>
            </div>
          </div>

          {/* Section 2: Hospital & Bed Assignment */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 space-y-3.5">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-200/70">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-teal-50 text-teal-700 border border-teal-100">
                <Building2 className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-bold text-navy-900">Hospital, Ward &amp; Bed Assignment</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Select
                label="Kitchen Branch"
                icon={<GitBranch className="h-3.5 w-3.5" />}
                options={state.branches.map((b) => ({ label: b.name, value: b.id }))}
                {...register('branchId')}
              />
              <Select
                label="Hospital Facility"
                icon={<Building2 className="h-3.5 w-3.5" />}
                options={state.hospitals.map((h) => ({ label: h.name, value: h.id }))}
                {...register('hospitalId')}
              />
              <Input
                label="Ward"
                icon={<DoorOpen className="h-3.5 w-3.5" />}
                placeholder="e.g. General-1 / ICU-2"
                error={errors.ward?.message}
                {...register('ward')}
              />
              <Input
                label="Bed No."
                icon={<BedDouble className="h-3.5 w-3.5" />}
                placeholder="e.g. 01"
                error={errors.bedNo?.message}
                {...register('bedNo')}
              />
              <Input
                label="Admission Date"
                type="date"
                icon={<Calendar className="h-3.5 w-3.5" />}
                {...register('admissionDate')}
              />
              <Input
                label="Attending Doctor"
                icon={<Stethoscope className="h-3.5 w-3.5" />}
                placeholder="Dr. A. Kulkarni"
                error={errors.attendingDoctor?.message}
                {...register('attendingDoctor')}
              />
            </div>
          </div>

          {/* Section 3: Diet & Clinical Safety */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 space-y-3.5">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-200/70">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">
                <Utensils className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-bold text-navy-900">Clinical Diet &amp; Safety Restrictions</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Select
                label="Assigned Diet Type"
                icon={<Utensils className="h-3.5 w-3.5" />}
                options={state.dietTypes.map((d) => ({
                  label: `${d.name} (${d.caloriesTarget} kcal)`,
                  value: d.id,
                }))}
                {...register('dietTypeId')}
              />
              <Input
                label="Restrictions (comma separated)"
                icon={<Ban className="h-3.5 w-3.5" />}
                placeholder="No Salt, Low Sugar"
                {...register('restrictionsText')}
              />
              <Input
                label="Allergies (comma separated)"
                icon={<AlertTriangle className="h-3.5 w-3.5" />}
                placeholder="Peanuts, Lactose"
                {...register('allergiesText')}
              />
              <Input
                label="Special Kitchen Instructions"
                icon={<FileText className="h-3.5 w-3.5" />}
                placeholder="Soft consistency, serve warm"
                {...register('specialInstructions')}
              />
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.name || ''}
        subtitle={viewing ? `${viewing.mrn} · HMS ${viewing.hmsPatientId}` : ''}
        icon={viewing ? <Avatar name={viewing.name} size="sm" /> : undefined}
        footer={
          viewing ? (
            <>
              <Button variant="outline" size="sm" onClick={() => setViewing(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  const target = viewing;
                  setViewing(null);
                  openEdit(target);
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Patient
              </Button>
            </>
          ) : undefined
        }
      >
        {viewing && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3">
                <p className="inline-flex items-center gap-1 text-[0.6875rem] text-slate-500">
                  <BedDouble className="h-3 w-3" /> Ward / Bed
                </p>
                <p className="font-semibold text-navy-900 mt-1">{viewing.ward} · Bed {viewing.bedNo}</p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3">
                <p className="inline-flex items-center gap-1 text-[0.6875rem] text-slate-500">
                  <Stethoscope className="h-3 w-3" /> Attending Doctor
                </p>
                <p className="font-semibold text-navy-900 mt-1">{viewing.attendingDoctor}</p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3">
                <p className="inline-flex items-center gap-1 text-[0.6875rem] text-slate-500">
                  <Calendar className="h-3 w-3" /> Admission Date
                </p>
                <p className="font-mono font-semibold text-navy-900 mt-1">{viewing.admissionDate}</p>
              </div>
              <div className="rounded-xl border border-teal-200/70 bg-teal-50/50 p-3">
                <p className="inline-flex items-center gap-1 text-[0.6875rem] text-teal-700">
                  <Utensils className="h-3 w-3" /> Assigned Diet
                </p>
                <p className="font-semibold text-teal-800 mt-1">
                  {state.dietTypes.find((d) => d.id === viewing.dietTypeId)?.name}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-[0.6875rem] font-semibold text-slate-600">
                <Ban className="h-3.5 w-3.5 text-amber-600" /> Dietary Restrictions
              </p>
              {viewing.restrictions.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {viewing.restrictions.map((item) => (
                    <span key={item} className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[0.6875rem] font-semibold text-amber-800">
                      {item}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-slate-400">None reported</p>
              )}
            </div>

            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-[0.6875rem] font-semibold text-slate-600">
                <ShieldAlert className="h-3.5 w-3.5 text-red-600" /> Allergies
              </p>
              {viewing.allergies.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {viewing.allergies.map((item) => (
                    <span key={item} className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[0.6875rem] font-semibold text-red-700">
                      {item}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-slate-400">None reported</p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3">
              <p className="inline-flex items-center gap-1 text-[0.6875rem] text-slate-500">
                <FileText className="h-3 w-3" /> Kitchen Instructions
              </p>
              <p className="mt-1 text-slate-700 leading-relaxed">{viewing.specialInstructions || 'No special kitchen notes.'}</p>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!discharging}
        onClose={() => setDischarging(null)}
        onConfirm={() => discharging && dischargePatient(discharging.id)}
        title="Discharge Patient"
        description={`Mark ${discharging?.name} (${discharging?.mrn}) as discharged and stop future scheduled ward meal trays?`}
        confirmLabel="Confirm Discharge"
        danger={false}
      />
    </div>
  );
};
