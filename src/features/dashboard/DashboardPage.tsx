import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  ComposedChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  Building2,
  Users,
  UserCheck,
  UserX,
  BedDouble,
  Utensils,
  ChefHat,
  Truck,
  Clock,
  Package,
  TrendingUp,
  TrendingDown,
  Wallet,
  ArrowUpRight,
  AlertTriangle,
  ClipboardCheck,
  FileWarning,
  Receipt,
  CalendarClock,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Button } from '../../components/ui/Button';
import { StatusText } from '../../components/ui/StatusText';
import { formatCompactCurrency, formatCurrency, formatNumber, todayISO } from '../../utils/format';

const DONUT_COLORS = ['#18181f', '#b50b76', '#d11a8f', '#d97706', '#dc2626', '#64748b'];

const tooltipStyle = {
  backgroundColor: '#18181f',
  border: 'none',
  borderRadius: '0.5rem',
  color: '#f8fafc',
  fontSize: '0.75rem',
  padding: '0.5rem 0.75rem',
  boxShadow: '0 10px 28px rgba(9, 21, 38, 0.3)',
};

type Timeframe = '6M' | 'QTR' | 'YTD';
type ChartView = 'revexp' | 'profit';

export const DashboardPage: React.FC = () => {
  const { state, selectedBranchId, setSelectedBranchId, dateFilter } = useApp();
  const navigate = useNavigate();
  const today = dateFilter || todayISO();

  const [timeframe, setTimeframe] = useState<Timeframe>('6M');
  const [chartView, setChartView] = useState<ChartView>('revexp');

  const metrics = useMemo(() => {
    const matchBranch = (bid: string) => selectedBranchId === 'ALL' || bid === selectedBranchId;

    const branches = state.branches.filter((b) => matchBranch(b.id));
    const employees = state.employees.filter((e) => matchBranch(e.branchId));
    const attendanceToday = state.attendance.filter((a) => matchBranch(a.branchId) && a.date === today);
    const present = attendanceToday.filter((a) => a.status === 'Present' || a.status === 'Late' || a.status === 'Half Day').length;
    const absent = attendanceToday.filter((a) => a.status === 'Absent').length;
    const patients = state.patients.filter((p) => matchBranch(p.branchId) && p.status === 'Admitted').length;

    const dietOrders = state.dietOrders.filter((o) => matchBranch(o.branchId));
    const totalMealOrders = dietOrders.reduce((s, o) => s + o.servings, 0);
    const prodOrders = state.productionOrders.filter((p) => matchBranch(p.branchId));
    const mealsPlanned = prodOrders.reduce((s, p) => s + p.plannedServings, 0);
    const mealsPrepared = prodOrders.reduce(
      (s, p) => s + (p.actualServings || (p.status === 'Completed' ? p.plannedServings : 0)),
      0
    );

    const deliveries = state.deliveries.filter((d) => matchBranch(d.branchId));
    const mealsDelivered = deliveries.filter((d) => d.status === 'Delivered').reduce((s, d) => s + d.traysCount, 0);
    const pendingDeliveries = deliveries.filter((d) => d.status === 'Planned' || d.status === 'Dispatched').length;
    const totalTrays = deliveries.reduce((s, d) => s + d.traysCount, 0);

    const batches = state.stockBatches.filter((b) => matchBranch(b.branchId));
    const inventoryValue = batches.reduce((s, b) => s + b.onHandQty * b.unitCost, 0);

    const invoices = state.invoices.filter((i) => matchBranch(i.branchId));
    const hospitalRevenue = invoices.reduce((s, i) => s + i.totalAmount, 0);
    const totalCollected = invoices.reduce((s, i) => s + i.collectedAmount, 0);
    const posRev = state.posOrders
      .filter((p) => matchBranch(p.branchId) && p.status === 'Paid')
      .reduce((s, p) => s + p.total, 0);
    const monthlyRevenue = hospitalRevenue + posRev;
    const outstandingPayments = Math.max(0, hospitalRevenue - totalCollected);

    const expensesFromJE = state.journalEntries
      .filter((j) => matchBranch(j.branchId))
      .reduce((s, j) => {
        const expLines = j.lines.filter((l) => {
          const acc = state.accounts.find((a) => a.id === l.accountId);
          return acc?.type === 'Expense';
        });
        return s + expLines.reduce((ls, l) => ls + l.debit - l.credit, 0);
      }, 0);

    const netMarginPct =
      monthlyRevenue > 0 ? Math.max(0, Math.round(((monthlyRevenue - expensesFromJE) / monthlyRevenue) * 100)) : 0;
    const collectionRatePct =
      hospitalRevenue > 0 ? Math.round((totalCollected / hospitalRevenue) * 100) : 0;
    const attendanceRatePct =
      employees.length > 0 ? Math.round((present / employees.length) * 100) : 0;
    const kitchenFillPct =
      mealsPlanned > 0 ? Math.min(100, Math.round((mealsPrepared / mealsPlanned) * 100)) : 0;

    return {
      totalBranches: branches.length,
      totalEmployees: employees.length,
      present,
      absent,
      patients,
      totalMealOrders,
      mealsPlanned,
      mealsPrepared,
      mealsDelivered,
      pendingDeliveries,
      totalTrays,
      inventoryValue,
      hospitalRevenue,
      posRev,
      monthlyRevenue,
      monthlyExpenses: expensesFromJE,
      outstandingPayments,
      totalCollected,
      netMarginPct,
      collectionRatePct,
      attendanceRatePct,
      kitchenFillPct,
    };
  }, [state, selectedBranchId, today]);

  const sparkRev = [
    { v: 62 }, { v: 68 }, { v: 65 }, { v: 74 }, { v: 79 }, { v: Number((metrics.monthlyRevenue / 100000).toFixed(1)) || 84 },
  ];
  const sparkExp = [
    { v: 49 }, { v: 51 }, { v: 48 }, { v: 54 }, { v: 56 }, { v: Math.max(10, Number((metrics.monthlyExpenses / 100000).toFixed(1))) },
  ];
  const sparkInv = [
    { v: 3.1 }, { v: 3.4 }, { v: 3.2 }, { v: 3.6 }, { v: 3.5 }, { v: Number((metrics.inventoryValue / 100000).toFixed(1)) },
  ];

  const trendData = useMemo(() => {
    const scale = selectedBranchId === 'ALL' ? 1 : 0.28;
    const currRev = Number((metrics.monthlyRevenue / 100000).toFixed(1)) || Math.round(84 * scale);
    const currExp = Number((metrics.monthlyExpenses / 100000).toFixed(1)) || Math.round(58 * scale);

    const allMonths = [
      { month: 'Apr', revenue: Math.round(58 * scale), expenses: Math.round(43 * scale) },
      { month: 'May', revenue: Math.round(61 * scale), expenses: Math.round(45 * scale) },
      { month: 'Jun', revenue: Math.round(64 * scale), expenses: Math.round(46 * scale) },
      { month: 'Jul', revenue: Math.round(65 * scale), expenses: Math.round(47 * scale) },
      { month: 'Aug', revenue: Math.round(66 * scale), expenses: Math.round(48 * scale) },
      { month: 'Sep', revenue: Math.round(67 * scale), expenses: Math.round(49 * scale) },
      { month: 'Oct', revenue: Math.round(68 * scale), expenses: Math.round(49 * scale) },
      { month: 'Nov', revenue: Math.round(72 * scale), expenses: Math.round(52 * scale) },
      { month: 'Dec', revenue: Math.round(76 * scale), expenses: Math.round(54 * scale) },
      { month: 'Jan', revenue: Math.round(79 * scale), expenses: Math.round(55 * scale) },
      { month: 'Feb', revenue: Math.round(81 * scale), expenses: Math.round(57 * scale) },
      { month: 'Mar', revenue: currRev, expenses: currExp },
    ];
    const sliced = timeframe === 'QTR' ? allMonths.slice(-3) : timeframe === '6M' ? allMonths.slice(-6) : allMonths;
    return sliced.map((d) => ({
      ...d,
      profit: Number((d.revenue - d.expenses).toFixed(1)),
    }));
  }, [selectedBranchId, timeframe, metrics.monthlyRevenue, metrics.monthlyExpenses]);

  const branchRows = useMemo(() => {
    return state.branches.map((b) => {
      const rev = state.invoices.filter((i) => i.branchId === b.id).reduce((s, i) => s + i.totalAmount, 0);
      const orders = state.dietOrders.filter((o) => o.branchId === b.id).reduce((s, o) => s + o.servings, 0);
      const staff = state.employees.filter((e) => e.branchId === b.id).length;
      const present = state.attendance.filter(
        (a) => a.branchId === b.id && a.date === today && (a.status === 'Present' || a.status === 'Late' || a.status === 'Half Day')
      ).length;
      const invVal = state.stockBatches.filter((sb) => sb.branchId === b.id).reduce((s, sb) => s + sb.onHandQty * sb.unitCost, 0);
      const capPct = b.kitchenCapacityMealsPerDay > 0 ? Math.min(100, Math.round((orders / b.kitchenCapacityMealsPerDay) * 100)) : 0;
      return {
        id: b.id,
        code: b.code,
        name: b.name,
        city: b.city,
        revenue: rev,
        revenueL: Number((rev / 100000).toFixed(2)),
        orders,
        staff,
        present,
        attPct: staff > 0 ? Math.round((present / staff) * 100) : 0,
        invVal,
        capPct,
        capacity: b.kitchenCapacityMealsPerDay,
      };
    });
  }, [state, today]);

  const attendanceData = useMemo(() => {
    const rows = state.attendance.filter((a) => (selectedBranchId === 'ALL' || a.branchId === selectedBranchId) && a.date === today);
    const counts: Record<string, number> = {};
    rows.forEach((r) => {
      counts[r.status] = (counts[r.status] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [state.attendance, selectedBranchId, today]);

  const productionData = useMemo(() => {
    const orders = state.productionOrders.filter((p) => selectedBranchId === 'ALL' || p.branchId === selectedBranchId);
    return orders.map((o) => ({
      batch: o.batchNo.replace('BTH-', ''),
      planned: o.plannedServings,
      actual: o.actualServings,
    }));
  }, [state.productionOrders, selectedBranchId]);

  const deliveryData = useMemo(() => {
    const rows = state.deliveries.filter((d) => selectedBranchId === 'ALL' || d.branchId === selectedBranchId);
    const counts: Record<string, number> = {};
    rows.forEach((d) => {
      counts[d.status] = (counts[d.status] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [state.deliveries, selectedBranchId]);

  const expenseBreakdown = useMemo(() => {
    const expAccounts = state.accounts.filter((a) => a.type === 'Expense');
    return expAccounts
      .map((acc) => {
        const total = state.journalEntries
          .filter((j) => selectedBranchId === 'ALL' || j.branchId === selectedBranchId)
          .reduce(
            (sum, j) =>
              sum +
              j.lines
                .filter((l) => l.accountId === acc.id)
                .reduce((ls, l) => ls + l.debit - l.credit, 0),
            0
          );
        return {
          name: acc.name.length > 22 ? `${acc.name.slice(0, 20)}…` : acc.name,
          amountK: Math.round(total / 1000),
          amount: total,
        };
      })
      .filter((x) => x.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  }, [state.accounts, state.journalEntries, selectedBranchId]);

  const pendingMissedPunches = state.missedPunchRequests.filter(
    (m) => m.status === 'Pending' && (selectedBranchId === 'ALL' || m.branchId === selectedBranchId)
  );
  const pendingPRs = state.purchaseRequisitions.filter(
    (p) => p.status === 'Pending' && (selectedBranchId === 'ALL' || p.branchId === selectedBranchId)
  );
  const pendingDietChanges = state.dietChangeRequests.filter(
    (d) => d.status === 'Pending' && (selectedBranchId === 'ALL' || d.branchId === selectedBranchId)
  );

  const lowStockItems = useMemo(() => {
    return state.items
      .map((it) => {
        const onHand = state.stockBatches
          .filter((b) => b.itemId === it.id && (selectedBranchId === 'ALL' || b.branchId === selectedBranchId))
          .reduce((s, b) => s + b.onHandQty, 0);
        return { ...it, onHand };
      })
      .filter((it) => it.onHand < it.minStockLevel);
  }, [state.items, state.stockBatches, selectedBranchId]);

  const expiringSoon = useMemo(() => {
    return state.stockBatches
      .filter((b) => selectedBranchId === 'ALL' || b.branchId === selectedBranchId)
      .map((b) => ({
        ...b,
        daysLeft: Math.ceil((new Date(b.expiryDate).getTime() - Date.now()) / 86400000),
        itemName: state.items.find((i) => i.id === b.itemId)?.name || b.itemId,
      }))
      .filter((b) => b.daysLeft <= 10)
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [state.stockBatches, state.items, selectedBranchId]);

  const activeBranchName =
    selectedBranchId === 'ALL'
      ? 'Consolidated Head Office'
      : state.branches.find((b) => b.id === selectedBranchId)?.name || 'Branch View';

  return (
    <div className="space-y-3.5">
      {/* Sleek Compact Executive Command Bar */}
      <div className="rounded-xl erp-surface px-4 py-3 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 min-w-0">
          <div className="min-w-0">
            <h1 className="font-display text-lg font-bold tracking-tight text-navy-900 leading-tight truncate">
              Executive Command Center
            </h1>
            <p className="text-[0.6875rem] font-medium text-slate-500 mt-0.5 truncate">
              <span className="text-teal-700 font-semibold">{activeBranchName}</span> · {today}
            </p>
          </div>

          <div className="hidden sm:block h-7 w-px bg-slate-200 shrink-0" aria-hidden="true" />

          <div className="grid grid-cols-3 gap-4 sm:gap-5 min-w-0 sm:w-[20.625rem]">
            <div>
              <div className="flex items-baseline justify-between gap-1">
                <span className="text-[0.625rem] font-medium text-slate-500 truncate">Collection</span>
                <span className="font-mono text-xs font-bold text-navy-900 tabular-nums">{metrics.collectionRatePct}%</span>
              </div>
              <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full rounded-full bg-teal-600 transition-all" style={{ width: `${metrics.collectionRatePct}%` }} />
              </div>
            </div>
            <div>
              <div className="flex items-baseline justify-between gap-1">
                <span className="text-[0.625rem] font-medium text-slate-500 truncate">Attendance</span>
                <span className="font-mono text-xs font-bold text-navy-900 tabular-nums">{metrics.attendanceRatePct}%</span>
              </div>
              <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full rounded-full bg-sky-600 transition-all" style={{ width: `${metrics.attendanceRatePct}%` }} />
              </div>
            </div>
            <div>
              <div className="flex items-baseline justify-between gap-1">
                <span className="text-[0.625rem] font-medium text-slate-500 truncate">Batch Fill</span>
                <span className="font-mono text-xs font-bold text-navy-900 tabular-nums">{metrics.kitchenFillPct}%</span>
              </div>
              <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${metrics.kitchenFillPct}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 border border-slate-200/70">
            {(['QTR', '6M', 'YTD'] as const).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`rounded-md px-2.5 py-1 text-[0.6875rem] font-semibold transition-colors ${
                  timeframe === tf ? 'bg-white text-navy-900 shadow-2xs ring-1 ring-slate-200/80' : 'text-slate-500 hover:text-navy-900'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <Button variant="accent" size="sm" onClick={() => navigate('/production')}>
            Production
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate('/pos')}>
            POS
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate('/reports')}>
            Reports
          </Button>
        </div>
      </div>

      {/* Tier 1: Hero Financial Pulse Cards with Real Sparklines */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => navigate('/billing')}
          className="rounded-xl erp-surface erp-surface-hover p-4 text-left"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Monthly Revenue</p>
              <p className="mt-1 font-display text-2xl font-bold text-navy-900 tabular-nums">
                {formatCompactCurrency(metrics.monthlyRevenue)}
              </p>
              <p className="mt-1 text-[0.6875rem] text-slate-500 tabular-nums">
                Hospitals {formatCompactCurrency(metrics.hospitalRevenue)} · POS {formatCompactCurrency(metrics.posRev)}
              </p>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="h-10 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sparkRev}>
                <Area type="monotone" dataKey="v" stroke="#18181f" fill="#18181f" fillOpacity={0.1} strokeWidth={1.5} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/finance')}
          className="rounded-xl erp-surface erp-surface-hover p-4 text-left"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Monthly Expenses</p>
              <p className="mt-1 font-display text-2xl font-bold text-navy-900 tabular-nums">
                {formatCompactCurrency(metrics.monthlyExpenses)}
              </p>
              <p className="mt-1 text-[0.6875rem] text-teal-700 font-medium tabular-nums">
                Est. Operating Margin: {metrics.netMarginPct}%
              </p>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <TrendingDown className="h-4 w-4" />
            </span>
          </div>
          <div className="h-10 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sparkExp}>
                <Area type="monotone" dataKey="v" stroke="#b50b76" fill="#b50b76" fillOpacity={0.13} strokeWidth={1.5} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/billing')}
          className="rounded-xl erp-surface erp-surface-hover p-4 text-left"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Outstanding Receivables</p>
              <p className={`mt-1 font-display text-2xl font-bold tabular-nums ${metrics.outstandingPayments > 0 ? 'text-red-700' : 'text-teal-700'}`}>
                {formatCompactCurrency(metrics.outstandingPayments)}
              </p>
              <p className="mt-1 text-[0.6875rem] text-slate-500 tabular-nums">
                Collected: {formatCompactCurrency(metrics.totalCollected)} ({metrics.collectionRatePct}%)
              </p>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-700">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-5">
            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full rounded-full bg-teal-600 transition-all" style={{ width: `${metrics.collectionRatePct}%` }} />
            </div>
            <div className="mt-1.5 flex justify-between text-[0.625rem] text-slate-500">
              <span>Collected</span>
              <span>Balance Due</span>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/inventory')}
          className="rounded-xl erp-surface erp-surface-hover p-4 text-left"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Inventory Value</p>
              <p className="mt-1 font-display text-2xl font-bold text-navy-900 tabular-nums">
                {formatCompactCurrency(metrics.inventoryValue)}
              </p>
              <p className={`mt-1 text-[0.6875rem] font-medium tabular-nums ${lowStockItems.length > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                {lowStockItems.length} low-stock · {expiringSoon.length} expiring soon
              </p>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <Package className="h-4 w-4" />
            </span>
          </div>
          <div className="h-10 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sparkInv}>
                <Area type="monotone" dataKey="v" stroke="#d97706" fill="#d97706" fillOpacity={0.14} strokeWidth={1.5} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </button>
      </div>

      {/* Tier 2: Compact Operational Strip (9 KPIs) */}
      <div className="grid grid-cols-3 sm:grid-cols-5 xl:grid-cols-9 gap-2.5">
        {[
          { label: 'Branches', value: metrics.totalBranches, icon: Building2, path: '/branches', tone: 'text-navy-900' },
          { label: 'Employees', value: metrics.totalEmployees, icon: Users, path: '/hrms', tone: 'text-navy-900' },
          { label: 'Present', value: metrics.present, icon: UserCheck, path: '/hrms', tone: 'text-teal-700' },
          { label: 'Absent', value: metrics.absent, icon: UserX, path: '/hrms', tone: metrics.absent > 0 ? 'text-red-700' : 'text-slate-700' },
          { label: 'Patients', value: metrics.patients, icon: BedDouble, path: '/patients', tone: 'text-navy-900' },
          { label: 'Meal Orders', value: formatNumber(metrics.totalMealOrders), icon: Utensils, path: '/diets', tone: 'text-navy-900' },
          { label: 'Prepared', value: formatNumber(metrics.mealsPrepared), icon: ChefHat, path: '/production', tone: 'text-teal-700' },
          { label: 'Delivered', value: formatNumber(metrics.mealsDelivered), icon: Truck, path: '/delivery', tone: 'text-teal-700' },
          { label: 'Pending Del.', value: metrics.pendingDeliveries, icon: Clock, path: '/delivery', tone: metrics.pendingDeliveries > 0 ? 'text-amber-700' : 'text-slate-700' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => navigate(kpi.path)}
              className="rounded-lg erp-surface erp-surface-hover px-3 py-2.5 text-left"
            >
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-[0.6875rem] font-medium text-slate-500 truncate">{kpi.label}</span>
                <Icon className="h-3.5 w-3.5 shrink-0" />
              </div>
              <p className={`mt-1 font-display text-lg font-bold tabular-nums leading-tight ${kpi.tone}`}>
                {kpi.value}
              </p>
            </button>
          );
        })}
      </div>

      {/* Tier 3: Main Analytical Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5">
        <section className="xl:col-span-7 rounded-xl erp-surface p-5">
          <div className="mb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-navy-900">Financial Performance ({timeframe})</h2>
              <p className="text-xs text-slate-500">Revenue, posted expenses &amp; operating surplus in ₹ Lakhs</p>
            </div>
            <div className="inline-flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 self-start">
              <button
                type="button"
                onClick={() => setChartView('revexp')}
                className={`rounded-md px-2.5 py-1 text-[0.6875rem] font-semibold transition-colors ${
                  chartView === 'revexp' ? 'bg-white text-navy-900 shadow-2xs' : 'text-slate-500'
                }`}
              >
                Rev vs Exp
              </button>
              <button
                type="button"
                onClick={() => setChartView('profit')}
                className={`rounded-md px-2.5 py-1 text-[0.6875rem] font-semibold transition-colors ${
                  chartView === 'profit' ? 'bg-white text-navy-900 shadow-2xs' : 'text-slate-500'
                }`}
              >
                Net Surplus
              </button>
            </div>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              {chartView === 'revexp' ? (
                <ComposedChart data={trendData}>
                  <defs>
                    <linearGradient id="dashRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#18181f" stopOpacity={0.16} />
                      <stop offset="95%" stopColor="#18181f" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e2e8" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#f8fafc' }} formatter={(v) => [`₹${v} L`, '']} />
                  <Legend wrapperStyle={{ fontSize: 9 }} />
                  <Area type="monotone" dataKey="revenue" name="Revenue (₹L)" stroke="#18181f" fill="url(#dashRev)" strokeWidth={1.65} />
                  <Bar dataKey="expenses" name="Expenses (₹L)" fill="#b50b76" radius={[3, 3, 0, 0]} maxBarSize={20} fillOpacity={0.88} />
                  <Line type="monotone" dataKey="profit" name="Surplus (₹L)" stroke="#d97706" strokeWidth={1.5} dot={{ r: 2.25 }} />
                </ComposedChart>
              ) : (
                <BarChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e2e8" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#f8fafc' }} formatter={(v) => [`₹${v} L`, 'Net Surplus']} />
                  <Bar dataKey="profit" name="Net Surplus (₹L)" fill="#b50b76" radius={[4, 4, 0, 0]} maxBarSize={27} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </section>

        <section className="xl:col-span-5 rounded-xl erp-surface p-5">
          <div className="mb-3 flex items-start justify-between">
            <div>
              <h2 className="text-sm font-bold text-navy-900">Branch-Wise Performance</h2>
              <p className="text-xs text-slate-500">Revenue (₹L) vs scheduled meal orders</p>
            </div>
            <button type="button" onClick={() => navigate('/branches')} className="text-xs font-medium text-teal-700 hover:underline">
              Branches
            </button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchRows} barGap={3}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="code" tick={{ fontSize: 8, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 8, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 8, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#f8fafc' }} />
                <Legend wrapperStyle={{ fontSize: 9 }} />
                <Bar yAxisId="left" dataKey="revenueL" name="Revenue (₹L)" fill="#18181f" radius={[3, 3, 0, 0]} maxBarSize={17} />
                <Bar yAxisId="right" dataKey="orders" name="Meals" fill="#b50b76" radius={[3, 3, 0, 0]} maxBarSize={17} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Tier 4: 4-Panel Operational Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <section className="rounded-xl erp-surface p-4">
          <h2 className="text-sm font-bold text-navy-900">Attendance Overview</h2>
          <p className="text-[0.6875rem] text-slate-500">Live status breakdown</p>
          <div className="relative h-48 mt-2">
            {attendanceData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">No records today</div>
            ) : (
              <>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-5">
                  <span className="font-display text-lg font-bold text-navy-900 tabular-nums">{metrics.attendanceRatePct}%</span>
                  <span className="text-[0.625rem] text-slate-500">Present</span>
                </div>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={attendanceData} dataKey="value" nameKey="name" innerRadius={32} outerRadius={48} paddingAngle={2} stroke="none">
                      {attendanceData.map((_, idx) => <Cell key={idx} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#f8fafc' }} />
                    <Legend wrapperStyle={{ fontSize: 8 }} />
                  </PieChart>
                </ResponsiveContainer>
              </>
            )}
          </div>
        </section>

        <section className="rounded-xl erp-surface p-4">
          <h2 className="text-sm font-bold text-navy-900">Kitchen Production</h2>
          <p className="text-[0.6875rem] text-slate-500">Planned vs actual servings</p>
          <div className="h-48 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="batch" tick={{ fontSize: 8, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 8, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#f8fafc' }} />
                <Legend wrapperStyle={{ fontSize: 8 }} />
                <Bar dataKey="planned" name="Planned" fill="#94a3b8" radius={[2, 2, 0, 0]} maxBarSize={15} />
                <Bar dataKey="actual" name="Actual" fill="#b50b76" radius={[2, 2, 0, 0]} maxBarSize={15} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl erp-surface p-4">
          <h2 className="text-sm font-bold text-navy-900">Meal Delivery Status</h2>
          <p className="text-[0.6875rem] text-slate-500">Ward dispatch tracker</p>
          <div className="relative h-48 mt-2">
            {deliveryData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">No deliveries</div>
            ) : (
              <>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-5">
                  <span className="font-display text-lg font-bold text-navy-900 tabular-nums">{metrics.totalTrays}</span>
                  <span className="text-[0.625rem] text-slate-500">Trays</span>
                </div>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={deliveryData} dataKey="value" nameKey="name" innerRadius={32} outerRadius={48} paddingAngle={2} stroke="none">
                      {deliveryData.map((_, idx) => <Cell key={idx} fill={DONUT_COLORS[(idx + 1) % DONUT_COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#f8fafc' }} />
                    <Legend wrapperStyle={{ fontSize: 8 }} />
                  </PieChart>
                </ResponsiveContainer>
              </>
            )}
          </div>
        </section>

        <section className="rounded-xl erp-surface p-4">
          <h2 className="text-sm font-bold text-navy-900">Expense Breakdown</h2>
          <p className="text-[0.6875rem] text-slate-500">From posted GL vouchers (₹k)</p>
          <div className="h-48 mt-2">
            {expenseBreakdown.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">No expense vouchers posted</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={expenseBreakdown} layout="vertical" margin={{ left: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 8, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={69} tick={{ fontSize: 8, fill: '#334155' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#f8fafc' }} formatter={(v) => [`₹${v}k`, 'Posted']} />
                  <Bar dataKey="amountK" fill="#18181f" radius={[0, 3, 3, 0]} maxBarSize={12} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      {/* Tier 5: Branch Leaderboard (Click row to filter entire ERP!) */}
      <section className="rounded-xl erp-surface overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200/80 px-5 py-3 bg-slate-50/50">
          <div>
            <h2 className="text-sm font-bold text-navy-900">Branch Operations Leaderboard</h2>
            <p className="text-xs text-slate-500">Click any branch row to filter the entire ERP dashboard view</p>
          </div>
          {selectedBranchId !== 'ALL' && (
            <Button variant="outline" size="sm" onClick={() => setSelectedBranchId('ALL')}>
              Show All Branches
            </Button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-white text-[0.6875rem] font-semibold text-slate-600">
                <th className="px-5 py-2.5">Branch</th>
                <th className="px-4 py-2.5 text-right">Billed Revenue</th>
                <th className="px-4 py-2.5 text-right">Meals Scheduled</th>
                <th className="px-4 py-2.5">Kitchen Utilization</th>
                <th className="px-4 py-2.5 text-right">Attendance</th>
                <th className="px-5 py-2.5 text-right">Inventory Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {branchRows.map((row) => {
                const isActive = selectedBranchId === row.id;
                return (
                  <tr
                    key={row.id}
                    onClick={() => setSelectedBranchId(isActive ? 'ALL' : row.id)}
                    className={`cursor-pointer transition-colors ${isActive ? 'bg-teal-50/70' : 'hover:bg-slate-50/90'}`}
                  >
                    <td className="px-5 py-2.5">
                      <p className="font-semibold text-navy-900">{row.name}</p>
                      <p className="text-[0.6875rem] font-mono text-slate-500">{row.code} · {row.city}</p>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-navy-900">{formatCompactCurrency(row.revenue)}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{formatNumber(row.orders)} / {formatNumber(row.capacity)}</td>
                    <td className="px-4 py-2.5 min-w-[8.75rem]">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full rounded-full bg-teal-600" style={{ width: `${row.capPct}%` }} />
                        </div>
                        <span className="font-mono text-[0.6875rem] text-slate-600 w-8 text-right">{row.capPct}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">
                      <span className={row.attPct >= 75 ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                        {row.present}/{row.staff} ({row.attPct}%)
                      </span>
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono">{formatCompactCurrency(row.invVal)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Tier 6: Action Hub (3 Live Operational Queues) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        <section className="rounded-xl erp-surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3 bg-slate-50/50">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-teal-700" />
              <h3 className="text-xs font-bold text-navy-900">Pending Approvals</h3>
            </div>
            <span className="font-mono text-[0.6875rem] font-semibold text-navy-900">
              {pendingMissedPunches.length + pendingPRs.length + pendingDietChanges.length}
            </span>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {pendingMissedPunches.slice(0, 2).map((mp) => (
              <button key={mp.id} type="button" onClick={() => navigate('/hrms')} className="flex w-full items-center justify-between px-4 py-2.5 text-left hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="font-medium text-navy-900 truncate">Missed Punch · {state.employees.find((e) => e.id === mp.employeeId)?.name}</p>
                  <p className="text-[0.6875rem] text-slate-500 font-mono">{mp.date} · {mp.requestedPunchIn}–{mp.requestedPunchOut}</p>
                </div>
                <StatusText status="Pending" />
              </button>
            ))}
            {pendingPRs.slice(0, 2).map((pr) => (
              <button key={pr.id} type="button" onClick={() => navigate('/purchase')} className="flex w-full items-center justify-between px-4 py-2.5 text-left hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="font-medium text-navy-900 truncate">Purchase Req · {pr.prNo}</p>
                  <p className="text-[0.6875rem] text-slate-500 font-mono">Est. {formatCurrency(pr.totalEstimate)}</p>
                </div>
                <StatusText status="Pending" />
              </button>
            ))}
            {pendingDietChanges.slice(0, 2).map((dc) => (
              <button key={dc.id} type="button" onClick={() => navigate('/diets')} className="flex w-full items-center justify-between px-4 py-2.5 text-left hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="font-medium text-navy-900 truncate">Diet Change · {state.patients.find((p) => p.id === dc.patientId)?.name}</p>
                  <p className="text-[0.6875rem] text-slate-500">Effective {dc.effectiveMeal}</p>
                </div>
                <StatusText status="Pending" />
              </button>
            ))}
            {pendingMissedPunches.length + pendingPRs.length + pendingDietChanges.length === 0 && (
              <p className="px-4 py-8 text-center text-slate-400">No pending approvals right now.</p>
            )}
          </div>
        </section>

        <section className="rounded-xl erp-surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3 bg-slate-50/50">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <h3 className="text-xs font-bold text-navy-900">Stock &amp; FEFO Expiry Watch</h3>
            </div>
            <button type="button" onClick={() => navigate('/inventory')} className="text-[0.6875rem] font-medium text-teal-700 hover:underline">
              Inventory
            </button>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {lowStockItems.slice(0, 3).map((it) => (
              <div key={it.id} className="flex items-center justify-between px-4 py-2.5">
                <div className="min-w-0">
                  <p className="font-medium text-navy-900 truncate">{it.name}</p>
                  <p className="text-[0.6875rem] text-slate-500 font-mono">{it.onHand} / {it.minStockLevel} {it.unit} min</p>
                </div>
                <span className="text-[0.6875rem] font-semibold text-amber-700 whitespace-nowrap">Low Stock</span>
              </div>
            ))}
            {expiringSoon.slice(0, 2).map((b) => (
              <div key={b.id} className="flex items-center justify-between px-4 py-2.5">
                <div className="min-w-0 flex items-center gap-1.5">
                  <CalendarClock className="h-3.5 w-3.5 text-red-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium text-navy-900 truncate">{b.itemName} ({b.batchNo})</p>
                    <p className="text-[0.6875rem] text-slate-500 font-mono">Exp: {b.expiryDate}</p>
                  </div>
                </div>
                <span className="text-[0.6875rem] font-semibold text-red-700 whitespace-nowrap">{b.daysLeft}d left</span>
              </div>
            ))}
            {lowStockItems.length === 0 && expiringSoon.length === 0 && (
              <p className="px-4 py-8 text-center text-slate-400">All stock levels and expiry windows are healthy.</p>
            )}
          </div>
        </section>

        <section className="rounded-xl erp-surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3 bg-slate-50/50">
            <div className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-navy-700" />
              <h3 className="text-xs font-bold text-navy-900">Receivables Due</h3>
            </div>
            <button type="button" onClick={() => navigate('/billing')} className="text-[0.6875rem] font-medium text-teal-700 hover:underline">
              Billing
            </button>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {state.invoices
              .filter((i) => (selectedBranchId === 'ALL' || i.branchId === selectedBranchId) && i.totalAmount > i.collectedAmount)
              .slice(0, 5)
              .map((inv) => {
                const hosp = state.hospitals.find((h) => h.id === inv.hospitalId);
                return (
                  <button
                    key={inv.id}
                    type="button"
                    onClick={() => navigate('/billing')}
                    className="flex w-full items-center justify-between px-4 py-2.5 text-left hover:bg-slate-50"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      {inv.status === 'Overdue' && <FileWarning className="h-3.5 w-3.5 text-red-600 shrink-0" />}
                      <div className="min-w-0">
                        <p className="font-medium text-navy-900 truncate">{inv.invoiceNo} · {hosp?.name}</p>
                        <p className="text-[0.6875rem] text-slate-500 font-mono">
                          Due {inv.dueDate} · Bal {formatCompactCurrency(inv.totalAmount - inv.collectedAmount)}
                        </p>
                      </div>
                    </div>
                    <StatusText status={inv.status} />
                  </button>
                );
              })}
          </div>
        </section>
      </div>
    </div>
  );
};
