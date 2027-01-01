import React, { useMemo, useState } from 'react';
import { Plus, CheckCircle2, ArrowRight, Factory } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { MealSlot, ProductionOrder } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { StatusText } from '../../components/ui/StatusText';
import { todayISO } from '../../utils/format';

export const ProductionPage: React.FC = () => {
  const {
    state,
    selectedBranchId,
    createProductionOrder,
    reserveProductionMaterial,
    issueProductionMaterial,
    completeProductionOrder,
  } = useApp();

  const [createOpen, setCreateOpen] = useState(false);
  const [recipeId, setRecipeId] = useState(state.recipes[0]?.id || '');
  const [mealSlot, setMealSlot] = useState<MealSlot>('Lunch');
  const [servings, setServings] = useState('500');

  const [qcOrder, setQcOrder] = useState<ProductionOrder | null>(null);
  const [actualServings, setActualServings] = useState('');
  const [wastageKg, setWastageKg] = useState('1.5');
  const [qcNotes, setQcNotes] = useState('Temperature 76°C, taste and sodium compliant.');

  const orders = useMemo(
    () => state.productionOrders.filter((p) => selectedBranchId === 'ALL' || p.branchId === selectedBranchId),
    [state.productionOrders, selectedBranchId]
  );

  return (
    <div className="space-y-3.5">
      <PageHeader
        icon={<Factory className="h-4 w-4 text-teal-700" />}
        title="Production Management"
        subtitle="Batch planning, FEFO material reservation vs issue, planned vs actual consumption, and QC approval"
        actions={
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Plan Production Batch
          </Button>
        }
      />

      <DataTable
        data={orders}
        searchPlaceholder="Search batch no or supervisor..."
        exportFilename="production_batches"
        exportTitle="Kitchen Production Orders"
        columns={[
          { key: 'batchNo', header: 'Batch No.', render: (r) => <span className="font-mono text-xs font-medium text-navy-900">{r.batchNo}</span> },
          { key: 'date', header: 'Date', render: (r) => <span className="font-mono text-xs">{r.date}</span> },
          { key: 'recipeId', header: 'Recipe', render: (r) => state.recipes.find((x) => x.id === r.recipeId)?.name || r.recipeId },
          { key: 'mealSlot', header: 'Meal' },
          {
            key: 'plannedServings',
            header: 'Planned / Actual',
            align: 'right',
            render: (r) => (
              <span className="font-mono text-xs">
                {r.plannedServings} / <strong className="text-navy-900">{r.actualServings || '—'}</strong>
              </span>
            ),
          },
          { key: 'wastageKg', header: 'Wastage (kg)', align: 'right', render: (r) => <span className="font-mono text-xs">{r.wastageKg}</span> },
          { key: 'status', header: 'Status', render: (r) => <StatusText status={r.status} /> },
          { key: 'qcStatus', header: 'QC', render: (r) => <StatusText status={r.qcStatus} /> },
          {
            key: 'actions',
            header: 'Workflow Step',
            align: 'right',
            render: (r) => {
              if (r.status === 'Planned') {
                return (
                  <Button size="sm" variant="outline" onClick={() => reserveProductionMaterial(r.id)}>
                    Reserve Stock
                  </Button>
                );
              }
              if (r.status === 'Material Reserved') {
                return (
                  <Button size="sm" variant="accent" onClick={() => issueProductionMaterial(r.id)}>
                    Issue to Kitchen <ArrowRight className="h-3 w-3" />
                  </Button>
                );
              }
              if (r.status === 'In Kitchen' || r.status === 'QC Pending') {
                return (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      setQcOrder(r);
                      setActualServings(String(r.actualServings || r.plannedServings));
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Complete &amp; QC
                  </Button>
                );
              }
              return <span className="text-xs text-slate-400">Closed</span>;
            },
          },
        ]}
      />

      {/* Planned vs Actual Consumption Card */}
      <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-3">
          <h3 className="text-sm font-semibold text-navy-900">Planned vs Actual Ingredient Consumption</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="px-4 py-2 font-semibold">Batch No.</th>
                <th className="px-4 py-2 font-semibold">Ingredient</th>
                <th className="px-4 py-2 font-semibold text-right">Planned</th>
                <th className="px-4 py-2 font-semibold text-right">Actual Issued</th>
                <th className="px-4 py-2 font-semibold text-right">Variance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.flatMap((o) =>
                o.actualConsumptions.map((c, idx) => {
                  const variance = Number((c.actualQty - c.plannedQty).toFixed(2));
                  return (
                    <tr key={`${o.id}-${idx}`}>
                      <td className="px-4 py-2 font-mono">{o.batchNo}</td>
                      <td className="px-4 py-2 font-medium text-navy-900">{state.items.find((i) => i.id === c.itemId)?.name || c.itemId}</td>
                      <td className="px-4 py-2 text-right font-mono">{c.plannedQty} {c.unit}</td>
                      <td className="px-4 py-2 text-right font-mono">{c.actualQty} {c.unit}</td>
                      <td className={`px-4 py-2 text-right font-mono font-semibold ${variance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                        {variance > 0 ? '+' : ''}{variance} {c.unit}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Plan Kitchen Production Order"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                const branchId = selectedBranchId === 'ALL' ? state.branches[0]?.id || 'br-mum' : selectedBranchId;
                createProductionOrder({
                  branchId,
                  date: todayISO(),
                  recipeId,
                  mealSlot,
                  plannedServings: Number(servings) || 100,
                  supervisorName: state.employees.find((e) => e.branchId === branchId)?.name || 'Supervisor',
                });
                setCreateOpen(false);
              }}
            >
              Create Batch
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select label="Recipe" value={recipeId} onChange={(e) => setRecipeId(e.target.value)} options={state.recipes.map((r) => ({ label: r.name, value: r.id }))} />
          <Select label="Meal Slot" value={mealSlot} onChange={(e) => setMealSlot(e.target.value as MealSlot)} options={['Breakfast', 'Lunch', 'Snacks', 'Dinner'].map((m) => ({ label: m, value: m }))} />
          <Input label="Planned Servings" type="number" value={servings} onChange={(e) => setServings(e.target.value)} />
        </div>
      </Modal>

      <Modal
        open={!!qcOrder}
        onClose={() => setQcOrder(null)}
        title={`QC & Complete (${qcOrder?.batchNo})`}
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => { if (qcOrder) completeProductionOrder(qcOrder.id, Number(actualServings) || 0, Number(wastageKg) || 0, false, qcNotes); setQcOrder(null); }}>
              Flag Rework
            </Button>
            <Button variant="accent" size="sm" onClick={() => { if (qcOrder) completeProductionOrder(qcOrder.id, Number(actualServings) || 0, Number(wastageKg) || 0, true, qcNotes); setQcOrder(null); }}>
              Pass QC &amp; Complete
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input label="Actual Servings Produced" type="number" value={actualServings} onChange={(e) => setActualServings(e.target.value)} />
          <Input label="Wastage (kg)" type="number" step="0.1" value={wastageKg} onChange={(e) => setWastageKg(e.target.value)} />
          <Input label="QC Inspection Notes" value={qcNotes} onChange={(e) => setQcNotes(e.target.value)} />
        </div>
      </Modal>
    </div>
  );
};
