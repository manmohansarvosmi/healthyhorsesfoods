import React, { useMemo, useState } from 'react';
import { Plus, QrCode, Check, AlertTriangle, Truck } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { DeliveryOrder, MealSlot } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { StatusText } from '../../components/ui/StatusText';
import { todayISO } from '../../utils/format';

export const DeliveryPage: React.FC = () => {
  const { state, selectedBranchId, createDelivery, updateDeliveryStatus } = useApp();
  const [createOpen, setCreateOpen] = useState(false);
  const [qrOrder, setQrOrder] = useState<DeliveryOrder | null>(null);
  const [failOrder, setFailOrder] = useState<DeliveryOrder | null>(null);
  const [failReason, setFailReason] = useState('Patient away for diagnostic scan');

  const [hospId, setHospId] = useState(state.hospitals[0]?.id || '');
  const [ward, setWard] = useState('CCU-A');
  const [patientName, setPatientName] = useState('');
  const [mealSlot, setMealSlot] = useState<MealSlot>('Lunch');
  const [trays, setTrays] = useState('20');
  const [staffId, setStaffId] = useState(state.employees.find((e) => e.departmentId === 'dept-del')?.id || state.employees[0]?.id || '');

  const deliveries = useMemo(
    () => state.deliveries.filter((d) => selectedBranchId === 'ALL' || d.branchId === selectedBranchId),
    [state.deliveries, selectedBranchId]
  );

  return (
    <div className="space-y-3.5">
      <PageHeader
        icon={<Truck className="h-4 w-4 text-teal-700" />}
        title="Delivery & Dispatch"
        subtitle="Ward-wise & patient-wise dispatch planning, staff assignment, QR verification, and returns"
        actions={
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> Schedule Delivery
          </Button>
        }
      />

      <DataTable
        data={deliveries}
        exportFilename="delivery_manifest"
        exportTitle="Ward Meal Delivery Manifest"
        columns={[
          { key: 'deliveryNo', header: 'Delivery No.', render: (r) => <span className="font-mono text-xs font-medium text-navy-900">{r.deliveryNo}</span> },
          {
            key: 'hospitalId',
            header: 'Hospital & Ward',
            render: (r) => (
              <div>
                <p className="font-medium text-xs text-navy-900">{state.hospitals.find((h) => h.id === r.hospitalId)?.name}</p>
                <p className="text-[0.6875rem] text-slate-500">{r.ward}{r.patientName ? ` · ${r.patientName}` : ''}</p>
              </div>
            ),
          },
          { key: 'mealSlot', header: 'Meal' },
          { key: 'traysCount', header: 'Trays', align: 'right', render: (r) => <span className="font-mono font-semibold">{r.traysCount}</span> },
          { key: 'assignedStaffId', header: 'Assigned Staff', render: (r) => state.employees.find((e) => e.id === r.assignedStaffId)?.name || '—' },
          { key: 'qrCode', header: 'QR Ref', render: (r) => <span className="font-mono text-xs text-slate-500">{r.qrCode}</span> },
          { key: 'status', header: 'Status', render: (r) => <StatusText status={r.status} /> },
          {
            key: 'actions',
            header: 'Verification',
            align: 'right',
            render: (r) => (
              <div className="inline-flex gap-1">
                {r.status === 'Planned' && (
                  <Button size="sm" variant="outline" onClick={() => updateDeliveryStatus(r.id, 'Dispatched')}>Dispatch</Button>
                )}
                {(r.status === 'Planned' || r.status === 'Dispatched') && (
                  <>
                    <Button size="sm" variant="accent" onClick={() => setQrOrder(r)}>
                      <QrCode className="h-3.5 w-3.5" /> Verify QR
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setFailOrder(r)}>
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                    </Button>
                  </>
                )}
                {r.status === 'Failed' && (
                  <Button size="sm" variant="outline" onClick={() => updateDeliveryStatus(r.id, 'Returned')}>Mark Returned</Button>
                )}
              </div>
            ),
          },
        ]}
      />

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Schedule Ward Delivery"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                const hosp = state.hospitals.find((h) => h.id === hospId);
                createDelivery({
                  branchId: hosp?.branchId || 'br-mum',
                  hospitalId: hospId,
                  ward,
                  patientName: patientName || undefined,
                  mealSlot,
                  date: todayISO(),
                  traysCount: Number(trays) || 1,
                  assignedStaffId: staffId,
                });
                setCreateOpen(false);
              }}
            >
              Schedule
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select label="Hospital" value={hospId} onChange={(e) => setHospId(e.target.value)} options={state.hospitals.map((h) => ({ label: h.name, value: h.id }))} />
          <Input label="Ward" value={ward} onChange={(e) => setWard(e.target.value)} />
          <Input label="Patient Name (optional)" value={patientName} onChange={(e) => setPatientName(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Meal Slot" value={mealSlot} onChange={(e) => setMealSlot(e.target.value as MealSlot)} options={['Breakfast', 'Lunch', 'Snacks', 'Dinner'].map((m) => ({ label: m, value: m }))} />
            <Input label="Trays Count" type="number" value={trays} onChange={(e) => setTrays(e.target.value)} />
          </div>
          <Select label="Delivery Staff" value={staffId} onChange={(e) => setStaffId(e.target.value)} options={state.employees.map((e) => ({ label: e.name, value: e.id }))} />
        </div>
      </Modal>

      {/* QR Verification Modal */}
      <Modal
        open={!!qrOrder}
        onClose={() => setQrOrder(null)}
        title={`QR Delivery Verification (${qrOrder?.deliveryNo})`}
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setQrOrder(null)}>Cancel</Button>
            <Button
              variant="accent"
              size="sm"
              onClick={() => {
                if (qrOrder) updateDeliveryStatus(qrOrder.id, 'Delivered');
                setQrOrder(null);
              }}
            >
              <Check className="h-3.5 w-3.5" /> Confirm Handover
            </Button>
          </>
        }
      >
        {qrOrder && (
          <div className="text-center space-y-3 py-2">
            {/* Clean deterministic inline SVG QR matrix visual */}
            <svg viewBox="0 0 120 120" className="mx-auto h-36 w-36 rounded border border-slate-200 p-2 bg-white">
              <rect x="8" y="8" width="28" height="28" fill="#18181f" />
              <rect x="14" y="14" width="16" height="16" fill="#fff" />
              <rect x="18" y="18" width="8" height="8" fill="#18181f" />
              <rect x="84" y="8" width="28" height="28" fill="#18181f" />
              <rect x="90" y="14" width="16" height="16" fill="#fff" />
              <rect x="94" y="18" width="8" height="8" fill="#18181f" />
              <rect x="8" y="84" width="28" height="28" fill="#18181f" />
              <rect x="14" y="90" width="16" height="16" fill="#fff" />
              <rect x="18" y="94" width="8" height="8" fill="#18181f" />
              {[44, 56, 68, 80].map((x) =>
                [44, 56, 68, 80, 92].map((y) =>
                  (x + y) % 16 === 0 ? <rect key={`${x}-${y}`} x={x} y={y} width="9" height="9" fill="#b50b76" /> : <rect key={`${x}-${y}`} x={x} y={y} width="9" height="9" fill="#18181f" opacity="0.2" />
                )
              )}
            </svg>
            <p className="font-mono text-sm font-semibold text-navy-900">{qrOrder.qrCode}</p>
            <p className="text-xs text-slate-500">
              {qrOrder.ward} · {qrOrder.traysCount} tray(s) · {qrOrder.mealSlot}
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={!!failOrder}
        onClose={() => setFailOrder(null)}
        title={`Log Failed Delivery (${failOrder?.deliveryNo})`}
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setFailOrder(null)}>Cancel</Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                if (failOrder) updateDeliveryStatus(failOrder.id, 'Failed', failReason);
                setFailOrder(null);
              }}
            >
              Mark Failed
            </Button>
          </>
        }
      >
        <Input label="Failure Reason" value={failReason} onChange={(e) => setFailReason(e.target.value)} />
      </Modal>
    </div>
  );
};
