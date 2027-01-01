import React, { useMemo, useState } from 'react';
import { useApp } from '../../store/AppContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { DataTable, ColumnDef } from '../../components/ui/DataTable';
import { formatCurrency } from '../../utils/format';

type ReportKey =
  | 'employee'
  | 'attendance'
  | 'payroll'
  | 'patient'
  | 'diet'
  | 'kitchen'
  | 'inventory'
  | 'purchase'
  | 'sales'
  | 'delivery'
  | 'finance'
  | 'banking';

const REPORT_TYPES: { key: ReportKey; label: string }[] = [
  { key: 'employee', label: 'Employee' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'payroll', label: 'Payroll' },
  { key: 'patient', label: 'Patients' },
  { key: 'diet', label: 'Diet Orders' },
  { key: 'kitchen', label: 'Kitchen Production' },
  { key: 'inventory', label: 'Inventory' },
  { key: 'purchase', label: 'Purchase' },
  { key: 'sales', label: 'Sales & Billing' },
  { key: 'delivery', label: 'Delivery' },
  { key: 'finance', label: 'Finance Ledger' },
  { key: 'banking', label: 'Banking' },
];

export const ReportsPage: React.FC = () => {
  const { state, selectedBranchId } = useApp();
  const [active, setActive] = useState<ReportKey>('employee');

  const branchMatch = (bid: string) => selectedBranchId === 'ALL' || bid === selectedBranchId;

  const { rows, columns, title } = useMemo(() => {
    switch (active) {
      case 'employee':
        return {
          title: 'Employee Master Report',
          rows: state.employees.filter((e) => branchMatch(e.branchId)),
          columns: [
            { key: 'empCode', header: 'Code' },
            { key: 'name', header: 'Name' },
            { key: 'email', header: 'Email' },
            { key: 'role', header: 'Role' },
            { key: 'basicSalary', header: 'Basic', align: 'right' as const, render: (r: Record<string, unknown>) => formatCurrency(Number(r.basicSalary)) },
            { key: 'status', header: 'Status' },
          ],
        };
      case 'attendance':
        return {
          title: 'Attendance Register Report',
          rows: state.attendance.filter((a) => branchMatch(a.branchId)),
          columns: [
            { key: 'date', header: 'Date' },
            { key: 'employeeId', header: 'Employee', exportValue: (r: Record<string, unknown>) => state.employees.find((e) => e.id === r.employeeId)?.name || '', render: (r: Record<string, unknown>) => state.employees.find((e) => e.id === r.employeeId)?.name || String(r.employeeId) },
            { key: 'punchIn', header: 'In' },
            { key: 'punchOut', header: 'Out' },
            { key: 'workHours', header: 'Work Hrs', align: 'right' as const },
            { key: 'status', header: 'Status' },
          ],
        };
      case 'payroll':
        return {
          title: 'Monthly Payroll Report',
          rows: state.payroll.filter((p) => branchMatch(p.branchId)),
          columns: [
            { key: 'month', header: 'Month' },
            { key: 'employeeId', header: 'Employee', render: (r: Record<string, unknown>) => state.employees.find((e) => e.id === r.employeeId)?.name || String(r.employeeId) },
            { key: 'grossSalary', header: 'Gross', align: 'right' as const },
            { key: 'totalDeductions', header: 'Deductions', align: 'right' as const },
            { key: 'netSalary', header: 'Net Payable', align: 'right' as const },
            { key: 'status', header: 'Status' },
          ],
        };
      case 'patient':
        return {
          title: 'Patient Diet Census Report',
          rows: state.patients.filter((p) => branchMatch(p.branchId)),
          columns: [
            { key: 'mrn', header: 'MRN' },
            { key: 'name', header: 'Patient Name' },
            { key: 'ward', header: 'Ward' },
            { key: 'bedNo', header: 'Bed' },
            { key: 'admissionDate', header: 'Admitted' },
            { key: 'status', header: 'Status' },
          ],
        };
      case 'diet':
        return {
          title: 'Diet Orders Report',
          rows: state.dietOrders.filter((d) => branchMatch(d.branchId)),
          columns: [
            { key: 'orderNo', header: 'Order No' },
            { key: 'date', header: 'Date' },
            { key: 'orderType', header: 'Type' },
            { key: 'mealSlot', header: 'Meal' },
            { key: 'servings', header: 'Servings', align: 'right' as const },
            { key: 'status', header: 'Status' },
          ],
        };
      case 'kitchen':
        return {
          title: 'Kitchen Production Report',
          rows: state.productionOrders.filter((p) => branchMatch(p.branchId)),
          columns: [
            { key: 'batchNo', header: 'Batch' },
            { key: 'date', header: 'Date' },
            { key: 'mealSlot', header: 'Meal' },
            { key: 'plannedServings', header: 'Planned', align: 'right' as const },
            { key: 'actualServings', header: 'Actual', align: 'right' as const },
            { key: 'wastageKg', header: 'Wastage kg', align: 'right' as const },
            { key: 'status', header: 'Status' },
          ],
        };
      case 'inventory':
        return {
          title: 'Inventory Batch & Valuation Report',
          rows: state.stockBatches.filter((b) => branchMatch(b.branchId)),
          columns: [
            { key: 'batchNo', header: 'Batch' },
            { key: 'itemId', header: 'Item', render: (r: Record<string, unknown>) => state.items.find((i) => i.id === r.itemId)?.name || String(r.itemId) },
            { key: 'expiryDate', header: 'Expiry' },
            { key: 'onHandQty', header: 'On Hand', align: 'right' as const },
            { key: 'reservedQty', header: 'Reserved', align: 'right' as const },
            { key: 'unitCost', header: 'Unit Cost', align: 'right' as const },
          ],
        };
      case 'purchase':
        return {
          title: 'Purchase Orders Report',
          rows: state.purchaseOrders.filter((p) => branchMatch(p.branchId)),
          columns: [
            { key: 'poNo', header: 'PO No' },
            { key: 'date', header: 'Date' },
            { key: 'totalAmount', header: 'Total Amount', align: 'right' as const },
            { key: 'paidAmount', header: 'Paid', align: 'right' as const },
            { key: 'status', header: 'Status' },
          ],
        };
      case 'sales':
        return {
          title: 'Hospital Sales & Billing Report',
          rows: state.invoices.filter((i) => branchMatch(i.branchId)),
          columns: [
            { key: 'invoiceNo', header: 'Invoice No' },
            { key: 'periodLabel', header: 'Period' },
            { key: 'totalMeals', header: 'Meals', align: 'right' as const },
            { key: 'totalAmount', header: 'Total', align: 'right' as const },
            { key: 'collectedAmount', header: 'Collected', align: 'right' as const },
            { key: 'status', header: 'Status' },
          ],
        };
      case 'delivery':
        return {
          title: 'Meal Delivery Performance Report',
          rows: state.deliveries.filter((d) => branchMatch(d.branchId)),
          columns: [
            { key: 'deliveryNo', header: 'Delivery No' },
            { key: 'date', header: 'Date' },
            { key: 'ward', header: 'Ward' },
            { key: 'traysCount', header: 'Trays', align: 'right' as const },
            { key: 'qrCode', header: 'QR Ref' },
            { key: 'status', header: 'Status' },
          ],
        };
      case 'finance':
        return {
          title: 'Finance Voucher Ledger Report',
          rows: state.journalEntries.filter((j) => branchMatch(j.branchId)),
          columns: [
            { key: 'voucherNo', header: 'Voucher' },
            { key: 'voucherType', header: 'Type' },
            { key: 'date', header: 'Date' },
            { key: 'narration', header: 'Narration' },
            { key: 'postedBy', header: 'Posted By' },
          ],
        };
      case 'banking':
        return {
          title: 'Banking Statement Report',
          rows: state.bankTransactions.filter((t) => branchMatch(t.branchId)),
          columns: [
            { key: 'date', header: 'Date' },
            { key: 'type', header: 'Mode' },
            { key: 'counterparty', header: 'Counterparty' },
            { key: 'referenceNo', header: 'Reference' },
            { key: 'amount', header: 'Amount', align: 'right' as const },
            { key: 'reconciled', header: 'Reconciled' },
          ],
        };
    }
  }, [active, state, selectedBranchId]);

  return (
    <div className="space-y-3.5">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Unified reporting hub across all 12 ERP domains with search, branch filtering, Excel (.xlsx), and PDF export"
      />

      <div className="flex flex-wrap gap-1.5">
        {REPORT_TYPES.map((rt) => (
          <button
            key={rt.key}
            type="button"
            onClick={() => setActive(rt.key)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap ${
              active === rt.key
                ? 'border-navy-900 bg-navy-900 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {rt.label}
          </button>
        ))}
      </div>

      <DataTable
        data={rows as unknown as ({ id?: string } & Record<string, unknown>)[]}
        columns={columns as ColumnDef<{ id?: string } & Record<string, unknown>>[]}
        exportFilename={`${active}_erp_report`}
        exportTitle={title}
        searchPlaceholder={`Search ${active} report rows...`}
      />
    </div>
  );
};
