import React, { useMemo, useState } from 'react';
import { Plus, Check, X } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { PurchaseOrder } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { Tabs } from '../../components/ui/Tabs';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { StatusText } from '../../components/ui/StatusText';
import { formatCurrency, todayISO } from '../../utils/format';

export const PurchasePage: React.FC = () => {
  const {
    state,
    selectedBranchId,
    upsertVendor,
    addRequisition,
    updateRequisitionStatus,
    createPurchaseOrder,
    receivePOGrn,
    payPurchaseOrder,
  } = useApp();

  const [tab, setTab] = useState('orders');
  const [poModal, setPoModal] = useState(false);
  const [prModal, setPrModal] = useState(false);
  const [vendorModal, setVendorModal] = useState(false);
  const [payPo, setPayPo] = useState<PurchaseOrder | null>(null);
  const [payAmt, setPayAmt] = useState('');
  const [payBank, setPayBank] = useState(state.bankAccounts[0]?.id || '');

  // PO form
  const [poVendor, setPoVendor] = useState(state.vendors[0]?.id || '');
  const [poItem, setPoItem] = useState(state.items[0]?.id || '');
  const [poQty, setPoQty] = useState('200');
  const [poRate, setPoRate] = useState('140');

  // PR form
  const [prItem, setPrItem] = useState(state.items[0]?.id || '');
  const [prQty, setPrQty] = useState('150');
  const [prRemarks, setPrRemarks] = useState('Monthly kitchen replenishment');

  // Vendor form
  const [vName, setVName] = useState('');
  const [vCat, setVCat] = useState('Grains & Pulses');
  const [vContact, setVContact] = useState('');
  const [vPhone, setVPhone] = useState('+91 ');
  const [vGst, setVGst] = useState('');

  const branchMatch = (bid: string) => selectedBranchId === 'ALL' || bid === selectedBranchId;
  const pos = useMemo(() => state.purchaseOrders.filter((p) => branchMatch(p.branchId)), [state.purchaseOrders, selectedBranchId]);
  const prs = useMemo(() => state.purchaseRequisitions.filter((p) => branchMatch(p.branchId)), [state.purchaseRequisitions, selectedBranchId]);

  return (
    <div className="space-y-3.5">
      <PageHeader
        title="Purchase & Procurement"
        subtitle="Vendors, requisitions, approvals, purchase orders, GRN with QC, and vendor payments"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setPrModal(true)}>New Requisition</Button>
            <Button variant="primary" size="sm" onClick={() => setPoModal(true)}>
              <Plus className="h-4 w-4" /> Create PO
            </Button>
          </div>
        }
      />

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: 'orders', label: 'Purchase Orders & GRN', count: pos.length },
          { id: 'requisitions', label: 'Requisitions (PR)', count: prs.filter((p) => p.status === 'Pending').length },
          { id: 'vendors', label: 'Vendor Master', count: state.vendors.length },
        ]}
      />

      {tab === 'orders' && (
        <DataTable
          data={pos}
          exportFilename="purchase_orders"
          exportTitle="Purchase Orders & GRN Register"
          columns={[
            { key: 'poNo', header: 'PO No.', render: (r) => <div><p className="font-mono text-xs font-medium text-navy-900">{r.poNo}</p><p className="font-mono text-[0.6875rem] text-slate-500">{r.grnNo || 'Pending GRN'}</p></div> },
            { key: 'vendorId', header: 'Vendor', render: (r) => state.vendors.find((v) => v.id === r.vendorId)?.name || r.vendorId },
            { key: 'date', header: 'PO Date', render: (r) => <span className="font-mono text-xs">{r.date}</span> },
            { key: 'totalAmount', header: 'Total (incl. GST)', align: 'right', render: (r) => <span className="font-mono font-medium">{formatCurrency(r.totalAmount)}</span> },
            { key: 'paidAmount', header: 'Paid', align: 'right', render: (r) => <span className="font-mono text-teal-700">{formatCurrency(r.paidAmount)}</span> },
            { key: 'status', header: 'Status', render: (r) => <StatusText status={r.status} /> },
            {
              key: 'actions',
              header: 'Workflow',
              align: 'right',
              render: (r) => (
                <div className="inline-flex items-center gap-1">
                  {r.status === 'Issued' && (
                    <Button size="sm" variant="accent" onClick={() => receivePOGrn(r.id, 'Passed')}>
                      GRN &amp; Pass QC
                    </Button>
                  )}
                  {(r.status === 'GRN Completed' || r.status === 'Invoiced') && r.paidAmount < r.totalAmount && (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        setPayPo(r);
                        setPayAmt(String(r.totalAmount - r.paidAmount));
                      }}
                    >
                      Pay Vendor
                    </Button>
                  )}
                  {r.status === 'Paid' && <span className="text-xs text-slate-400">Settled</span>}
                </div>
              ),
            },
          ]}
        />
      )}

      {tab === 'requisitions' && (
        <DataTable
          data={prs}
          columns={[
            { key: 'prNo', header: 'PR No.', render: (r) => <span className="font-mono text-xs font-medium">{r.prNo}</span> },
            { key: 'date', header: 'Date', render: (r) => <span className="font-mono text-xs">{r.date}</span> },
            { key: 'requestedBy', header: 'Requested By' },
            { key: 'totalEstimate', header: 'Est. Value', align: 'right', render: (r) => <span className="font-mono">{formatCurrency(r.totalEstimate)}</span> },
            { key: 'remarks', header: 'Remarks', className: 'max-w-[12.5rem] truncate' },
            { key: 'status', header: 'Status', render: (r) => <StatusText status={r.status} /> },
            {
              key: 'actions',
              header: 'Action',
              align: 'right',
              render: (r) =>
                r.status === 'Pending' ? (
                  <div className="inline-flex gap-1">
                    <Button size="sm" variant="accent" onClick={() => updateRequisitionStatus(r.id, 'Approved')}><Check className="h-3.5 w-3.5" /></Button>
                    <Button size="sm" variant="outline" onClick={() => updateRequisitionStatus(r.id, 'Rejected')}><X className="h-3.5 w-3.5" /></Button>
                  </div>
                ) : '—',
            },
          ]}
        />
      )}

      {tab === 'vendors' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Button size="sm" variant="outline" onClick={() => setVendorModal(true)}><Plus className="h-3.5 w-3.5" /> Add Vendor</Button>
          </div>
          <DataTable
            data={state.vendors}
            exportFilename="vendor_master"
            exportTitle="Approved Vendors"
            columns={[
              { key: 'code', header: 'Code', render: (r) => <span className="font-mono text-xs">{r.code}</span> },
              { key: 'name', header: 'Vendor Name', render: (r) => <div><p className="font-medium text-navy-900">{r.name}</p><p className="text-xs text-slate-500">{r.category} · {r.city}</p></div> },
              { key: 'contactPerson', header: 'Contact', render: (r) => <div className="text-xs"><p>{r.contactPerson}</p><p className="font-mono text-slate-500">{r.phone}</p></div> },
              { key: 'gstin', header: 'GSTIN', render: (r) => <span className="font-mono text-xs">{r.gstin}</span> },
              { key: 'creditDays', header: 'Credit Days', align: 'right', render: (r) => <span className="font-mono">{r.creditDays}d</span> },
              { key: 'rating', header: 'Rating', align: 'right', render: (r) => <span className="font-mono">{r.rating}/5</span> },
              { key: 'status', header: 'Status', render: (r) => <StatusText status={r.status} /> },
            ]}
          />
        </div>
      )}

      <Modal
        open={poModal}
        onClose={() => setPoModal(false)}
        title="Issue Purchase Order"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setPoModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                const qty = Number(poQty) || 0;
                const rate = Number(poRate) || 0;
                const subtotal = qty * rate;
                const gstAmount = Math.round(subtotal * 0.05);
                createPurchaseOrder({
                  branchId: selectedBranchId === 'ALL' ? state.branches[0]?.id || 'br-mum' : selectedBranchId,
                  vendorId: poVendor,
                  date: todayISO(),
                  expectedDelivery: todayISO(),
                  items: [{ itemId: poItem, qty, unitRate: rate, receivedQty: 0 }],
                  subtotal,
                  gstAmount,
                  totalAmount: subtotal + gstAmount,
                  qcStatus: 'Pending',
                });
                setPoModal(false);
              }}
            >
              Issue PO
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select label="Vendor" value={poVendor} onChange={(e) => setPoVendor(e.target.value)} options={state.vendors.map((v) => ({ label: v.name, value: v.id }))} />
          <Select label="Item" value={poItem} onChange={(e) => setPoItem(e.target.value)} options={state.items.map((i) => ({ label: `${i.name} (${i.unit})`, value: i.id }))} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Quantity" type="number" value={poQty} onChange={(e) => setPoQty(e.target.value)} />
            <Input label="Unit Rate (₹)" type="number" value={poRate} onChange={(e) => setPoRate(e.target.value)} />
          </div>
        </div>
      </Modal>

      <Modal
        open={prModal}
        onClose={() => setPrModal(false)}
        title="New Purchase Requisition"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setPrModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                const it = state.items.find((i) => i.id === prItem);
                const qty = Number(prQty) || 0;
                addRequisition({
                  branchId: selectedBranchId === 'ALL' ? state.branches[0]?.id || 'br-mum' : selectedBranchId,
                  date: todayISO(),
                  requestedBy: 'Store Keeper',
                  items: [{ itemId: prItem, qty, estimatedCost: (it?.unitCost || 0) * qty }],
                  totalEstimate: (it?.unitCost || 0) * qty,
                  remarks: prRemarks,
                });
                setPrModal(false);
              }}
            >
              Submit PR
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select label="Item" value={prItem} onChange={(e) => setPrItem(e.target.value)} options={state.items.map((i) => ({ label: i.name, value: i.id }))} />
          <Input label="Quantity" type="number" value={prQty} onChange={(e) => setPrQty(e.target.value)} />
          <Input label="Remarks" value={prRemarks} onChange={(e) => setPrRemarks(e.target.value)} />
        </div>
      </Modal>

      <Modal
        open={vendorModal}
        onClose={() => setVendorModal(false)}
        title="Add Vendor"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setVendorModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                if (!vName.trim()) return;
                upsertVendor({
                  id: `vnd-${Date.now().toString(36)}`,
                  code: `VND-00${state.vendors.length + 1}`,
                  name: vName,
                  category: vCat,
                  contactPerson: vContact || 'Sales Desk',
                  phone: vPhone,
                  email: 'sales@vendor.in',
                  gstin: vGst || '27AAACA0000A1Z1',
                  city: 'Mumbai',
                  creditDays: 30,
                  rating: 4.5,
                  status: 'Active',
                });
                setVendorModal(false);
              }}
            >
              Save Vendor
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input label="Vendor Name" value={vName} onChange={(e) => setVName(e.target.value)} />
          <Input label="Category" value={vCat} onChange={(e) => setVCat(e.target.value)} />
          <Input label="Contact Person" value={vContact} onChange={(e) => setVContact(e.target.value)} />
          <Input label="Phone" value={vPhone} onChange={(e) => setVPhone(e.target.value)} />
          <Input label="GSTIN" value={vGst} onChange={(e) => setVGst(e.target.value)} />
        </div>
      </Modal>

      <Modal
        open={!!payPo}
        onClose={() => setPayPo(null)}
        title={`Vendor Payment (${payPo?.poNo})`}
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setPayPo(null)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                if (payPo) payPurchaseOrder(payPo.id, Number(payAmt) || 0, payBank);
                setPayPo(null);
              }}
            >
              Confirm Payment
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input label="Amount to Pay (₹)" type="number" value={payAmt} onChange={(e) => setPayAmt(e.target.value)} />
          <Select label="Pay From Bank Account" value={payBank} onChange={(e) => setPayBank(e.target.value)} options={state.bankAccounts.map((b) => ({ label: `${b.accountName} (${formatCurrency(b.balance)})`, value: b.id }))} />
        </div>
      </Modal>
    </div>
  );
};
