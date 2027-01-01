import React, { useMemo, useState } from 'react';
import { Plus, ArrowLeftRight, AlertTriangle, Package } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { InventoryItem, StockBatch } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { Tabs } from '../../components/ui/Tabs';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { formatCompactCurrency, formatCurrency, todayISO } from '../../utils/format';

export const InventoryPage: React.FC = () => {
  const {
    state,
    selectedBranchId,
    upsertItem,
    addStockInward,
    adjustStock,
    transferStock,
  } = useApp();

  const [tab, setTab] = useState('batches');
  const [inwardModal, setInwardModal] = useState(false);
  const [itemModal, setItemModal] = useState(false);
  const [transferBatch, setTransferBatch] = useState<StockBatch | null>(null);
  const [adjustBatch, setAdjustBatch] = useState<StockBatch | null>(null);

  // Inward form
  const [inItemId, setInItemId] = useState(state.items[0]?.id || '');
  const [inBranchId, setInBranchId] = useState(selectedBranchId === 'ALL' ? state.branches[0]?.id || '' : selectedBranchId);
  const [inBatchNo, setInBatchNo] = useState(`BCH-${Date.now().toString().slice(-4)}`);
  const [inQty, setInQty] = useState('100');
  const [inExpiry, setInExpiry] = useState('2027-06-30');
  const [inRef, setInRef] = useState('GRN-MANUAL');

  // Transfer form
  const [trDestBranch, setTrDestBranch] = useState(state.branches[1]?.id || '');
  const [trQty, setTrQty] = useState('25');

  // Adjust form
  const [adjDelta, setAdjDelta] = useState('-5');
  const [adjReason, setAdjReason] = useState('Physical cycle count variance');

  // New item form
  const [newSku, setNewSku] = useState('');
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState<InventoryItem['category']>('Grains & Pulses');
  const [newUnit, setNewUnit] = useState<InventoryItem['unit']>('kg');
  const [newCost, setNewCost] = useState('100');
  const [newMin, setNewMin] = useState('50');

  const branchMatch = (bid: string) => selectedBranchId === 'ALL' || bid === selectedBranchId;

  const batches = useMemo(
    () =>
      state.stockBatches
        .filter((b) => branchMatch(b.branchId))
        .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate)), // FEFO default sorting
    [state.stockBatches, selectedBranchId]
  );

  const ledger = useMemo(() => state.stockLedger.filter((l) => branchMatch(l.branchId)), [state.stockLedger, selectedBranchId]);

  const lowStockItems = useMemo(() => {
    return state.items
      .map((it) => {
        const totalOnHand = batches.filter((b) => b.itemId === it.id).reduce((s, b) => s + b.onHandQty, 0);
        const totalReserved = batches.filter((b) => b.itemId === it.id).reduce((s, b) => s + b.reservedQty, 0);
        return { ...it, totalOnHand, totalReserved };
      })
      .filter((it) => it.totalOnHand < it.minStockLevel);
  }, [state.items, batches]);

  const totalValue = batches.reduce((s, b) => s + b.onHandQty * b.unitCost, 0);

  return (
    <div className="space-y-3.5">
      <PageHeader
        icon={<Package className="h-4 w-4 text-teal-700" />}
        title="Inventory & Warehouse"
        subtitle={`Branch-wise FIFO/FEFO batch tracking, reservations vs material issue · Total Stock Value: ${formatCompactCurrency(totalValue)}`}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setItemModal(true)}>
              New Item
            </Button>
            <Button variant="primary" size="sm" onClick={() => setInwardModal(true)}>
              <Plus className="h-4 w-4" />
              Stock Inward
            </Button>
          </div>
        }
      />

      {lowStockItems.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
          <div>
            <span className="font-semibold">Minimum Stock Alerts ({lowStockItems.length}): </span>
            {lowStockItems.map((i) => `${i.name} (${i.totalOnHand}/${i.minStockLevel} ${i.unit})`).join(' · ')}
          </div>
        </div>
      )}

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: 'batches', label: 'Stock Batches (FEFO)', count: batches.length },
          { id: 'items', label: 'Item Master', count: state.items.length },
          { id: 'ledger', label: 'Stock Ledger', count: ledger.length },
          { id: 'warehouses', label: 'Warehouses & Racks', count: state.warehouses.length },
        ]}
      />

      {tab === 'batches' && (
        <DataTable
          data={batches}
          searchPlaceholder="Search batch no, rack, or item..."
          exportFilename="inventory_batches_fefo"
          exportTitle="Branch Inventory Stock Batches (FEFO)"
          columns={[
            { key: 'batchNo', header: 'Batch No.', render: (r) => <span className="font-mono text-xs font-medium text-navy-900">{r.batchNo}</span> },
            {
              key: 'itemId',
              header: 'Item',
              render: (r) => state.items.find((i) => i.id === r.itemId)?.name || r.itemId,
            },
            {
              key: 'branchId',
              header: 'Branch / Rack',
              render: (r) => (
                <span className="text-xs">
                  {state.branches.find((b) => b.id === r.branchId)?.code} · <span className="font-mono">{r.rackBin}</span>
                </span>
              ),
            },
            {
              key: 'expiryDate',
              header: 'Expiry Date',
              sortable: true,
              render: (r) => {
                const daysLeft = Math.ceil((new Date(r.expiryDate).getTime() - Date.now()) / 86400000);
                return (
                  <span className={`font-mono text-xs ${daysLeft <= 7 ? 'text-red-700 font-semibold' : 'text-slate-700'}`}>
                    {r.expiryDate} ({daysLeft}d)
                  </span>
                );
              },
            },
            { key: 'onHandQty', header: 'On Hand', align: 'right', render: (r) => <span className="font-mono font-semibold">{r.onHandQty}</span> },
            { key: 'reservedQty', header: 'Reserved', align: 'right', render: (r) => <span className="font-mono text-amber-700">{r.reservedQty}</span> },
            {
              key: 'available',
              header: 'Available',
              align: 'right',
              render: (r) => <span className="font-mono text-teal-700 font-semibold">{Number((r.onHandQty - r.reservedQty).toFixed(2))}</span>,
            },
            {
              key: 'actions',
              header: 'Actions',
              align: 'right',
              render: (r) => (
                <div className="inline-flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => { setTransferBatch(r); setTrQty('10'); }}>
                    <ArrowLeftRight className="h-3 w-3" /> Transfer
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => { setAdjustBatch(r); setAdjDelta('0'); }}>
                    Adjust
                  </Button>
                </div>
              ),
            },
          ]}
        />
      )}

      {tab === 'items' && (
        <DataTable
          data={state.items}
          exportFilename="item_master"
          exportTitle="Inventory Item Master"
          columns={[
            { key: 'sku', header: 'SKU', render: (r) => <span className="font-mono text-xs">{r.sku}</span> },
            { key: 'name', header: 'Item Name', render: (r) => <span className="font-medium text-navy-900">{r.name}</span> },
            { key: 'category', header: 'Category' },
            { key: 'unit', header: 'Unit' },
            { key: 'unitCost', header: 'Unit Cost', align: 'right', render: (r) => <span className="font-mono">{formatCurrency(r.unitCost)}</span> },
            { key: 'minStockLevel', header: 'Min Reorder', align: 'right', render: (r) => <span className="font-mono">{r.minStockLevel}</span> },
            { key: 'fefoRequired', header: 'Policy', render: (r) => <span className="text-xs font-medium text-slate-600">{r.fefoRequired ? 'FEFO' : 'FIFO'}</span> },
          ]}
        />
      )}

      {tab === 'ledger' && (
        <DataTable
          data={ledger}
          exportFilename="stock_ledger"
          exportTitle="Inventory Stock Ledger"
          columns={[
            { key: 'date', header: 'Date', render: (r) => <span className="font-mono text-xs">{r.date}</span> },
            { key: 'txType', header: 'Transaction Type', render: (r) => <span className="text-xs font-semibold text-navy-900">{r.txType}</span> },
            { key: 'itemId', header: 'Item', render: (r) => state.items.find((i) => i.id === r.itemId)?.name || r.itemId },
            { key: 'batchNo', header: 'Batch', render: (r) => <span className="font-mono text-xs">{r.batchNo}</span> },
            {
              key: 'quantity',
              header: 'Qty',
              align: 'right',
              render: (r) => (
                <span className={`font-mono font-semibold ${r.txType === 'Reservation' ? 'text-amber-700' : r.quantity < 0 ? 'text-red-700' : 'text-emerald-700'}`}>
                  {r.quantity > 0 ? '+' : ''}{r.quantity}
                </span>
              ),
            },
            { key: 'balanceAfter', header: 'On-Hand Bal', align: 'right', render: (r) => <span className="font-mono">{r.balanceAfter}</span> },
            { key: 'referenceNo', header: 'Ref No.', render: (r) => <span className="font-mono text-xs">{r.referenceNo}</span> },
            { key: 'remarks', header: 'Remarks', className: 'max-w-[12.5rem] truncate' },
          ]}
        />
      )}

      {tab === 'warehouses' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {state.warehouses.filter((w) => branchMatch(w.branchId)).map((w) => (
            <div key={w.id} className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="font-semibold text-sm text-navy-900">{w.name}</p>
              <p className="text-xs text-slate-500 mt-0.5">{w.type} · {state.branches.find((b) => b.id === w.branchId)?.code}</p>
              <p className="mt-3 text-xs text-slate-600">Racks / Bins: <span className="font-mono text-navy-900">{w.racks.join(', ')}</span></p>
            </div>
          ))}
        </div>
      )}

      {/* Stock Inward Modal */}
      <Modal
        open={inwardModal}
        onClose={() => setInwardModal(false)}
        title="Record Stock Inward"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setInwardModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                const it = state.items.find((i) => i.id === inItemId);
                const wh = state.warehouses.find((w) => w.branchId === inBranchId);
                if (!it) return;
                addStockInward(
                  {
                    branchId: inBranchId,
                    warehouseId: wh?.id || 'wh-mum-1',
                    rackBin: wh?.racks[0] || 'A1-01',
                    itemId: it.id,
                    batchNo: inBatchNo,
                    receivedDate: todayISO(),
                    expiryDate: inExpiry,
                    onHandQty: Number(inQty) || 0,
                    unitCost: it.unitCost,
                  },
                  inRef,
                  'Manual inward entry'
                );
                setInwardModal(false);
              }}
            >
              Add Stock
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select label="Branch" value={inBranchId} onChange={(e) => setInBranchId(e.target.value)} options={state.branches.map((b) => ({ label: b.name, value: b.id }))} />
          <Select label="Item" value={inItemId} onChange={(e) => setInItemId(e.target.value)} options={state.items.map((i) => ({ label: `${i.name} (${i.unit})`, value: i.id }))} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Batch No." value={inBatchNo} onChange={(e) => setInBatchNo(e.target.value)} />
            <Input label="Quantity" type="number" value={inQty} onChange={(e) => setInQty(e.target.value)} />
          </div>
          <Input label="Expiry Date" type="date" value={inExpiry} onChange={(e) => setInExpiry(e.target.value)} />
          <Input label="GRN / Ref No." value={inRef} onChange={(e) => setInRef(e.target.value)} />
        </div>
      </Modal>

      {/* Transfer Modal */}
      <Modal
        open={!!transferBatch}
        onClose={() => setTransferBatch(null)}
        title={`Transfer Stock (${transferBatch?.batchNo})`}
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setTransferBatch(null)}>Cancel</Button>
            <Button
              variant="accent"
              size="sm"
              onClick={() => {
                if (transferBatch) transferStock(transferBatch.id, trDestBranch, Number(trQty) || 0, 'Inter-branch transfer');
                setTransferBatch(null);
              }}
            >
              Transfer Now
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-slate-600">
            Available to transfer: <strong className="font-mono">{transferBatch ? transferBatch.onHandQty - transferBatch.reservedQty : 0}</strong>
          </p>
          <Select label="Destination Branch" value={trDestBranch} onChange={(e) => setTrDestBranch(e.target.value)} options={state.branches.filter((b) => b.id !== transferBatch?.branchId).map((b) => ({ label: b.name, value: b.id }))} />
          <Input label="Quantity" type="number" value={trQty} onChange={(e) => setTrQty(e.target.value)} />
        </div>
      </Modal>

      {/* Adjustment Modal */}
      <Modal
        open={!!adjustBatch}
        onClose={() => setAdjustBatch(null)}
        title={`Adjust Stock (${adjustBatch?.batchNo})`}
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setAdjustBatch(null)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                if (adjustBatch) adjustStock(adjustBatch.id, Number(adjDelta) || 0, adjReason);
                setAdjustBatch(null);
              }}
            >
              Apply Adjustment
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input label="Quantity Delta (+ or -)" type="number" value={adjDelta} onChange={(e) => setAdjDelta(e.target.value)} />
          <Input label="Reason" value={adjReason} onChange={(e) => setAdjReason(e.target.value)} />
        </div>
      </Modal>

      {/* New Item Modal */}
      <Modal
        open={itemModal}
        onClose={() => setItemModal(false)}
        title="Add Inventory Item"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setItemModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                if (!newName.trim()) return;
                upsertItem({
                  id: `itm-${Date.now().toString(36)}`,
                  sku: newSku || `SKU-${Math.floor(100 + Math.random() * 899)}`,
                  name: newName,
                  category: newCat,
                  unit: newUnit,
                  unitCost: Number(newCost) || 0,
                  minStockLevel: Number(newMin) || 0,
                  fefoRequired: newCat === 'Dairy' || newCat === 'Vegetables',
                });
                setItemModal(false);
              }}
            >
              Save Item
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input label="SKU" value={newSku} onChange={(e) => setNewSku(e.target.value)} placeholder="GRN-010" />
          <Input label="Item Name" value={newName} onChange={(e) => setNewName(e.target.value)} />
          <Select label="Category" value={newCat} onChange={(e) => setNewCat(e.target.value as InventoryItem['category'])} options={['Grains & Pulses', 'Vegetables', 'Dairy', 'Proteins', 'Spices & Oils', 'Packaging', 'Beverages'].map((c) => ({ label: c, value: c }))} />
          <div className="grid grid-cols-3 gap-2">
            <Select label="Unit" value={newUnit} onChange={(e) => setNewUnit(e.target.value as InventoryItem['unit'])} options={['kg', 'L', 'pcs', 'pack'].map((u) => ({ label: u, value: u }))} />
            <Input label="Unit Cost (₹)" type="number" value={newCost} onChange={(e) => setNewCost(e.target.value)} />
            <Input label="Min Stock" type="number" value={newMin} onChange={(e) => setNewMin(e.target.value)} />
          </div>
        </div>
      </Modal>
    </div>
  );
};
