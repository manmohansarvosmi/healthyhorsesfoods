import React, { useMemo, useState } from 'react';
import { Plus, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { BankTransaction } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { formatCurrency, todayISO } from '../../utils/format';

export const BankingPage: React.FC = () => {
  const { state, selectedBranchId, addBankAccount, addBankTransaction, toggleBankReconcile } = useApp();
  const [txModal, setTxModal] = useState(false);
  const [accModal, setAccModal] = useState(false);

  const [txAccId, setTxAccId] = useState(state.bankAccounts[0]?.id || '');
  const [txType, setTxType] = useState<BankTransaction['type']>('Deposit');
  const [txAmount, setTxAmount] = useState('50000');
  const [txParty, setTxParty] = useState('');
  const [txRef, setTxRef] = useState('');

  const [baName, setBaName] = useState('');
  const [baBank, setBaBank] = useState('HDFC Bank');
  const [baNo, setBaNo] = useState('');
  const [baIfsc, setBaIfsc] = useState('HDFC0000124');
  const [baType, setBaType] = useState<'Bank' | 'Cash'>('Bank');

  const branchMatch = (bid: string) => selectedBranchId === 'ALL' || bid === selectedBranchId;
  const accounts = useMemo(() => state.bankAccounts.filter((b) => branchMatch(b.branchId)), [state.bankAccounts, selectedBranchId]);
  const transactions = useMemo(() => state.bankTransactions.filter((t) => branchMatch(t.branchId)), [state.bankTransactions, selectedBranchId]);

  return (
    <div className="space-y-3.5">
      <PageHeader
        title="Banking & Cash"
        subtitle="Bank & cash accounts, deposits, withdrawals, UPI/cheque entries, and bank reconciliation"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setAccModal(true)}>Add Account</Button>
            <Button variant="primary" size="sm" onClick={() => setTxModal(true)}>
              <Plus className="h-4 w-4" /> Record Transaction
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {accounts.map((acc) => (
          <div key={acc.id} className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>{acc.bankName}</span>
              <span>{acc.type}</span>
            </div>
            <p className="mt-1 font-semibold text-sm text-navy-900">{acc.accountName}</p>
            <p className="mt-0.5 font-mono text-xs text-slate-500">{acc.accountNumber}</p>
            <p className="mt-4 font-display text-2xl font-semibold text-navy-900 tabular-nums">{formatCurrency(acc.balance)}</p>
          </div>
        ))}
      </div>

      <DataTable
        data={transactions}
        exportFilename="bank_transactions"
        exportTitle="Bank & Cash Transaction Statement"
        columns={[
          { key: 'date', header: 'Date', render: (r) => <span className="font-mono text-xs">{r.date}</span> },
          { key: 'type', header: 'Mode' },
          { key: 'counterparty', header: 'Counterparty', render: (r) => <div><p className="text-xs font-medium text-navy-900">{r.counterparty}</p><p className="text-[0.6875rem] text-slate-500">{r.notes}</p></div> },
          { key: 'referenceNo', header: 'Ref / Cheque', render: (r) => <span className="font-mono text-xs">{r.chequeNo ? `CHQ ${r.chequeNo}` : r.referenceNo}</span> },
          {
            key: 'amount',
            header: 'Amount',
            align: 'right',
            render: (r) => (
              <span className={`font-mono font-semibold ${r.amount >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                {r.amount >= 0 ? '+' : ''}{formatCurrency(r.amount)}
              </span>
            ),
          },
          {
            key: 'reconciled',
            header: 'Reconciliation',
            align: 'right',
            render: (r) => (
              <Button size="sm" variant={r.reconciled ? 'ghost' : 'outline'} onClick={() => toggleBankReconcile(r.id)}>
                <CheckCircle2 className={`h-3.5 w-3.5 ${r.reconciled ? 'text-emerald-600' : 'text-slate-400'}`} />
                {r.reconciled ? 'Reconciled' : 'Mark Reconciled'}
              </Button>
            ),
          },
        ]}
      />

      <Modal
        open={txModal}
        onClose={() => setTxModal(false)}
        title="Record Bank / Cash Transaction"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setTxModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                const rawAmt = Math.abs(Number(txAmount) || 0);
                const signed = txType === 'Withdrawal' || txType === 'Cheque' ? -rawAmt : rawAmt;
                const ba = state.bankAccounts.find((b) => b.id === txAccId);
                addBankTransaction({
                  bankAccountId: txAccId,
                  branchId: ba?.branchId || 'br-mum',
                  date: todayISO(),
                  type: txType,
                  amount: signed,
                  counterparty: txParty || 'General Party',
                  referenceNo: txRef || `TX-${Date.now().toString().slice(-5)}`,
                  reconciled: false,
                  notes: `${txType} entry`,
                });
                setTxModal(false);
              }}
            >
              Save Transaction
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Select label="Account" value={txAccId} onChange={(e) => setTxAccId(e.target.value)} options={state.bankAccounts.map((b) => ({ label: b.accountName, value: b.id }))} />
          <Select label="Type" value={txType} onChange={(e) => setTxType(e.target.value as BankTransaction['type'])} options={['Deposit', 'Withdrawal', 'Transfer', 'UPI', 'Cheque'].map((v) => ({ label: v, value: v }))} />
          <Input label="Amount (₹)" type="number" value={txAmount} onChange={(e) => setTxAmount(e.target.value)} />
          <Input label="Counterparty" value={txParty} onChange={(e) => setTxParty(e.target.value)} />
          <Input label="Reference / UTR / Cheque No." value={txRef} onChange={(e) => setTxRef(e.target.value)} />
        </div>
      </Modal>

      <Modal
        open={accModal}
        onClose={() => setAccModal(false)}
        title="Add Bank / Cash Account"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setAccModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                if (!baName.trim()) return;
                addBankAccount({
                  branchId: selectedBranchId === 'ALL' ? state.branches[0]?.id || 'br-mum' : selectedBranchId,
                  accountName: baName,
                  bankName: baType === 'Cash' ? 'Cash in Hand' : baBank,
                  accountNumber: baNo || `ACCT-${Date.now().toString().slice(-6)}`,
                  ifsc: baType === 'Cash' ? '—' : baIfsc,
                  type: baType,
                  balance: 0,
                });
                setAccModal(false);
              }}
            >
              Create Account
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input label="Account Name" value={baName} onChange={(e) => setBaName(e.target.value)} />
          <Select label="Type" value={baType} onChange={(e) => setBaType(e.target.value as 'Bank')} options={[{ label: 'Bank', value: 'Bank' }, { label: 'Cash', value: 'Cash' }]} />
          <Input label="Bank Name" value={baBank} onChange={(e) => setBaBank(e.target.value)} />
          <Input label="Account Number" value={baNo} onChange={(e) => setBaNo(e.target.value)} />
          <Input label="IFSC" value={baIfsc} onChange={(e) => setBaIfsc(e.target.value)} />
        </div>
      </Modal>
    </div>
  );
};
