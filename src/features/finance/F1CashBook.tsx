import React, { useMemo, useState } from 'react';
import {
  Hash,
  Printer,
  Download,
  PlusCircle,
  MinusCircle,
  XCircle,
  Plus,
  Calendar,
  ArrowDownLeft,
  ArrowUpRight,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Dropdown } from '../../components/ui/Dropdown';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { exportToExcel, formatCurrency, todayISO } from '../../utils/format';

type ModeFilter = 'ALL' | 'CASH' | 'BANK';

interface CashBookRow {
  id: string;
  source: 'journal' | 'pos';
  journalId?: string;
  voucherNo: string;
  ledgerName: string;
  partyCode?: string;
  tagLabel?: string;
  narration?: string;
  staffName: string;
  mode: 'CASH' | 'UPI' | 'BANK' | 'CHEQUE' | 'CARD';
  amount: number;
  isCash: boolean;
  isReversed: boolean;
  createdAt: string;
}

const CASH_ACCOUNT_IDS = new Set(['acc-1020']);
const BANK_ACCOUNT_IDS = new Set(['acc-1000', 'acc-1010']);

export const F1CashBook: React.FC = () => {
  const { state, user, selectedBranchId, dateFilter, postJournalEntry } = useApp();

  const [reportDate, setReportDate] = useState(dateFilter || todayISO());
  const [modeFilter, setModeFilter] = useState<ModeFilter>('ALL');

  // Quick Receipt / Payment Modal
  const [entryMode, setEntryMode] = useState<'Receipt' | 'Payment' | null>(null);
  const [entryPaymentType, setEntryPaymentType] = useState<'CASH' | 'UPI' | 'BANK'>('CASH');
  const [entryCounterAccountId, setEntryCounterAccountId] = useState<string>('');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryRefNo, setEntryRefNo] = useState('');
  const [entryNarration, setEntryNarration] = useState('');
  const [entryError, setEntryError] = useState<string | null>(null);

  // Cancel / Reverse Confirmation
  const [reverseTarget, setReverseTarget] = useState<CashBookRow | null>(null);

  const branchFilteredJournals = useMemo(
    () => state.journalEntries.filter((j) => selectedBranchId === 'ALL' || j.branchId === selectedBranchId),
    [state.journalEntries, selectedBranchId]
  );

  const reversedRefKeys = useMemo(() => {
    const s = new Set<string>();
    branchFilteredJournals.forEach((j) => {
      if (j.referenceKey?.startsWith('REV-')) {
        s.add(j.referenceKey.slice(4));
      }
    });
    return s;
  }, [branchFilteredJournals]);

  const cashAccountBaseOpening = useMemo(
    () => state.accounts.filter((a) => CASH_ACCOUNT_IDS.has(a.id)).reduce((s, a) => s + a.openingBalance, 0),
    [state.accounts]
  );

  // Opening Cash balance prior to reportDate
  const openingCash = useMemo(() => {
    const priorDelta = branchFilteredJournals
      .filter((j) => j.date < reportDate)
      .reduce((sum, j) => {
        const linesDelta = j.lines
          .filter((l) => CASH_ACCOUNT_IDS.has(l.accountId))
          .reduce((ls, l) => ls + l.debit - l.credit, 0);
        return sum + linesDelta;
      }, 0);
    return cashAccountBaseOpening + priorDelta;
  }, [branchFilteredJournals, reportDate, cashAccountBaseOpening]);

  const { receipts, payments, cashInTotal, cashOutTotal, bankInTotal, bankOutTotal } = useMemo(() => {
    const recRows: CashBookRow[] = [];
    const payRows: CashBookRow[] = [];
    const seenRefs = new Set<string>();

    // 1. Journal entries on reportDate affecting Cash or Bank accounts
    branchFilteredJournals
      .filter((j) => j.date === reportDate && !j.referenceKey?.startsWith('REV-'))
      .forEach((j) => {
        const cashDr = j.lines.filter((l) => CASH_ACCOUNT_IDS.has(l.accountId)).reduce((s, l) => s + l.debit, 0);
        const cashCr = j.lines.filter((l) => CASH_ACCOUNT_IDS.has(l.accountId)).reduce((s, l) => s + l.credit, 0);
        const bankDr = j.lines.filter((l) => BANK_ACCOUNT_IDS.has(l.accountId)).reduce((s, l) => s + l.debit, 0);
        const bankCr = j.lines.filter((l) => BANK_ACCOUNT_IDS.has(l.accountId)).reduce((s, l) => s + l.credit, 0);

        const isReversed = reversedRefKeys.has(j.id);
        const counterLine = j.lines.find((l) => !CASH_ACCOUNT_IDS.has(l.accountId) && !BANK_ACCOUNT_IDS.has(l.accountId));
        const counterAcc = state.accounts.find((a) => a.id === counterLine?.accountId);

        const modeFromText: CashBookRow['mode'] = j.narration.toLowerCase().includes('upi')
          ? 'UPI'
          : j.narration.toLowerCase().includes('cheque')
            ? 'CHEQUE'
            : cashDr > 0 || cashCr > 0
              ? 'CASH'
              : 'BANK';

        if (cashDr > 0 || bankDr > 0) {
          const isCash = cashDr > 0;
          const amount = isCash ? cashDr : bankDr;
          seenRefs.add(j.voucherNo);
          recRows.push({
            id: `je-r-${j.id}`,
            source: 'journal',
            journalId: j.id,
            voucherNo: j.voucherNo,
            ledgerName: counterAcc?.name || j.voucherType,
            partyCode: counterAcc?.code,
            tagLabel: counterLine?.memo || `${j.voucherType}: ${formatCurrency(amount)}`,
            narration: j.narration,
            staffName: j.postedBy,
            mode: isCash ? 'CASH' : modeFromText,
            amount,
            isCash,
            isReversed,
            createdAt: j.createdAt,
          });
        }

        if (cashCr > 0 || bankCr > 0) {
          const isCash = cashCr > 0;
          const amount = isCash ? cashCr : bankCr;
          seenRefs.add(j.voucherNo);
          payRows.push({
            id: `je-p-${j.id}`,
            source: 'journal',
            journalId: j.id,
            voucherNo: j.voucherNo,
            ledgerName: counterAcc?.name || j.voucherType,
            partyCode: counterAcc?.code,
            narration: j.narration,
            staffName: j.postedBy,
            mode: isCash ? 'CASH' : modeFromText,
            amount,
            isCash,
            isReversed,
            createdAt: j.createdAt,
          });
        }
      });

    // 2. Live Canteen POS Paid orders on reportDate (if not already represented by voucherNo)
    state.posOrders
      .filter(
        (p) =>
          p.status === 'Paid' &&
          p.dateTime.startsWith(reportDate) &&
          (selectedBranchId === 'ALL' || p.branchId === selectedBranchId) &&
          !seenRefs.has(p.receiptNo)
      )
      .forEach((p) => {
        const isCash = p.paymentMode === 'Cash';
        const itemsSummary = p.items.map((it) => `${it.name} ×${it.qty}`).join(', ');
        recRows.push({
          id: `pos-${p.id}`,
          source: 'pos',
          voucherNo: p.receiptNo,
          ledgerName: `Canteen POS (${p.orderType})`,
          partyCode: p.kotNo,
          tagLabel: `${itemsSummary.length > 34 ? `${itemsSummary.slice(0, 32)}…` : itemsSummary}: ${formatCurrency(p.total)}`,
          staffName: p.operatorName,
          mode: p.paymentMode.toUpperCase() as CashBookRow['mode'],
          amount: p.total,
          isCash,
          isReversed: false,
          createdAt: p.dateTime,
        });
      });

    const cashInTotal = recRows.filter((r) => r.isCash && !r.isReversed).reduce((s, r) => s + r.amount, 0);
    const cashOutTotal = payRows.filter((r) => r.isCash && !r.isReversed).reduce((s, r) => s + r.amount, 0);
    const bankInTotal = recRows.filter((r) => !r.isCash && !r.isReversed).reduce((s, r) => s + r.amount, 0);
    const bankOutTotal = payRows.filter((r) => !r.isCash && !r.isReversed).reduce((s, r) => s + r.amount, 0);

    const filterFn = (r: CashBookRow) => {
      if (modeFilter === 'CASH') return r.isCash;
      if (modeFilter === 'BANK') return !r.isCash;
      return true;
    };

    return {
      receipts: recRows.filter(filterFn),
      payments: payRows.filter(filterFn),
      cashInTotal,
      cashOutTotal,
      bankInTotal,
      bankOutTotal,
    };
  }, [branchFilteredJournals, state.accounts, state.posOrders, reportDate, selectedBranchId, modeFilter, reversedRefKeys]);

  const receiptTotal = receipts.filter((r) => !r.isReversed).reduce((s, r) => s + r.amount, 0);
  const paymentTotal = payments.filter((r) => !r.isReversed).reduce((s, r) => s + r.amount, 0);
  const closingCashInHand = openingCash + cashInTotal - cashOutTotal;

  const openQuickEntry = (type: 'Receipt' | 'Payment') => {
    setEntryMode(type);
    setEntryPaymentType('CASH');
    const defaultAcc =
      type === 'Receipt'
        ? state.accounts.find((a) => a.type === 'Income')?.id || state.accounts[0]?.id || ''
        : state.accounts.find((a) => a.type === 'Expense')?.id || state.accounts[0]?.id || '';
    setEntryCounterAccountId(defaultAcc);
    setEntryAmount('');
    setEntryRefNo('');
    setEntryNarration('');
    setEntryError(null);
  };

  const handleSubmitQuickEntry = () => {
    if (!entryMode) return;
    setEntryError(null);
    const amt = Number(entryAmount);
    if (!amt || amt <= 0) {
      setEntryError('Enter a valid amount greater than ₹0.');
      return;
    }
    if (!entryCounterAccountId) {
      setEntryError('Select a ledger account.');
      return;
    }
    if (!entryNarration.trim()) {
      setEntryError('Enter narration / remarks.');
      return;
    }

    const liquidAccountId = entryPaymentType === 'CASH' ? 'acc-1020' : 'acc-1000';
    const modeNote = `[${entryPaymentType}]`;
    const refTag = entryRefNo.trim() || `${entryMode === 'Receipt' ? 'RCP' : 'EXP'}-${Date.now().toString().slice(-6)}`;

    const lines =
      entryMode === 'Receipt'
        ? [
            { accountId: liquidAccountId, debit: amt, credit: 0, memo: `${entryPaymentType} Received` },
            { accountId: entryCounterAccountId, debit: 0, credit: amt, memo: `${entryRefNo.trim() || 'Receipt'}: ${formatCurrency(amt)}` },
          ]
        : [
            { accountId: entryCounterAccountId, debit: amt, credit: 0, memo: entryRefNo.trim() || 'Payment' },
            { accountId: liquidAccountId, debit: 0, credit: amt, memo: `${entryPaymentType} Paid` },
          ];

    const res = postJournalEntry({
      voucherType: entryMode,
      date: reportDate,
      branchId: selectedBranchId === 'ALL' ? state.branches[0]?.id || 'br-mum' : selectedBranchId,
      referenceKey: `CB-${refTag}`,
      narration: `${entryNarration.trim()} ${modeNote}`,
      lines,
    });

    if (!res.ok) {
      setEntryError(res.error || 'Could not save Cash Book entry.');
      return;
    }
    setEntryMode(null);
  };

  const handleConfirmReverse = () => {
    if (!reverseTarget?.journalId) {
      setReverseTarget(null);
      return;
    }
    const orig = state.journalEntries.find((j) => j.id === reverseTarget.journalId);
    if (orig) {
      postJournalEntry({
        voucherType: orig.voucherType,
        date: orig.date,
        branchId: orig.branchId,
        referenceKey: `REV-${orig.id}`,
        narration: `REVERSAL of ${orig.voucherNo}: ${orig.narration}`,
        lines: orig.lines.map((l) => ({
          accountId: l.accountId,
          debit: l.credit,
          credit: l.debit,
          memo: `Reversal (${user?.name || 'System'})`,
        })),
      });
    }
    setReverseTarget(null);
  };

  const handleExport = () => {
    const rows: Record<string, unknown>[] = [];
    receipts.forEach((r, idx) => {
      rows.push({
        type: 'Receipt',
        sno: idx + 1,
        voucherNo: r.voucherNo,
        ledger: r.ledgerName,
        mode: r.mode,
        staff: r.staffName,
        amount: r.isReversed ? 0 : r.amount,
        status: r.isReversed ? 'Reversed' : 'Posted',
        remarks: r.narration || r.tagLabel || '',
      });
    });
    payments.forEach((p, idx) => {
      rows.push({
        type: 'Payment',
        sno: idx + 1,
        voucherNo: p.voucherNo,
        ledger: p.ledgerName,
        mode: p.mode,
        staff: p.staffName,
        amount: p.isReversed ? 0 : p.amount,
        status: p.isReversed ? 'Reversed' : 'Posted',
        remarks: p.narration || '',
      });
    });
    rows.push({
      type: 'SUMMARY',
      sno: '',
      voucherNo: '',
      ledger: `Opening Cash: ${openingCash} | Closing Cash: ${closingCashInHand}`,
      mode: 'CASH',
      staff: '',
      amount: closingCashInHand,
      status: 'Reconciled',
      remarks: `Receipts: ${receiptTotal} | Payments: ${paymentTotal}`,
    });

    exportToExcel(
      `f1_cash_book_${reportDate}`,
      'F1 Cash Book',
      [
        { header: 'Type', key: 'type' },
        { header: 'SNo', key: 'sno' },
        { header: 'Voucher / Receipt No', key: 'voucherNo' },
        { header: 'Ledger / Party', key: 'ledger' },
        { header: 'Mode', key: 'mode' },
        { header: 'Staff', key: 'staff' },
        { header: 'Amount (INR)', key: 'amount' },
        { header: 'Status', key: 'status' },
        { header: 'Narration / Breakdown', key: 'remarks' },
      ],
      rows
    );
  };

  const counterAccountOptions = state.accounts
    .filter((a) => !CASH_ACCOUNT_IDS.has(a.id) && !BANK_ACCOUNT_IDS.has(a.id))
    .map((a) => ({
      value: a.id,
      label: a.name,
      sublabel: a.type,
      badge: a.code,
    }));

  return (
    <div className="space-y-3">
      {/* F1 Cash Book Top Bar */}
      <div className="rounded-xl erp-surface px-4 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 border border-teal-100">
            <Hash className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-sm sm:text-base font-bold text-navy-900 tracking-tight uppercase">
                F1 Cash Book &amp; Collection Report
              </h2>
              <kbd className="hidden sm:inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.625rem] font-semibold text-slate-600 border border-slate-200">
                F1
              </kbd>
            </div>
            <p className="text-[0.6875rem] text-slate-500 truncate">
              Daily receipts, collections &amp; payment audit log
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          {/* Mode filter */}
          <div className="inline-flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 border border-slate-200/70">
            {([
              { id: 'ALL', label: 'All' },
              { id: 'CASH', label: 'Cash' },
              { id: 'BANK', label: 'Bank/UPI' },
            ] as const).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setModeFilter(m.id)}
                className={`rounded-md px-2.5 py-1 text-[0.6875rem] font-semibold transition-colors ${
                  modeFilter === m.id
                    ? 'bg-white text-navy-900 shadow-2xs ring-1 ring-slate-200/80'
                    : 'text-slate-500 hover:text-navy-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Date Picker */}
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 shadow-[0_1px_2px_rgba(15,34,61,0.03)]">
            <Calendar className="h-3.5 w-3.5 text-slate-500 shrink-0" />
            <input
              type="date"
              value={reportDate}
              onChange={(e) => setReportDate(e.target.value)}
              className="w-[7.25rem] bg-transparent text-xs font-medium text-navy-900 focus:outline-none tabular-nums"
              aria-label="F1 Cash Book date"
            />
          </div>

          <Button variant="accent" size="sm" onClick={() => openQuickEntry('Receipt')}>
            <Plus className="h-3.5 w-3.5" />
            Receipt
          </Button>
          <Button variant="outline" size="sm" onClick={() => openQuickEntry('Payment')}>
            <MinusCircle className="h-3.5 w-3.5 text-red-600" />
            Payment
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" />
            Print
          </Button>
          <Button variant="primary" size="sm" onClick={handleExport}>
            <Download className="h-3.5 w-3.5" />
            Export
          </Button>
        </div>
      </div>

      {/* Classic 2-Column Split Ledger (Receipts Left | Payments Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5 items-start">
        {/* LEFT: RECEIPTS / CASH IN */}
        <section className="rounded-xl erp-surface overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <PlusCircle className="h-5 w-5 text-emerald-600 shrink-0" />
              <div>
                <p className="text-[0.625rem] font-bold tracking-wide text-slate-500 uppercase">C-Opening</p>
                <p className="font-mono text-sm font-bold text-navy-900 tabular-nums">
                  {formatCurrency(openingCash)}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[0.625rem] font-bold tracking-wide text-slate-500 uppercase">Cash in Hand</p>
              <p className="font-mono text-sm font-bold text-emerald-700 tabular-nums">
                {formatCurrency(closingCashInHand)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-[2.25rem_1fr_5.75rem] items-center border-b border-slate-200 bg-slate-50/80 px-4 py-2 text-[0.625rem] font-bold tracking-wide text-slate-500 uppercase">
            <span>SNo</span>
            <div className="flex items-center gap-2">
              <span>Ledger Name</span>
              <span className="font-mono text-emerald-700">
                Receipt: {formatCurrency(receiptTotal)}
              </span>
            </div>
            <span className="text-right">Amount</span>
          </div>

          <div className="divide-y divide-slate-100">
            {receipts.length === 0 ? (
              <div className="px-4 py-12 text-center text-xs text-slate-400">
                <ArrowDownLeft className="h-6 w-6 mx-auto mb-1.5 text-slate-300" />
                No receipts recorded for {reportDate}
              </div>
            ) : (
              receipts.map((row, idx) => (
                <div
                  key={row.id}
                  className={`grid grid-cols-[2.25rem_1fr_5.75rem] items-start gap-x-1 px-4 py-3 text-xs transition-colors ${
                    row.isReversed ? 'bg-slate-50/70 opacity-60' : 'hover:bg-slate-50/70'
                  }`}
                >
                  <span className="font-mono text-[0.6875rem] font-medium text-slate-400 pt-0.5 tabular-nums">
                    {idx + 1}
                  </span>

                  <div className="min-w-0 space-y-1.5">
                    <p className="font-semibold text-navy-900 uppercase tracking-tight leading-snug">
                      {row.ledgerName}{' '}
                      {row.partyCode && (
                        <span className="font-mono text-[0.6875rem] font-normal text-slate-400">
                          ({row.partyCode})
                        </span>
                      )}
                      {row.isReversed && (
                        <span className="ml-2 text-[0.625rem] font-semibold text-red-600 uppercase">
                          Reversed
                        </span>
                      )}
                    </p>
                    <p className="font-mono text-[0.6875rem] text-slate-500">
                      RECEIPT NO:{' '}
                      <span className="font-semibold text-navy-900">{row.voucherNo}</span>
                    </p>
                    {row.tagLabel && (
                      <span className="inline-block rounded-md border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 text-[0.6875rem] font-semibold text-emerald-800">
                        {row.tagLabel}
                      </span>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-[0.625rem] text-slate-500 uppercase">
                        <span>Collected by:</span>
                        <span className="font-bold text-navy-900">{row.staffName}</span>
                        <span
                          className={`inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[0.625rem] font-bold ${
                            row.isCash
                              ? 'bg-sky-50 text-sky-700 border border-sky-200/70'
                              : 'bg-teal-50 text-teal-700 border border-teal-200/70'
                          }`}
                        >
                          {row.mode}
                        </span>
                      </div>

                      {row.source === 'journal' && !row.isReversed && (
                        <button
                          type="button"
                          onClick={() => setReverseTarget(row)}
                          className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50/70 px-2 py-0.5 text-[0.625rem] font-semibold text-red-600 hover:bg-red-100 transition-colors no-print"
                        >
                          <XCircle className="h-3 w-3" />
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>

                  <span
                    className={`text-right font-mono text-xs font-bold tabular-nums pt-0.5 ${
                      row.isReversed ? 'line-through text-slate-400' : 'text-emerald-700'
                    }`}
                  >
                    {formatCurrency(row.amount)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        {/* RIGHT: PAYMENTS / CASH OUT */}
        <section className="rounded-xl erp-surface overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <MinusCircle className="h-5 w-5 text-red-500 shrink-0" />
              <div>
                <p className="text-[0.625rem] font-bold tracking-wide text-slate-500 uppercase">Receipt Total</p>
                <p className="font-mono text-sm font-bold text-navy-900 tabular-nums">
                  {formatCurrency(receiptTotal)}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[0.625rem] font-bold tracking-wide text-slate-500 uppercase">Payment Total</p>
              <p className="font-mono text-sm font-bold text-red-600 tabular-nums">
                {formatCurrency(paymentTotal)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-[2.25rem_1fr_5.75rem] items-center border-b border-slate-200 bg-slate-50/80 px-4 py-2 text-[0.625rem] font-bold tracking-wide text-slate-500 uppercase">
            <span>SNo</span>
            <div className="flex items-center gap-2">
              <span>Ledger Name</span>
              <span className="text-red-600">Payment Register</span>
            </div>
            <span className="text-right">Amount</span>
          </div>

          <div className="divide-y divide-slate-100">
            {payments.length === 0 ? (
              <div className="px-4 py-12 text-center text-xs text-slate-400">
                <ArrowUpRight className="h-6 w-6 mx-auto mb-1.5 text-slate-300" />
                No payments recorded for {reportDate}
              </div>
            ) : (
              payments.map((row, idx) => (
                <div
                  key={row.id}
                  className={`grid grid-cols-[2.25rem_1fr_5.75rem] items-start gap-x-1 px-4 py-3 text-xs transition-colors ${
                    row.isReversed ? 'bg-slate-50/70 opacity-60' : 'hover:bg-slate-50/70'
                  }`}
                >
                  <span className="font-mono text-[0.6875rem] font-medium text-slate-400 pt-0.5 tabular-nums">
                    {idx + 1}
                  </span>

                  <div className="min-w-0 space-y-1.5">
                    <p className="font-semibold text-navy-900 uppercase tracking-tight leading-snug">
                      {row.ledgerName}{' '}
                      {row.partyCode && (
                        <span className="font-mono text-[0.6875rem] font-normal text-slate-400">
                          ({row.partyCode})
                        </span>
                      )}
                      {row.isReversed && (
                        <span className="ml-2 text-[0.625rem] font-semibold text-red-600 uppercase">
                          Reversed
                        </span>
                      )}
                    </p>
                    <p className="font-mono text-[0.6875rem] text-slate-500">
                      VOUCHER NO:{' '}
                      <span className="font-semibold text-navy-900">{row.voucherNo}</span>
                    </p>
                    {row.narration && (
                      <p className="text-[0.6875rem] text-slate-600 leading-relaxed">
                        {row.narration}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-[0.625rem] text-slate-500 uppercase">
                        <span>Paid by:</span>
                        <span className="font-bold text-navy-900">{row.staffName}</span>
                        <span className="inline-flex items-center rounded border border-red-200/80 bg-red-50 px-1.5 py-0.5 font-mono text-[0.625rem] font-bold text-red-700">
                          {row.mode}
                        </span>
                      </div>

                      {row.source === 'journal' && !row.isReversed && (
                        <button
                          type="button"
                          onClick={() => setReverseTarget(row)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[0.625rem] font-semibold text-slate-600 hover:bg-slate-100 transition-colors no-print"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Reverse
                        </button>
                      )}
                    </div>
                  </div>

                  <span
                    className={`text-right font-mono text-xs font-bold tabular-nums pt-0.5 ${
                      row.isReversed ? 'line-through text-slate-400' : 'text-red-600'
                    }`}
                  >
                    {formatCurrency(row.amount)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Bottom Audit Reconciliation Strip */}
      <div className="rounded-xl erp-surface px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-[0.6875rem]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-slate-600 tabular-nums">
          <span>
            Opening Cash: <strong className="text-navy-900">{formatCurrency(openingCash)}</strong>
          </span>
          <span className="text-emerald-700">
            + Cash In: <strong>{formatCurrency(cashInTotal)}</strong>
          </span>
          <span className="text-red-600">
            − Cash Out: <strong>{formatCurrency(cashOutTotal)}</strong>
          </span>
          <span>
            = Closing Cash:{' '}
            <strong className="text-emerald-700">{formatCurrency(closingCashInHand)}</strong>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-slate-500 tabular-nums">
          <span>
            Bank/UPI In: <strong className="text-navy-900">{formatCurrency(bankInTotal)}</strong>
          </span>
          <span>
            Bank/UPI Out: <strong className="text-navy-900">{formatCurrency(bankOutTotal)}</strong>
          </span>
        </div>
      </div>

      {/* Quick Receipt / Payment Entry Modal */}
      <Modal
        open={entryMode !== null}
        onClose={() => setEntryMode(null)}
        title={entryMode === 'Receipt' ? 'Record Cash / UPI Receipt' : 'Record Cash / Bank Payment'}
        subtitle={`Posts a balanced double-entry ${entryMode || ''} voucher for ${reportDate}`}
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setEntryMode(null)}>
              Cancel
            </Button>
            <Button
              variant={entryMode === 'Receipt' ? 'accent' : 'primary'}
              size="sm"
              onClick={handleSubmitQuickEntry}
            >
              Post {entryMode}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {entryError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {entryError}
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Payment Mode</label>
              <Dropdown
                value={entryPaymentType}
                onChange={(v) => setEntryPaymentType(v as 'CASH' | 'UPI' | 'BANK')}
                className="w-full"
                options={[
                  { value: 'CASH', label: 'Cash Drawer (1020)' },
                  { value: 'UPI', label: 'UPI / HDFC Bank (1000)' },
                  { value: 'BANK', label: 'NEFT / Bank Transfer (1000)' },
                ]}
              />
            </div>
            <Input
              label="Amount (₹)"
              type="number"
              placeholder="e.g. 2500"
              value={entryAmount}
              onChange={(e) => setEntryAmount(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {entryMode === 'Receipt' ? 'Received From / Income Ledger' : 'Paid To / Expense Ledger'}
            </label>
            <Dropdown
              value={entryCounterAccountId}
              onChange={setEntryCounterAccountId}
              className="w-full"
              menuClassName="w-full"
              options={counterAccountOptions}
            />
          </div>

          <Input
            label="Receipt / Voucher Ref (optional)"
            placeholder={entryMode === 'Receipt' ? 'e.g. RCP-982090' : 'e.g. EXP-260302'}
            value={entryRefNo}
            onChange={(e) => setEntryRefNo(e.target.value)}
          />
          <Input
            label="Narration / Details"
            placeholder={
              entryMode === 'Receipt'
                ? 'e.g. Attendant meal coupon cash collection...'
                : 'e.g. Petty cash paid for fresh vegetables...'
            }
            value={entryNarration}
            onChange={(e) => setEntryNarration(e.target.value)}
          />
        </div>
      </Modal>

      {/* Reversal / Cancel Confirmation */}
      <ConfirmDialog
        open={reverseTarget !== null}
        title={`Reverse ${reverseTarget?.voucherNo || 'entry'}?`}
        description="This will post an equal and opposite reversing double-entry voucher so your cash balance and audit trail stay strictly accurate."
        confirmLabel="Confirm Reversal"
        danger
        onClose={() => setReverseTarget(null)}
        onConfirm={handleConfirmReverse}
      />
    </div>
  );
};
