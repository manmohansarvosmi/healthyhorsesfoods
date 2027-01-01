import React, { useMemo, useState } from 'react';
import { Plus, Receipt } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { HospitalInvoice, MealSlot } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { Tabs } from '../../components/ui/Tabs';
import { DataTable } from '../../components/ui/DataTable';
import { StatCard } from '../../components/ui/StatCard';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { StatusText } from '../../components/ui/StatusText';
import { formatCompactCurrency, formatCurrency, todayISO } from '../../utils/format';

export const HospitalBillingPage: React.FC = () => {
  const { state, selectedBranchId, createInvoice, collectInvoicePayment, addRateCard } = useApp();
  const [tab, setTab] = useState('invoices');
  const [invModal, setInvModal] = useState(false);
  const [rcModal, setRcModal] = useState(false);
  const [collectInv, setCollectInv] = useState<HospitalInvoice | null>(null);
  const [colAmt, setColAmt] = useState('');
  const [colBank, setColBank] = useState(state.bankAccounts[0]?.id || '');

  // Invoice form
  const [hospId, setHospId] = useState(state.hospitals[0]?.id || '');
  const [periodLabel, setPeriodLabel] = useState('Mar 2026');
  const [totalMeals, setTotalMeals] = useState('8500');
  const [avgRate, setAvgRate] = useState('125');

  // Rate card form
  const [rcHosp, setRcHosp] = useState(state.hospitals[0]?.id || '');
  const [rcDiet, setRcDiet] = useState(state.dietTypes[0]?.id || '');
  const [rcMeal, setRcMeal] = useState<MealSlot>('Lunch');
  const [rcRate, setRcRate] = useState('120');

  const invoices = useMemo(
    () => state.invoices.filter((i) => selectedBranchId === 'ALL' || i.branchId === selectedBranchId),
    [state.invoices, selectedBranchId]
  );

  const totalBilled = invoices.reduce((s, i) => s + i.totalAmount, 0);
  const totalCollected = invoices.reduce((s, i) => s + i.collectedAmount, 0);
  const totalOutstanding = totalBilled - totalCollected;
  const overdueTotal = invoices.filter((i) => i.status === 'Overdue').reduce((s, i) => s + (i.totalAmount - i.collectedAmount), 0);

  return (
    <div className="space-y-3.5">
      <PageHeader
        icon={<Receipt className="h-4 w-4 text-teal-700" />}
        title="Hospital Billing"
        subtitle="Per-patient-per-meal contracts, rate cards, monthly invoices, payment collections, and AR aging"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setRcModal(true)}>Add Rate Card</Button>
            <Button variant="primary" size="sm" onClick={() => setInvModal(true)}>
              <Plus className="h-4 w-4" /> Generate Invoice
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total Billed" value={formatCompactCurrency(totalBilled)} subtext={`${invoices.length} invoices`} />
        <StatCard label="Collected" value={formatCompactCurrency(totalCollected)} accent="teal" subtext="Posted to bank/receipts" />
        <StatCard label="Outstanding AR" value={formatCompactCurrency(totalOutstanding)} accent="amber" subtext="Pending hospital settlements" />
        <StatCard label="Overdue Balance" value={formatCompactCurrency(overdueTotal)} accent={overdueTotal > 0 ? 'red' : 'slate'} subtext="Past credit due date" />
      </div>

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: 'invoices', label: 'Monthly Invoices', count: invoices.length },
          { id: 'ratecards', label: 'Contract Rate Cards', count: state.rateCards.length },
        ]}
      />

      {tab === 'invoices' && (
        <DataTable
          data={invoices}
          exportFilename="hospital_invoices"
          exportTitle="Hospital Billing & Receivables"
          columns={[
            { key: 'invoiceNo', header: 'Invoice No.', render: (r) => <span className="font-mono text-xs font-medium text-navy-900">{r.invoiceNo}</span> },
            { key: 'hospitalId', header: 'Hospital', render: (r) => state.hospitals.find((h) => h.id === r.hospitalId)?.name || r.hospitalId },
            { key: 'periodLabel', header: 'Period' },
            { key: 'totalMeals', header: 'Meals', align: 'right', render: (r) => <span className="font-mono">{r.totalMeals.toLocaleString('en-IN')}</span> },
            { key: 'totalAmount', header: 'Total (incl. GST)', align: 'right', render: (r) => <span className="font-mono font-medium">{formatCurrency(r.totalAmount)}</span> },
            { key: 'balance', header: 'Balance Due', align: 'right', render: (r) => <span className="font-mono font-semibold text-red-700">{formatCurrency(Math.max(0, r.totalAmount - r.collectedAmount))}</span> },
            { key: 'dueDate', header: 'Due Date', render: (r) => <span className="font-mono text-xs">{r.dueDate}</span> },
            { key: 'status', header: 'Status', render: (r) => <StatusText status={r.status} /> },
            {
              key: 'actions',
              header: 'Collection',
              align: 'right',
              render: (r) =>
                r.totalAmount > r.collectedAmount ? (
                  <Button
                    size="sm"
                    variant="accent"
                    onClick={() => {
                      setCollectInv(r);
                      setColAmt(String(r.totalAmount - r.collectedAmount));
                    }}
                  >
                    Record Receipt
                  </Button>
                ) : (
                  <span className="text-xs text-slate-400">Paid</span>
                ),
            },
          ]}
        />
      )}

      {tab === 'ratecards' && (
        <DataTable
          data={state.rateCards}
          columns={[
            { key: 'hospitalId', header: 'Hospital', render: (r) => state.hospitals.find((h) => h.id === r.hospitalId)?.name },
            { key: 'dietTypeId', header: 'Diet Type', render: (r) => state.dietTypes.find((d) => d.id === r.dietTypeId)?.name },
            { key: 'mealSlot', header: 'Meal Slot' },
            { key: 'rate', header: 'Contract Rate / Meal', align: 'right', render: (r) => <span className="font-mono font-semibold">{formatCurrency(r.rate)}</span> },
            { key: 'effectiveFrom', header: 'Effective From', render: (r) => <span className="font-mono text-xs">{r.effectiveFrom}</span> },
          ]}
        />
      )}

      <Modal
        open={invModal}
        onClose={() => setInvModal(false)}
        title="Generate Hospital Invoice"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setInvModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                const hosp = state.hospitals.find((h) => h.id === hospId);
                const meals = Number(totalMeals) || 0;
                const subtotal = meals * (Number(avgRate) || 0);
                const taxAmount = Math.round(subtotal * 0.05);
                const due = new Date(Date.now() + (hosp?.creditDays || 30) * 86400000).toISOString().split('T')[0];
                createInvoice({
                  branchId: hosp?.branchId || 'br-mum',
                  hospitalId: hospId,
                  periodLabel,
                  invoiceDate: todayISO(),
                  dueDate: due,
                  totalMeals: meals,
                  subtotal,
                  taxAmount,
                  totalAmount: subtotal + taxAmount,
                });
                setInvModal(false);
              }}
            >
              Issue &amp; Post to Ledger
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select label="Hospital" value={hospId} onChange={(e) => setHospId(e.target.value)} options={state.hospitals.map((h) => ({ label: h.name, value: h.id }))} />
          <Input label="Billing Period" value={periodLabel} onChange={(e) => setPeriodLabel(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Total Meals" type="number" value={totalMeals} onChange={(e) => setTotalMeals(e.target.value)} />
            <Input label="Avg Rate / Meal (₹)" type="number" value={avgRate} onChange={(e) => setAvgRate(e.target.value)} />
          </div>
        </div>
      </Modal>

      <Modal
        open={!!collectInv}
        onClose={() => setCollectInv(null)}
        title={`Collect Payment (${collectInv?.invoiceNo})`}
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setCollectInv(null)}>Cancel</Button>
            <Button
              variant="accent"
              size="sm"
              onClick={() => {
                if (collectInv) collectInvoicePayment(collectInv.id, Number(colAmt) || 0, colBank);
                setCollectInv(null);
              }}
            >
              Confirm Receipt
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input label="Received Amount (₹)" type="number" value={colAmt} onChange={(e) => setColAmt(e.target.value)} />
          <Select label="Deposit Bank Account" value={colBank} onChange={(e) => setColBank(e.target.value)} options={state.bankAccounts.map((b) => ({ label: b.accountName, value: b.id }))} />
        </div>
      </Modal>

      <Modal
        open={rcModal}
        onClose={() => setRcModal(false)}
        title="Add Contract Rate Card"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setRcModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                addRateCard({
                  hospitalId: rcHosp,
                  dietTypeId: rcDiet,
                  mealSlot: rcMeal,
                  rate: Number(rcRate) || 100,
                  effectiveFrom: todayISO(),
                });
                setRcModal(false);
              }}
            >
              Save Rate Card
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select label="Hospital" value={rcHosp} onChange={(e) => setRcHosp(e.target.value)} options={state.hospitals.map((h) => ({ label: h.name, value: h.id }))} />
          <Select label="Diet Type" value={rcDiet} onChange={(e) => setRcDiet(e.target.value)} options={state.dietTypes.map((d) => ({ label: d.name, value: d.id }))} />
          <Select label="Meal Slot" value={rcMeal} onChange={(e) => setRcMeal(e.target.value as MealSlot)} options={['Breakfast', 'Lunch', 'Snacks', 'Dinner'].map((m) => ({ label: m, value: m }))} />
          <Input label="Rate per Meal (₹)" type="number" value={rcRate} onChange={(e) => setRcRate(e.target.value)} />
        </div>
      </Modal>
    </div>
  );
};
