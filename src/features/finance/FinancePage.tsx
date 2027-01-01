import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, FileSpreadsheet, Hash, Landmark, Plus, Scale, Trash2, TrendingUp } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { AccountType, VoucherType } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { Tabs } from '../../components/ui/Tabs';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Dropdown } from '../../components/ui/Dropdown';
import { computeTrialBalance, validateJournalBalance } from '../../utils/calculations';
import { formatCurrency, todayISO } from '../../utils/format';
import { F1CashBook } from './F1CashBook';

export const FinancePage: React.FC = () => {
  const { state, selectedBranchId, addAccount, postJournalEntry } = useApp();
  const [tab, setTab] = useState('f1');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F1') {
        e.preventDefault();
        setTab('f1');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  const [jeModal, setJeModal] = useState(false);
  const [accModal, setAccModal] = useState(false);
  const [jeError, setJeError] = useState<string | null>(null);

  // Journal form
  const [voucherType, setVoucherType] = useState<VoucherType>('Journal');
  const [jeDate, setJeDate] = useState(todayISO());
  const [narration, setNarration] = useState('');
  const [refKey, setRefKey] = useState('');
  const [lines, setLines] = useState([
    { accountId: state.accounts[11]?.id || state.accounts[0]?.id || '', debit: 0, credit: 0 },
    { accountId: state.accounts[0]?.id || '', debit: 0, credit: 0 },
  ]);

  // Account form
  const [accCode, setAccCode] = useState('');
  const [accName, setAccName] = useState('');
  const [accType, setAccType] = useState<AccountType>('Expense');
  const [accOpening, setAccOpening] = useState('0');

  const entries = useMemo(
    () => state.journalEntries.filter((j) => selectedBranchId === 'ALL' || j.branchId === selectedBranchId),
    [state.journalEntries, selectedBranchId]
  );

  const trialBalance = useMemo(
    () => computeTrialBalance(state.accounts, entries),
    [state.accounts, entries]
  );

  const totalTbDebit = trialBalance.reduce((s, r) => s + r.closingDebit, 0);
  const totalTbCredit = trialBalance.reduce((s, r) => s + r.closingCredit, 0);

  const incomeRows = trialBalance.filter((r) => r.account.type === 'Income');
  const expenseRows = trialBalance.filter((r) => r.account.type === 'Expense');
  const totalIncome = incomeRows.reduce((s, r) => s + r.netBalance, 0);
  const totalExpense = expenseRows.reduce((s, r) => s + r.netBalance, 0);
  const netProfit = totalIncome - totalExpense;

  const assetRows = trialBalance.filter((r) => r.account.type === 'Asset');
  const liabRows = trialBalance.filter((r) => r.account.type === 'Liability');
  const equityRows = trialBalance.filter((r) => r.account.type === 'Equity');
  const totalAssets = assetRows.reduce((s, r) => s + r.netBalance, 0);
  const totalLiab = liabRows.reduce((s, r) => s + r.netBalance, 0);
  const totalEquity = equityRows.reduce((s, r) => s + r.netBalance, 0);

  const jeCheck = validateJournalBalance(lines);

  const handlePostJE = () => {
    setJeError(null);
    if (!narration.trim()) {
      setJeError('Enter voucher narration.');
      return;
    }
    const res = postJournalEntry({
      voucherType,
      date: jeDate,
      branchId: selectedBranchId === 'ALL' ? state.branches[0]?.id || 'br-mum' : selectedBranchId,
      referenceKey: refKey.trim() || undefined,
      narration,
      lines: lines.filter((l) => l.debit > 0 || l.credit > 0),
    });
    if (!res.ok) {
      setJeError(res.error || 'Could not post voucher');
      return;
    }
    setNarration('');
    setRefKey('');
    setJeModal(false);
  };

  return (
    <div className="space-y-3.5">
      <PageHeader
        icon={<BookOpen className="h-4 w-4 text-teal-700" />}
        title="Finance & Accounting"
        subtitle="F1 Cash Book, double-entry Chart of Accounts, vouchers, Trial Balance, P&L, and Balance Sheet"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setAccModal(true)}>New Account</Button>
            <Button variant="primary" size="sm" onClick={() => { setJeError(null); setJeModal(true); }}>
              <Plus className="h-4 w-4" /> Post Voucher
            </Button>
          </div>
        }
      />

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: 'f1', label: 'F1 Cash Book', icon: <Hash className="h-3.5 w-3.5" /> },
          { id: 'journals', label: 'Journal & Vouchers', count: entries.length, icon: <FileSpreadsheet className="h-3.5 w-3.5" /> },
          { id: 'coa', label: 'Chart of Accounts', count: state.accounts.length, icon: <BookOpen className="h-3.5 w-3.5" /> },
          { id: 'tb', label: 'Trial Balance', icon: <Scale className="h-3.5 w-3.5" /> },
          { id: 'pnl', label: 'Profit & Loss', icon: <TrendingUp className="h-3.5 w-3.5" /> },
          { id: 'bs', label: 'Balance Sheet', icon: <Landmark className="h-3.5 w-3.5" /> },
        ]}
      />

      {tab === 'f1' && <F1CashBook />}

      {tab === 'journals' && (
        <DataTable
          data={entries}
          exportFilename="general_ledger_vouchers"
          exportTitle="Double-Entry Journal Register"
          columns={[
            { key: 'voucherNo', header: 'Voucher No.', render: (r) => <div><p className="font-mono text-xs font-medium text-navy-900">{r.voucherNo}</p><p className="text-[0.6875rem] text-slate-500">{r.voucherType}</p></div> },
            { key: 'date', header: 'Date', render: (r) => <span className="font-mono text-xs">{r.date}</span> },
            { key: 'narration', header: 'Narration / Ref', render: (r) => <div><p className="text-xs text-slate-800">{r.narration}</p>{r.referenceKey && <p className="font-mono text-[0.625rem] text-slate-400">Ref: {r.referenceKey}</p>}</div> },
            {
              key: 'debit',
              header: 'Total Debit',
              align: 'right',
              render: (r) => <span className="font-mono">{formatCurrency(r.lines.reduce((s, l) => s + l.debit, 0))}</span>,
              exportValue: (r) => r.lines.reduce((s, l) => s + l.debit, 0),
            },
            {
              key: 'credit',
              header: 'Total Credit',
              align: 'right',
              render: (r) => <span className="font-mono">{formatCurrency(r.lines.reduce((s, l) => s + l.credit, 0))}</span>,
              exportValue: (r) => r.lines.reduce((s, l) => s + l.credit, 0),
            },
            { key: 'postedBy', header: 'Posted By' },
          ]}
        />
      )}

      {tab === 'coa' && (
        <DataTable
          data={state.accounts}
          exportFilename="chart_of_accounts"
          exportTitle="Chart of Accounts"
          columns={[
            { key: 'code', header: 'Account Code', render: (r) => <span className="font-mono text-xs font-medium">{r.code}</span> },
            { key: 'name', header: 'Account Name', render: (r) => <span className="font-medium text-navy-900">{r.name}</span> },
            { key: 'type', header: 'Type' },
            { key: 'openingBalance', header: 'Opening Balance', align: 'right', render: (r) => <span className="font-mono">{formatCurrency(r.openingBalance)}</span> },
          ]}
        />
      )}

      {tab === 'tb' && (
        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3 bg-slate-50">
            <h3 className="text-sm font-semibold text-navy-900">Trial Balance</h3>
            <span className={`text-xs font-semibold ${Math.abs(totalTbDebit - totalTbCredit) < 1 ? 'text-emerald-700' : 'text-red-700'}`}>
              {Math.abs(totalTbDebit - totalTbCredit) < 1 ? 'Balanced (Dr = Cr)' : 'Out of Balance'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600">
                  <th className="px-5 py-2.5">Code</th>
                  <th className="px-5 py-2.5">Account Name</th>
                  <th className="px-5 py-2.5">Type</th>
                  <th className="px-5 py-2.5 text-right">Debit (₹)</th>
                  <th className="px-5 py-2.5 text-right">Credit (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {trialBalance.map((row) => (
                  <tr key={row.account.id}>
                    <td className="px-5 py-2 font-mono">{row.account.code}</td>
                    <td className="px-5 py-2 font-medium text-navy-900">{row.account.name}</td>
                    <td className="px-5 py-2 text-slate-500">{row.account.type}</td>
                    <td className="px-5 py-2 text-right font-mono">{row.closingDebit > 0 ? formatCurrency(row.closingDebit) : '—'}</td>
                    <td className="px-5 py-2 text-right font-mono">{row.closingCredit > 0 ? formatCurrency(row.closingCredit) : '—'}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-navy-900 bg-slate-50 font-semibold text-navy-900">
                  <td colSpan={3} className="px-5 py-2.5">Totals</td>
                  <td className="px-5 py-2.5 text-right font-mono">{formatCurrency(totalTbDebit)}</td>
                  <td className="px-5 py-2.5 text-right font-mono">{formatCurrency(totalTbCredit)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {tab === 'pnl' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-navy-900">Income</div>
            <div className="divide-y divide-slate-100 px-5 text-xs">
              {incomeRows.map((r) => (
                <div key={r.account.id} className="flex justify-between py-2.5">
                  <span>{r.account.code} · {r.account.name}</span>
                  <span className="font-mono font-medium">{formatCurrency(r.netBalance)}</span>
                </div>
              ))}
              <div className="flex justify-between py-3 font-semibold text-navy-900 border-t border-slate-200">
                <span>Total Revenue</span>
                <span className="font-mono">{formatCurrency(totalIncome)}</span>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-navy-900">Expenses</div>
            <div className="divide-y divide-slate-100 px-5 text-xs">
              {expenseRows.map((r) => (
                <div key={r.account.id} className="flex justify-between py-2.5">
                  <span>{r.account.code} · {r.account.name}</span>
                  <span className="font-mono font-medium">{formatCurrency(r.netBalance)}</span>
                </div>
              ))}
              <div className="flex justify-between py-3 font-semibold text-navy-900 border-t border-slate-200">
                <span>Total Expenses</span>
                <span className="font-mono">{formatCurrency(totalExpense)}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 flex items-center justify-between rounded-lg bg-navy-900 text-white px-6 py-4">
            <span className="text-sm font-medium">Net Profit / (Loss) for Period</span>
            <span className="font-mono text-xl font-semibold">{formatCurrency(netProfit)}</span>
          </div>
        </div>
      )}

      {tab === 'bs' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-navy-900">Assets</div>
            <div className="divide-y divide-slate-100 px-5 text-xs">
              {assetRows.map((r) => (
                <div key={r.account.id} className="flex justify-between py-2.5">
                  <span>{r.account.code} · {r.account.name}</span>
                  <span className="font-mono">{formatCurrency(r.netBalance)}</span>
                </div>
              ))}
              <div className="flex justify-between py-3 font-semibold text-navy-900 border-t border-slate-200">
                <span>Total Assets</span>
                <span className="font-mono">{formatCurrency(totalAssets)}</span>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-navy-900">Liabilities &amp; Equity</div>
            <div className="divide-y divide-slate-100 px-5 text-xs">
              {[...liabRows, ...equityRows].map((r) => (
                <div key={r.account.id} className="flex justify-between py-2.5">
                  <span>{r.account.code} · {r.account.name}</span>
                  <span className="font-mono">{formatCurrency(r.netBalance)}</span>
                </div>
              ))}
              <div className="flex justify-between py-2.5 text-teal-700">
                <span>Current Period Profit / (Loss)</span>
                <span className="font-mono">{formatCurrency(netProfit)}</span>
              </div>
              <div className="flex justify-between py-3 font-semibold text-navy-900 border-t border-slate-200">
                <span>Total Liabilities + Equity</span>
                <span className="font-mono">{formatCurrency(totalLiab + totalEquity + netProfit)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Post Journal Voucher Modal */}
      <Modal
        open={jeModal}
        onClose={() => setJeModal(false)}
        title="Post Double-Entry Voucher"
        subtitle="Debits must strictly equal Credits. Optional reference key blocks duplicate entries."
        size="lg"
        footer={
          <>
            <span className={`mr-auto text-xs font-mono font-semibold ${jeCheck.balanced ? 'text-emerald-700' : 'text-red-700'}`}>
              Dr: {formatCurrency(jeCheck.totalDebit)} | Cr: {formatCurrency(jeCheck.totalCredit)} {jeCheck.balanced ? '(Balanced)' : `(Diff ${formatCurrency(jeCheck.difference)})`}
            </span>
            <Button variant="outline" size="sm" onClick={() => setJeModal(false)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={handlePostJE}>Post Voucher</Button>
          </>
        }
      >
        <div className="space-y-4">
          {jeError && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{jeError}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select label="Voucher Type" value={voucherType} onChange={(e) => setVoucherType(e.target.value as VoucherType)} options={['Journal', 'Payment', 'Receipt', 'Contra', 'Sales', 'Purchase'].map((v) => ({ label: v, value: v }))} />
            <Input label="Date" type="date" value={jeDate} onChange={(e) => setJeDate(e.target.value)} />
            <Input label="Unique Ref Key (optional)" placeholder="e.g. EXP-GAS-MAR" value={refKey} onChange={(e) => setRefKey(e.target.value)} />
          </div>
          <Input label="Narration" placeholder="Describe accounting transaction..." value={narration} onChange={(e) => setNarration(e.target.value)} />

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>Journal Lines</span>
              <button
                type="button"
                className="text-teal-700 hover:underline"
                onClick={() => setLines((prev) => [...prev, { accountId: state.accounts[0]?.id || '', debit: 0, credit: 0 }])}
              >
                + Add Line
              </button>
            </div>
            {lines.map((line, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-6">
                  <Dropdown
                    value={line.accountId}
                    className="w-full"
                    menuClassName="w-[18.125rem]"
                    onChange={(val) => setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, accountId: val } : l)))}
                    options={state.accounts.map((a) => ({
                      value: a.id,
                      label: a.name,
                      badge: a.code,
                    }))}
                  />
                </div>
                <input
                  type="number"
                  placeholder="Debit"
                  value={line.debit || ''}
                  onChange={(e) => setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, debit: Number(e.target.value) || 0, credit: 0 } : l)))}
                  className="col-span-2 rounded border border-slate-300 px-2 py-1.5 text-xs font-mono text-right"
                />
                <input
                  type="number"
                  placeholder="Credit"
                  value={line.credit || ''}
                  onChange={(e) => setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, credit: Number(e.target.value) || 0, debit: 0 } : l)))}
                  className="col-span-3 rounded border border-slate-300 px-2 py-1.5 text-xs font-mono text-right"
                />
                <button
                  type="button"
                  onClick={() => lines.length > 2 && setLines((prev) => prev.filter((_, i) => i !== idx))}
                  className="col-span-1 text-slate-400 hover:text-red-600 flex justify-center"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      <Modal
        open={accModal}
        onClose={() => setAccModal(false)}
        title="Add Ledger Account"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setAccModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                if (!accCode || !accName) return;
                addAccount({ id: `acc-${accCode}`, code: accCode, name: accName, type: accType, openingBalance: Number(accOpening) || 0 });
                setAccModal(false);
              }}
            >
              Save Account
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input label="Account Code" placeholder="5400" value={accCode} onChange={(e) => setAccCode(e.target.value)} />
          <Input label="Account Name" placeholder="Cold Chain Maintenance" value={accName} onChange={(e) => setAccName(e.target.value)} />
          <Select label="Account Type" value={accType} onChange={(e) => setAccType(e.target.value as AccountType)} options={['Asset', 'Liability', 'Equity', 'Income', 'Expense'].map((t) => ({ label: t, value: t }))} />
          <Input label="Opening Balance (₹)" type="number" value={accOpening} onChange={(e) => setAccOpening(e.target.value)} />
        </div>
      </Modal>
    </div>
  );
};
