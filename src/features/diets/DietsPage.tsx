import React, { useMemo, useState } from 'react';
import { Plus, Check, X } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { MealSlot } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { Tabs } from '../../components/ui/Tabs';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { StatusText } from '../../components/ui/StatusText';
import { formatCurrency, todayISO } from '../../utils/format';

export const DietsPage: React.FC = () => {
  const {
    state,
    selectedBranchId,
    addDietOrder,
    updateDietOrderStatus,
    addDietChangeRequest,
    reviewDietChangeRequest,
    addDietType,
  } = useApp();

  const [tab, setTab] = useState('orders');
  const [orderModal, setOrderModal] = useState(false);
  const [changeModal, setChangeModal] = useState(false);
  const [typeModal, setTypeModal] = useState(false);

  // Order form
  const [orderType, setOrderType] = useState<'Bulk' | 'Individual'>('Bulk');
  const [hospitalId, setHospitalId] = useState(state.hospitals[0]?.id || '');
  const [ward, setWard] = useState('General Ward');
  const [dietTypeId, setDietTypeId] = useState(state.dietTypes[0]?.id || '');
  const [mealSlot, setMealSlot] = useState<MealSlot>('Lunch');
  const [servings, setServings] = useState('100');

  // Change request form
  const [chgPatientId, setChgPatientId] = useState(state.patients[0]?.id || '');
  const [chgToDietId, setChgToDietId] = useState(state.dietTypes[1]?.id || '');
  const [chgMeal, setChgMeal] = useState<MealSlot>('Dinner');
  const [chgReason, setChgReason] = useState('');

  // Diet type form
  const [dtName, setDtName] = useState('');
  const [dtCat, setDtCat] = useState(state.dietCategories[0]?.id || '');
  const [dtCal, setDtCal] = useState('1800');
  const [dtProt, setDtProt] = useState('65');
  const [dtRate, setDtRate] = useState('125');

  const branchMatch = (bid: string) => selectedBranchId === 'ALL' || bid === selectedBranchId;
  const orders = useMemo(() => state.dietOrders.filter((o) => branchMatch(o.branchId)), [state.dietOrders, selectedBranchId]);
  const changes = useMemo(() => state.dietChangeRequests.filter((c) => branchMatch(c.branchId)), [state.dietChangeRequests, selectedBranchId]);

  return (
    <div className="space-y-3.5">
      <PageHeader
        title="Diet & Meal Management"
        subtitle="Therapeutic diet masters, meal schedules, bulk & individual ward orders, and diet change approvals"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setChangeModal(true)}>
              Diet Change Request
            </Button>
            <Button variant="primary" size="sm" onClick={() => setOrderModal(true)}>
              <Plus className="h-4 w-4" />
              New Meal Order
            </Button>
          </div>
        }
      />

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: 'orders', label: 'Meal Orders', count: orders.length },
          { id: 'changes', label: 'Diet Change Requests', count: changes.filter((c) => c.status === 'Pending').length },
          { id: 'schedules', label: 'Meal Schedules' },
          { id: 'types', label: 'Categories & Diet Types', count: state.dietTypes.length },
        ]}
      />

      {tab === 'orders' && (
        <DataTable
          data={orders}
          searchPlaceholder="Search order no, ward, or meal slot..."
          exportFilename="diet_orders"
          exportTitle="Patient Diet & Meal Orders"
          columns={[
            { key: 'orderNo', header: 'Order No.', render: (r) => <span className="font-mono text-xs font-medium text-navy-900">{r.orderNo}</span> },
            { key: 'date', header: 'Date', render: (r) => <span className="font-mono text-xs">{r.date}</span> },
            { key: 'orderType', header: 'Type' },
            { key: 'ward', header: 'Ward / Hospital', render: (r) => <div><p className="text-xs font-medium">{r.ward || 'Patient'}</p><p className="text-[0.6875rem] text-slate-500">{state.hospitals.find((h) => h.id === r.hospitalId)?.name}</p></div> },
            { key: 'dietTypeId', header: 'Diet Type', render: (r) => state.dietTypes.find((d) => d.id === r.dietTypeId)?.name || r.dietTypeId },
            { key: 'mealSlot', header: 'Meal' },
            { key: 'servings', header: 'Servings', align: 'right', render: (r) => <span className="font-mono font-semibold">{r.servings}</span> },
            { key: 'status', header: 'Status', render: (r) => <StatusText status={r.status} /> },
            {
              key: 'actions',
              header: 'Advance',
              align: 'right',
              render: (r) => {
                const nextMap: Record<string, typeof r.status | null> = {
                  Scheduled: 'Queued for Kitchen',
                  'Queued for Kitchen': 'Prepared',
                  Prepared: 'Dispatched',
                  Dispatched: 'Delivered',
                  Delivered: null,
                };
                const next = nextMap[r.status];
                return next ? (
                  <Button size="sm" variant="outline" onClick={() => updateDietOrderStatus(r.id, next)}>
                    Mark {next.split(' ')[0]}
                  </Button>
                ) : (
                  <span className="text-xs text-slate-400">Done</span>
                );
              },
            },
          ]}
        />
      )}

      {tab === 'changes' && (
        <DataTable
          data={changes}
          columns={[
            { key: 'patientId', header: 'Patient', render: (r) => state.patients.find((p) => p.id === r.patientId)?.name || r.patientId },
            { key: 'fromDietTypeId', header: 'From Diet', render: (r) => state.dietTypes.find((d) => d.id === r.fromDietTypeId)?.name },
            { key: 'toDietTypeId', header: 'To Diet', render: (r) => <span className="font-medium text-teal-700">{state.dietTypes.find((d) => d.id === r.toDietTypeId)?.name}</span> },
            { key: 'effectiveMeal', header: 'Effective Meal' },
            { key: 'reason', header: 'Clinical Reason', className: 'max-w-[13.75rem] truncate' },
            { key: 'status', header: 'Status', render: (r) => <StatusText status={r.status} /> },
            {
              key: 'actions',
              header: 'Decision',
              align: 'right',
              render: (r) =>
                r.status === 'Pending' ? (
                  <div className="inline-flex gap-1">
                    <Button size="sm" variant="accent" onClick={() => reviewDietChangeRequest(r.id, 'Approved')}><Check className="h-3.5 w-3.5" /></Button>
                    <Button size="sm" variant="outline" onClick={() => reviewDietChangeRequest(r.id, 'Rejected')}><X className="h-3.5 w-3.5" /></Button>
                  </div>
                ) : '—',
            },
          ]}
        />
      )}

      {tab === 'schedules' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {state.mealSchedules.map((ms) => (
            <div key={ms.id} className="rounded-lg border border-slate-200 bg-white p-5 space-y-2">
              <h3 className="font-display text-base font-semibold text-navy-900">{ms.slot}</h3>
              <div className="text-xs space-y-1 text-slate-600">
                <div className="flex justify-between"><span>Ward Order Cutoff</span><span className="font-mono font-medium text-navy-900">{ms.wardCutoffTime}</span></div>
                <div className="flex justify-between"><span>Kitchen Prep Start</span><span className="font-mono">{ms.preparationStart}</span></div>
                <div className="flex justify-between"><span>Ward Dispatch Time</span><span className="font-mono text-teal-700 font-medium">{ms.dispatchTime}</span></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'types' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" variant="outline" onClick={() => setTypeModal(true)}>
              <Plus className="h-3.5 w-3.5" /> Add Diet Type
            </Button>
          </div>
          <DataTable
            data={state.dietTypes}
            columns={[
              { key: 'name', header: 'Diet Name', render: (r) => <span className="font-medium text-navy-900">{r.name}</span> },
              { key: 'categoryId', header: 'Category', render: (r) => state.dietCategories.find((c) => c.id === r.categoryId)?.name },
              { key: 'caloriesTarget', header: 'Calories', align: 'right', render: (r) => <span className="font-mono">{r.caloriesTarget} kcal</span> },
              { key: 'proteinGrams', header: 'Protein', align: 'right', render: (r) => <span className="font-mono">{r.proteinGrams} g</span> },
              { key: 'sodiumMg', header: 'Sodium', align: 'right', render: (r) => <span className="font-mono">{r.sodiumMg} mg</span> },
              { key: 'ratePerMeal', header: 'Base Rate', align: 'right', render: (r) => <span className="font-mono">{formatCurrency(r.ratePerMeal)}</span> },
              { key: 'suitableFor', header: 'Clinical Ward' },
            ]}
          />
        </div>
      )}

      {/* New Meal Order Modal */}
      <Modal
        open={orderModal}
        onClose={() => setOrderModal(false)}
        title="Create Bulk or Individual Diet Order"
        subtitle="Creates kitchen demand without deducting raw material inventory directly."
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setOrderModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                const hosp = state.hospitals.find((h) => h.id === hospitalId);
                addDietOrder({
                  date: todayISO(),
                  branchId: hosp?.branchId || 'br-mum',
                  hospitalId,
                  orderType,
                  ward,
                  dietTypeId,
                  mealSlot,
                  servings: Number(servings) || 1,
                  status: 'Scheduled',
                });
                setOrderModal(false);
              }}
            >
              Create Order
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select label="Order Type" value={orderType} onChange={(e) => setOrderType(e.target.value as 'Bulk')} options={[{ label: 'Bulk Ward Order', value: 'Bulk' }, { label: 'Individual Patient Order', value: 'Individual' }]} />
          <Select label="Hospital" value={hospitalId} onChange={(e) => setHospitalId(e.target.value)} options={state.hospitals.map((h) => ({ label: h.name, value: h.id }))} />
          <Input label="Ward / Unit" value={ward} onChange={(e) => setWard(e.target.value)} />
          <Select label="Meal Slot" value={mealSlot} onChange={(e) => setMealSlot(e.target.value as MealSlot)} options={['Breakfast', 'Lunch', 'Snacks', 'Dinner'].map((m) => ({ label: m, value: m }))} />
          <Select label="Diet Type" value={dietTypeId} onChange={(e) => setDietTypeId(e.target.value)} options={state.dietTypes.map((d) => ({ label: d.name, value: d.id }))} />
          <Input label="Servings Count" type="number" value={servings} onChange={(e) => setServings(e.target.value)} />
        </div>
      </Modal>

      {/* Diet Change Request Modal */}
      <Modal
        open={changeModal}
        onClose={() => setChangeModal(false)}
        title="Submit Diet Change Request"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setChangeModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                const pat = state.patients.find((p) => p.id === chgPatientId);
                if (!pat) return;
                addDietChangeRequest({
                  patientId: pat.id,
                  branchId: pat.branchId,
                  fromDietTypeId: pat.dietTypeId,
                  toDietTypeId: chgToDietId,
                  requestedBy: pat.attendingDoctor,
                  reason: chgReason || 'Doctor clinical update',
                  effectiveMeal: chgMeal,
                });
                setChangeModal(false);
              }}
            >
              Submit Request
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select label="Patient" value={chgPatientId} onChange={(e) => setChgPatientId(e.target.value)} options={state.patients.filter((p) => p.status === 'Admitted').map((p) => ({ label: `${p.name} (${p.ward})`, value: p.id }))} />
          <Select label="New Diet Type" value={chgToDietId} onChange={(e) => setChgToDietId(e.target.value)} options={state.dietTypes.map((d) => ({ label: d.name, value: d.id }))} />
          <Select label="Effective Meal" value={chgMeal} onChange={(e) => setChgMeal(e.target.value as MealSlot)} options={['Breakfast', 'Lunch', 'Snacks', 'Dinner'].map((m) => ({ label: m, value: m }))} />
          <Input label="Clinical Reason" value={chgReason} onChange={(e) => setChgReason(e.target.value)} />
        </div>
      </Modal>

      {/* Add Diet Type Modal */}
      <Modal
        open={typeModal}
        onClose={() => setTypeModal(false)}
        title="Add Diet Type"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setTypeModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                if (!dtName.trim()) return;
                addDietType({
                  id: `dt-${Date.now().toString(36)}`,
                  name: dtName,
                  categoryId: dtCat,
                  caloriesTarget: Number(dtCal) || 1800,
                  proteinGrams: Number(dtProt) || 60,
                  sodiumMg: 1600,
                  ratePerMeal: Number(dtRate) || 120,
                  suitableFor: 'General Ward',
                });
                setDtName('');
                setTypeModal(false);
              }}
            >
              Save Diet Type
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input label="Diet Name" value={dtName} onChange={(e) => setDtName(e.target.value)} placeholder="e.g. High-Fiber Cardiac Veg" />
          <Select label="Category" value={dtCat} onChange={(e) => setDtCat(e.target.value)} options={state.dietCategories.map((c) => ({ label: c.name, value: c.id }))} />
          <div className="grid grid-cols-3 gap-2">
            <Input label="Calories" type="number" value={dtCal} onChange={(e) => setDtCal(e.target.value)} />
            <Input label="Protein (g)" type="number" value={dtProt} onChange={(e) => setDtProt(e.target.value)} />
            <Input label="Rate (₹)" type="number" value={dtRate} onChange={(e) => setDtRate(e.target.value)} />
          </div>
        </div>
      </Modal>
    </div>
  );
};
