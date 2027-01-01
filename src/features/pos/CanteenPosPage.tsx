import React, { useMemo, useState } from 'react';
import {
  Banknote,
  Coffee,
  CreditCard,
  Croissant,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  Sandwich,
  Search,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Trash2,
  UtensilsCrossed,
  X,
  LayoutGrid,
  Receipt,
  Clock,
  Eye,
  LockKeyhole,
  Package,
  TrendingUp,
  User,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { PosOrder, PosProduct } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { Tabs } from '../../components/ui/Tabs';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { StatusText } from '../../components/ui/StatusText';
import { formatCurrency, formatDateTime, todayISO } from '../../utils/format';

interface CartItem {
  product: PosProduct;
  qty: number;
}

const CATEGORY_META: Record<
  string,
  { icon: React.ComponentType<{ className?: string }>; bg: string; fg: string }
> = {
  'Hot Meals': { icon: UtensilsCrossed, bg: 'bg-amber-50 border-amber-200/70', fg: 'text-amber-700' },
  Snacks: { icon: Sandwich, bg: 'bg-teal-50 border-teal-200/70', fg: 'text-teal-700' },
  Beverages: { icon: Coffee, bg: 'bg-sky-50 border-sky-200/70', fg: 'text-sky-700' },
  Bakery: { icon: Croissant, bg: 'bg-orange-50 border-orange-200/70', fg: 'text-orange-700' },
  Combos: { icon: Sparkles, bg: 'bg-navy-50 border-navy-200/70', fg: 'text-navy-700' },
};

const VegMark: React.FC<{ veg: boolean }> = ({ veg }) => (
  <span
    title={veg ? 'Vegetarian' : 'Non-Vegetarian'}
    className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border ${
      veg ? 'border-emerald-600' : 'border-red-600'
    }`}
  >
    <span className={`h-1.5 w-1.5 rounded-full ${veg ? 'bg-emerald-600' : 'bg-red-600'}`} />
  </span>
);

export const CanteenPosPage: React.FC = () => {
  const { state, user, selectedBranchId, createPosOrder, refundPosOrder, closePosShift } = useApp();
  const [tab, setTab] = useState('terminal');
  const [category, setCategory] = useState<string>('ALL');
  const [menuSearch, setMenuSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderType, setOrderType] = useState<'Dine-In' | 'Takeaway'>('Dine-In');
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'UPI' | 'Card'>('UPI');
  const [discount, setDiscount] = useState(0);
  const [cashTendered, setCashTendered] = useState<string>('');
  const [receipt, setReceipt] = useState<PosOrder | null>(null);
  const [refundTarget, setRefundTarget] = useState<PosOrder | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Paid' | 'Refunded'>('ALL');
  const [modeFilter, setModeFilter] = useState<'ALL' | 'Cash' | 'UPI' | 'Card'>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'Dine-In' | 'Takeaway'>('ALL');

  const activeBranchId = selectedBranchId === 'ALL' ? state.branches[0]?.id || 'br-mum' : selectedBranchId;
  const today = todayISO();

  const orders = useMemo(
    () =>
      [...state.posOrders]
        .filter((o) => selectedBranchId === 'ALL' || o.branchId === selectedBranchId)
        .sort((a, b) => b.dateTime.localeCompare(a.dateTime)),
    [state.posOrders, selectedBranchId]
  );

  // Live metrics: prefer today's paid orders if any, otherwise clearly show all-time totals
  const shiftStats = useMemo(() => {
    const todayPaid = orders.filter((o) => o.status === 'Paid' && o.dateTime.startsWith(today));
    const useToday = todayPaid.length > 0;
    const pool = useToday ? todayPaid : orders.filter((o) => o.status === 'Paid');
    const cash = pool.filter((o) => o.paymentMode === 'Cash').reduce((s, o) => s + o.total, 0);
    const upi = pool.filter((o) => o.paymentMode === 'UPI').reduce((s, o) => s + o.total, 0);
    const card = pool.filter((o) => o.paymentMode === 'Card').reduce((s, o) => s + o.total, 0);
    return {
      isToday: useToday,
      count: pool.length,
      sales: cash + upi + card,
      cash,
      upi,
      card,
    };
  }, [orders, today]);

  const historyStats = useMemo(() => {
    const paid = orders.filter((o) => o.status === 'Paid');
    const refunded = orders.filter((o) => o.status === 'Refunded');
    const cash = paid.filter((o) => o.paymentMode === 'Cash').reduce((s, o) => s + o.total, 0);
    const upi = paid.filter((o) => o.paymentMode === 'UPI').reduce((s, o) => s + o.total, 0);
    const card = paid.filter((o) => o.paymentMode === 'Card').reduce((s, o) => s + o.total, 0);
    const totalSales = cash + upi + card;
    const refundedTotal = refunded.reduce((s, o) => s + o.total, 0);
    const avgOrder = paid.length > 0 ? Math.round(totalSales / paid.length) : 0;
    return {
      totalCount: orders.length,
      paidCount: paid.length,
      refundedCount: refunded.length,
      totalSales,
      refundedTotal,
      avgOrder,
      cash,
      upi,
      card,
    };
  }, [orders]);

  const filteredOrders = useMemo(
    () =>
      orders.filter((o) => {
        if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
        if (modeFilter !== 'ALL' && o.paymentMode !== modeFilter) return false;
        if (typeFilter !== 'ALL' && o.orderType !== typeFilter) return false;
        return true;
      }),
    [orders, statusFilter, modeFilter, typeFilter]
  );

  const categories = ['ALL', 'Hot Meals', 'Snacks', 'Beverages', 'Bakery', 'Combos'];
  const visibleProducts = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return state.posProducts.filter((p) => {
      const catMatch = category === 'ALL' || p.category === category;
      const qMatch = !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [state.posProducts, category, menuSearch]);

  const cartQtyMap = useMemo(() => {
    const m: Record<string, number> = {};
    cart.forEach((c) => {
      m[c.product.id] = c.qty;
    });
    return m;
  }, [cart]);

  const addToCart = (product: PosProduct) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) return prev.map((i) => (i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { product, qty: 1 }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.product.id === productId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const itemCount = cart.reduce((s, i) => s + i.qty, 0);
  const subtotal = cart.reduce((s, i) => s + i.product.price * i.qty, 0);
  const safeDiscount = Math.min(subtotal, Math.max(0, discount));
  const tax = Math.round((subtotal - safeDiscount) * 0.05);
  const total = subtotal - safeDiscount + tax;

  const tenderedNum = Number(cashTendered) || 0;
  const changeDue = paymentMode === 'Cash' && tenderedNum > 0 ? tenderedNum - total : 0;

  const applyPctDiscount = (pct: number) => {
    setDiscount(Math.round((subtotal * pct) / 100));
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;
    const order = createPosOrder({
      branchId: activeBranchId,
      orderType,
      items: cart.map((c) => ({ productId: c.product.id, name: c.product.name, qty: c.qty, price: c.product.price })),
      subtotal,
      discount: safeDiscount,
      tax,
      total,
      paymentMode,
      operatorName: user?.name || 'POS Operator',
    });
    setCart([]);
    setDiscount(0);
    setCashTendered('');
    setReceipt(order);
  };

  return (
    <div className="space-y-3.5">
      <PageHeader
        icon={<ShoppingBag className="h-4 w-4 text-teal-700" />}
        title="Canteen POS"
        subtitle="Walk-in counter billing, KOT generation, Cash/UPI/Card settlements, refunds, and shift closing"
        actions={
          <Button variant="outline" size="sm" onClick={() => closePosShift(activeBranchId)}>
            <LockKeyhole className="h-3.5 w-3.5" />
            Close Current Shift
          </Button>
        }
      />

      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5">
        <Tabs
          className="w-auto"
          activeTab={tab}
          onChange={setTab}
          tabs={[
            { id: 'terminal', label: 'POS Terminal', icon: <LayoutGrid className="h-3.5 w-3.5" /> },
            { id: 'orders', label: 'Receipts & KOT History', count: orders.length, icon: <Receipt className="h-3.5 w-3.5" /> },
            { id: 'shifts', label: 'Shift Closings', count: state.posShiftCloses.length, icon: <Clock className="h-3.5 w-3.5" /> },
          ]}
        />

        {/* Compact Live Sales Summary Strip */}
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 rounded-xl erp-surface px-3.5 py-2 text-xs">
          <div className="flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5 text-teal-600 shrink-0" />
            <span className="text-[0.6875rem] text-slate-500">
              {shiftStats.isToday ? 'Today Sales' : 'Net Sales'}
            </span>
            <span className="font-mono font-bold text-navy-900 tabular-nums">
              {formatCurrency(shiftStats.sales)}
            </span>
          </div>
          <span className="hidden sm:block h-3.5 w-px bg-slate-200" />
          <div className="flex items-baseline gap-1.5">
            <span className="text-[0.6875rem] text-slate-500">Paid</span>
            <span className="font-mono font-bold text-navy-900 tabular-nums">{shiftStats.count}</span>
          </div>
          <span className="hidden sm:block h-3.5 w-px bg-slate-200" />
          <div className="flex items-center gap-3 font-mono text-[0.6875rem] tabular-nums">
            <span className="inline-flex items-center gap-1 text-slate-600">
              <Banknote className="h-3 w-3 text-emerald-600" />
              <strong className="text-navy-900">{formatCurrency(shiftStats.cash)}</strong>
            </span>
            <span className="inline-flex items-center gap-1 text-slate-600">
              <Smartphone className="h-3 w-3 text-teal-600" />
              <strong className="text-teal-700">{formatCurrency(shiftStats.upi)}</strong>
            </span>
            <span className="inline-flex items-center gap-1 text-slate-600">
              <CreditCard className="h-3 w-3 text-sky-600" />
              <strong className="text-navy-900">{formatCurrency(shiftStats.card)}</strong>
            </span>
          </div>
        </div>
      </div>

      {tab === 'terminal' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* LEFT: Product Catalog */}
          <div className="lg:col-span-8 space-y-3">
            {/* Category filter + fast search bar */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                {categories.map((cat) => {
                  const count =
                    cat === 'ALL'
                      ? state.posProducts.length
                      : state.posProducts.filter((p) => p.category === cat).length;
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-all border ${
                        active
                          ? 'border-navy-900 bg-navy-900 text-white shadow-xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-navy-900'
                      }`}
                    >
                      <span>{cat === 'ALL' ? 'All Items' : cat}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[0.625rem] leading-none tabular-nums ${
                          active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-52 shrink-0">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  placeholder="Search dish or SKU..."
                  className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-7 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
                />
                {menuSearch && (
                  <button
                    type="button"
                    onClick={() => setMenuSearch('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Product Grid */}
            {visibleProducts.length === 0 ? (
              <div className="rounded-xl erp-surface px-4 py-12 text-center text-xs text-slate-400">
                No menu items match &ldquo;{menuSearch}&rdquo;.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {visibleProducts.map((p) => {
                  const meta = CATEGORY_META[p.category] || CATEGORY_META['Hot Meals'];
                  const CatIcon = meta.icon;
                  const qty = cartQtyMap[p.id] || 0;
                  const inCart = qty > 0;
                  return (
                    <div
                      key={p.id}
                      className={`group rounded-xl p-3.5 transition-all duration-150 flex flex-col justify-between gap-3 bg-white border ${
                        inCart
                          ? 'border-teal-500 ring-1 ring-teal-500/30 bg-teal-50/20 shadow-[0_4px_14px_-6px_rgba(13,148,136,0.28)]'
                          : 'border-slate-200 shadow-[0_1px_2px_rgba(15,34,61,0.03)] hover:border-teal-300 hover:shadow-[0_4px_14px_-6px_rgba(15,34,61,0.12)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${meta.bg} ${meta.fg}`}>
                          <CatIcon className="h-4 w-4" />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[0.625rem] font-medium text-slate-400">{p.sku}</span>
                          <VegMark veg={p.veg} />
                        </div>
                      </div>

                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => addToCart(p)}
                        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && addToCart(p)}
                        className="cursor-pointer focus:outline-none"
                      >
                        <p className="text-sm font-semibold text-navy-900 leading-snug group-hover:text-teal-800 transition-colors">
                          {p.name}
                        </p>
                        <p className="text-[0.6875rem] text-slate-500 mt-0.5">{p.category}</p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <span className="font-mono text-base font-bold text-navy-900 tabular-nums">
                          {formatCurrency(p.price)}
                        </span>

                        {inCart ? (
                          <div className="inline-flex items-center rounded-lg border border-teal-600 bg-white overflow-hidden shadow-2xs">
                            <button
                              type="button"
                              onClick={() => updateQty(p.id, -1)}
                              aria-label={`Remove one ${p.name}`}
                              className="px-2 py-1 text-teal-700 hover:bg-teal-50 transition-colors"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[1.625rem] text-center font-mono text-xs font-bold text-navy-900 tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(p.id, 1)}
                              aria-label={`Add one more ${p.name}`}
                              className="px-2 py-1 text-teal-700 hover:bg-teal-50 transition-colors"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addToCart(p)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-navy-900 hover:border-teal-600 hover:bg-teal-600 hover:text-white transition-all"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT: Sticky Current Order / Checkout Panel */}
          <div className="lg:col-span-4 lg:sticky lg:top-20 rounded-xl erp-surface overflow-hidden">
            {/* Order Header */}
            <div className="flex items-center justify-between gap-2 bg-navy-900 px-4 py-3 text-white">
              <div className="flex items-center gap-2 min-w-0">
                <ShoppingBag className="h-4 w-4 text-teal-400 shrink-0" />
                <span className="text-sm font-semibold truncate">Current Order</span>
                {itemCount > 0 && (
                  <span className="rounded-md bg-teal-600 px-1.5 py-0.5 font-mono text-[0.625rem] font-bold tabular-nums">
                    {itemCount}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCart([]);
                      setDiscount(0);
                      setCashTendered('');
                    }}
                    className="rounded px-1.5 py-1 text-[0.625rem] font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
                  >
                    Clear
                  </button>
                )}
                <div className="flex items-center gap-0.5 rounded-md bg-white/10 p-0.5 text-[0.6875rem]">
                  {(['Dine-In', 'Takeaway'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setOrderType(t)}
                      className={`rounded px-2 py-0.5 font-medium transition-colors ${
                        orderType === t ? 'bg-teal-600 text-white' : 'text-slate-200 hover:text-white'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Cart Items List */}
            <div className="max-h-[16.875rem] overflow-y-auto divide-y divide-slate-100 px-4">
              {cart.length === 0 ? (
                <div className="py-12 text-center">
                  <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                    <ShoppingBag className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-medium text-slate-600">Order cart is empty</p>
                  <p className="mt-0.5 text-[0.6875rem] text-slate-400">Tap any dish card on the left to add items</p>
                </div>
              ) : (
                cart.map(({ product, qty }) => (
                  <div key={product.id} className="flex items-center gap-2.5 py-3 text-xs">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <VegMark veg={product.veg} />
                        <p className="font-semibold text-navy-900 truncate">{product.name}</p>
                      </div>
                      <p className="font-mono text-[0.6875rem] text-slate-500 mt-0.5">
                        {formatCurrency(product.price)} × {qty} ={' '}
                        <span className="font-semibold text-navy-900">{formatCurrency(product.price * qty)}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <div className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => updateQty(product.id, -1)}
                          className="px-1.5 py-1 text-slate-600 hover:bg-slate-200/70"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[1.375rem] text-center font-mono text-[0.6875rem] font-bold text-navy-900 tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(product.id, 1)}
                          className="px-1.5 py-1 text-slate-600 hover:bg-slate-200/70"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateQty(product.id, -qty)}
                        aria-label={`Remove ${product.name}`}
                        className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Totals & Payment Footer */}
            <div className="border-t border-slate-200 bg-slate-50/80 p-4 space-y-3 text-xs">
              {/* Quick Discount */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600 font-medium">Discount</span>
                  <div className="flex items-center gap-1">
                    {[0, 5, 10, 15].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => applyPctDiscount(pct)}
                        disabled={subtotal === 0}
                        className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[0.625rem] font-semibold text-slate-600 hover:border-teal-600 hover:text-teal-700 disabled:opacity-40"
                      >
                        {pct}%
                      </button>
                    ))}
                    <input
                      type="number"
                      min={0}
                      value={discount || ''}
                      placeholder="₹0"
                      onChange={(e) => setDiscount(Number(e.target.value) || 0)}
                      className="w-16 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-right font-mono text-[0.6875rem] focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Bill Summary */}
              <div className="space-y-1.5 border-t border-slate-200/80 pt-2.5">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">{formatCurrency(subtotal)}</span>
                </div>
                {safeDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Discount</span>
                    <span className="font-mono tabular-nums">−{formatCurrency(safeDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>GST (5%)</span>
                  <span className="font-mono tabular-nums">{formatCurrency(tax)}</span>
                </div>
                <div className="flex justify-between items-baseline border-t border-dashed border-slate-300 pt-2">
                  <span className="text-sm font-bold text-navy-900">Payable Total</span>
                  <span className="font-mono text-lg font-bold text-navy-900 tabular-nums">
                    {formatCurrency(total)}
                  </span>
                </div>
              </div>

              {/* Payment Mode with Icons */}
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { id: 'Cash', label: 'Cash', icon: Banknote },
                  { id: 'UPI', label: 'UPI', icon: Smartphone },
                  { id: 'Card', label: 'Card', icon: CreditCard },
                ] as const).map((m) => {
                  const Icon = m.icon;
                  const active = paymentMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMode(m.id)}
                      className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold transition-all ${
                        active
                          ? 'border-teal-600 bg-teal-600 text-white shadow-xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {m.label}
                    </button>
                  );
                })}
              </div>

              {/* Cash Tendered & Change Return Calculator */}
              {paymentMode === 'Cash' && total > 0 && (
                <div className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[0.6875rem] font-medium text-slate-600">Cash Received</span>
                    <input
                      type="number"
                      min={0}
                      placeholder={String(total)}
                      value={cashTendered}
                      onChange={(e) => setCashTendered(e.target.value)}
                      className="w-24 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-right font-mono text-xs font-semibold text-navy-900 focus:bg-white focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-1 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setCashTendered(String(total))}
                      className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.625rem] font-semibold text-slate-700 hover:bg-teal-50 hover:text-teal-700"
                    >
                      Exact
                    </button>
                    {[100, 200, 500, 1000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setCashTendered(String(amt))}
                        className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.625rem] font-semibold text-slate-700 hover:bg-teal-50 hover:text-teal-700"
                      >
                        ₹{amt}
                      </button>
                    ))}
                  </div>
                  {tenderedNum > 0 && (
                    <div className="flex justify-between pt-1 border-t border-slate-100 text-[0.6875rem] font-semibold">
                      <span className={changeDue >= 0 ? 'text-emerald-700' : 'text-red-600'}>
                        {changeDue >= 0 ? 'Change to Return' : 'Short Amount'}
                      </span>
                      <span className={`font-mono tabular-nums ${changeDue >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                        {formatCurrency(Math.abs(changeDue))}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <Button
                variant="primary"
                className="w-full py-2.5 text-sm font-semibold shadow-sm"
                disabled={cart.length === 0}
                onClick={handleCheckout}
              >
                {cart.length > 0
                  ? `Complete & Generate KOT · ${formatCurrency(total)}`
                  : 'Complete & Generate KOT'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="space-y-3.5">
          {/* 4-Column Summary KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl erp-surface p-3.5 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[0.6875rem] font-medium text-slate-500">Net Paid Sales</p>
                <p className="font-mono text-lg font-bold text-navy-900 tabular-nums mt-0.5">
                  {formatCurrency(historyStats.totalSales)}
                </p>
                <p className="text-[0.6875rem] text-emerald-700 font-medium mt-0.5">
                  {historyStats.paidCount} settled receipt{historyStats.paidCount === 1 ? '' : 's'}
                </p>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">
                <TrendingUp className="h-4 w-4" />
              </span>
            </div>

            <div className="rounded-xl erp-surface p-3.5 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[0.6875rem] font-medium text-slate-500">Avg. Order Value</p>
                <p className="font-mono text-lg font-bold text-navy-900 tabular-nums mt-0.5">
                  {formatCurrency(historyStats.avgOrder)}
                </p>
                <p className="text-[0.6875rem] text-slate-500 mt-0.5">
                  Across {historyStats.totalCount} total bills
                </p>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-700 border border-navy-100">
                <Receipt className="h-4 w-4" />
              </span>
            </div>

            <div className="rounded-xl erp-surface p-3.5 flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-[0.6875rem] font-medium text-slate-500">Collection Split</p>
                <div className="mt-1.5 flex items-center gap-2 font-mono text-[0.6875rem] font-semibold tabular-nums flex-wrap">
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <Banknote className="h-3 w-3" /> {formatCurrency(historyStats.cash)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-teal-700">
                    <Smartphone className="h-3 w-3" /> {formatCurrency(historyStats.upi)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-sky-700">
                    <CreditCard className="h-3 w-3" /> {formatCurrency(historyStats.card)}
                  </span>
                </div>
                {historyStats.totalSales > 0 && (
                  <div className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="bg-emerald-500 h-full"
                      style={{ width: `${(historyStats.cash / historyStats.totalSales) * 100}%` }}
                    />
                    <div
                      className="bg-teal-600 h-full"
                      style={{ width: `${(historyStats.upi / historyStats.totalSales) * 100}%` }}
                    />
                    <div
                      className="bg-sky-500 h-full"
                      style={{ width: `${(historyStats.card / historyStats.totalSales) * 100}%` }}
                    />
                  </div>
                )}
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 border border-teal-100">
                <Wallet className="h-4 w-4" />
              </span>
            </div>

            <div className="rounded-xl erp-surface p-3.5 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[0.6875rem] font-medium text-slate-500">Refunds Issued</p>
                <p className="font-mono text-lg font-bold text-red-600 tabular-nums mt-0.5">
                  {formatCurrency(historyStats.refundedTotal)}
                </p>
                <p className="text-[0.6875rem] text-slate-500 mt-0.5">
                  {historyStats.refundedCount} refunded order{historyStats.refundedCount === 1 ? '' : 's'}
                </p>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 border border-red-100">
                <RotateCcw className="h-4 w-4" />
              </span>
            </div>
          </div>

          {/* Filter Chips Row */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl erp-surface px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[0.6875rem] font-semibold uppercase tracking-wide text-slate-400">Status</span>
              <div className="inline-flex items-center rounded-lg bg-slate-100/90 p-0.5 border border-slate-200/70">
                {([
                  { id: 'ALL', label: 'All', count: historyStats.totalCount },
                  { id: 'Paid', label: 'Paid', count: historyStats.paidCount },
                  { id: 'Refunded', label: 'Refunded', count: historyStats.refundedCount },
                ] as const).map((st) => {
                  const active = statusFilter === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setStatusFilter(st.id)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[0.6875rem] font-semibold transition-all ${
                        active
                          ? 'bg-white text-navy-900 shadow-2xs ring-1 ring-slate-200/80'
                          : 'text-slate-600 hover:text-navy-900'
                      }`}
                    >
                      <span>{st.label}</span>
                      <span
                        className={`rounded px-1 py-0.2 font-mono text-[0.625rem] leading-tight ${
                          active ? 'bg-teal-600 text-white' : 'bg-slate-200/70 text-slate-600'
                        }`}
                      >
                        {st.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <span className="hidden sm:block h-4 w-px bg-slate-200 mx-0.5" />

              <div className="flex flex-wrap items-center gap-1">
                {([
                  { id: 'ALL', label: 'All Modes', icon: null },
                  { id: 'Cash', label: 'Cash', icon: Banknote },
                  { id: 'UPI', label: 'UPI', icon: Smartphone },
                  { id: 'Card', label: 'Card', icon: CreditCard },
                ] as const).map((m) => {
                  const Icon = m.icon;
                  const active = modeFilter === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setModeFilter(m.id)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[0.6875rem] font-medium transition-all ${
                        active
                          ? 'border-teal-500 bg-teal-50 text-teal-800'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-navy-900'
                      }`}
                    >
                      {Icon && <Icon className="h-3 w-3" />}
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {(['ALL', 'Dine-In', 'Takeaway'] as const).map((t) => {
                const active = typeFilter === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTypeFilter(t)}
                    className={`rounded-lg border px-2.5 py-1 text-[0.6875rem] font-medium transition-all ${
                      active
                        ? 'border-navy-900 bg-navy-900 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-navy-900'
                    }`}
                  >
                    {t === 'ALL' ? 'All Types' : t}
                  </button>
                );
              })}
              {(statusFilter !== 'ALL' || modeFilter !== 'ALL' || typeFilter !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('ALL');
                    setModeFilter('ALL');
                    setTypeFilter('ALL');
                  }}
                  className="ml-1 text-[0.6875rem] font-semibold text-teal-700 hover:text-teal-800"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <DataTable
            data={filteredOrders}
            searchPlaceholder="Search receipt, KOT, item name, or cashier..."
            exportFilename="canteen_pos_orders"
            exportTitle="Canteen POS Sales Register"
            emptyTitle="No matching receipts"
            emptyDescription="Try clearing the status, payment mode, or order type filters above."
            columns={[
              {
                key: 'receiptNo',
                header: 'Receipt / KOT',
                sortable: true,
                render: (r) => (
                  <button
                    type="button"
                    onClick={() => setReceipt(r)}
                    className="text-left group"
                    title="Open receipt preview"
                  >
                    <p className="font-mono text-xs font-bold text-navy-900 group-hover:text-teal-700 transition-colors">
                      {r.receiptNo}
                    </p>
                    <span className="mt-0.5 inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.625rem] font-medium text-slate-500 border border-slate-200/70">
                      {r.kotNo}
                    </span>
                  </button>
                ),
              },
              {
                key: 'items',
                header: 'Items Ordered',
                render: (r) => {
                  const totalQty = r.items.reduce((s, it) => s + it.qty, 0);
                  const preview = r.items
                    .slice(0, 2)
                    .map((it) => `${it.qty}× ${it.name}`)
                    .join(', ');
                  const extra = r.items.length > 2 ? ` +${r.items.length - 2} more` : '';
                  return (
                    <div className="max-w-[15rem]">
                      <p className="text-xs font-medium text-navy-900 truncate" title={r.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}>
                        {preview}
                        {extra && <span className="text-teal-700 font-semibold">{extra}</span>}
                      </p>
                      <p className="text-[0.6875rem] text-slate-400 mt-0.5 font-mono">
                        {totalQty} item{totalQty === 1 ? '' : 's'}
                      </p>
                    </div>
                  );
                },
                exportValue: (r) => r.items.map((it) => `${it.qty}x ${it.name}`).join('; '),
              },
              {
                key: 'dateTime',
                header: 'Time & Cashier',
                sortable: true,
                render: (r) => (
                  <div>
                    <p className="font-mono text-xs text-navy-800 whitespace-nowrap">{formatDateTime(r.dateTime)}</p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[0.6875rem] text-slate-500">
                      <User className="h-3 w-3 text-slate-400" />
                      {r.operatorName}
                    </p>
                  </div>
                ),
              },
              {
                key: 'orderType',
                header: 'Type',
                render: (r) => {
                  const isDine = r.orderType === 'Dine-In';
                  return (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[0.6875rem] font-semibold whitespace-nowrap ${
                        isDine
                          ? 'bg-amber-50/80 border-amber-200/80 text-amber-800'
                          : 'bg-sky-50/80 border-sky-200/80 text-sky-800'
                      }`}
                    >
                      {isDine ? <UtensilsCrossed className="h-3 w-3" /> : <Package className="h-3 w-3" />}
                      {r.orderType}
                    </span>
                  );
                },
              },
              {
                key: 'paymentMode',
                header: 'Payment',
                render: (r) => {
                  const style =
                    r.paymentMode === 'Cash'
                      ? { cls: 'bg-emerald-50 border-emerald-200/80 text-emerald-700', Icon: Banknote }
                      : r.paymentMode === 'UPI'
                      ? { cls: 'bg-teal-50 border-teal-200/80 text-teal-700', Icon: Smartphone }
                      : { cls: 'bg-indigo-50 border-indigo-200/80 text-indigo-700', Icon: CreditCard };
                  const PayIcon = style.Icon;
                  return (
                    <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[0.6875rem] font-semibold ${style.cls}`}>
                      <PayIcon className="h-3 w-3" />
                      {r.paymentMode}
                    </span>
                  );
                },
              },
              {
                key: 'total',
                header: 'Amount',
                align: 'right',
                sortable: true,
                render: (r) => (
                  <div className="text-right">
                    <p
                      className={`font-mono text-xs sm:text-[0.8125rem] font-bold tabular-nums ${
                        r.status === 'Refunded' ? 'line-through text-slate-400' : 'text-navy-900'
                      }`}
                    >
                      {formatCurrency(r.total)}
                    </p>
                    {r.discount > 0 && (
                      <p className="font-mono text-[0.625rem] text-emerald-700">Disc. −{formatCurrency(r.discount)}</p>
                    )}
                  </div>
                ),
                exportValue: (r) => r.total,
              },
              {
                key: 'status',
                header: 'Status',
                render: (r) => (
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        r.status === 'Paid' ? 'bg-emerald-500' : 'bg-red-500'
                      }`}
                    />
                    <StatusText status={r.status} />
                  </span>
                ),
              },
              {
                key: 'actions',
                header: 'Actions',
                align: 'right',
                render: (r) => (
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setReceipt(r)}
                      title="View receipt & KOT"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-teal-50 hover:text-teal-700 transition-colors"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setReceipt(r)}
                      title="Print receipt"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-900 transition-colors"
                    >
                      <Printer className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={r.status !== 'Paid'}
                      onClick={() => setRefundTarget(r)}
                      title={r.status === 'Paid' ? 'Refund order' : 'Already refunded'}
                      className={`rounded-lg p-1.5 transition-colors ${
                        r.status === 'Paid'
                          ? 'text-slate-500 hover:bg-red-50 hover:text-red-600'
                          : 'text-slate-200 cursor-not-allowed'
                      }`}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {tab === 'shifts' && (
        <DataTable
          data={state.posShiftCloses}
          emptyTitle="No shift closures yet"
          emptyDescription="Click 'Close Current Shift' above to generate a Z-report summary."
          columns={[
            {
              key: 'closedAt',
              header: 'Closed At',
              render: (r) => <span className="font-mono text-xs">{formatDateTime(r.closedAt)}</span>,
            },
            { key: 'operatorName', header: 'Operator' },
            { key: 'orderCount', header: 'Orders', align: 'right' },
            {
              key: 'cashTotal',
              header: 'Cash',
              align: 'right',
              render: (r) => <span className="font-mono">{formatCurrency(r.cashTotal)}</span>,
            },
            {
              key: 'upiTotal',
              header: 'UPI',
              align: 'right',
              render: (r) => <span className="font-mono">{formatCurrency(r.upiTotal)}</span>,
            },
            {
              key: 'cardTotal',
              header: 'Card',
              align: 'right',
              render: (r) => <span className="font-mono">{formatCurrency(r.cardTotal)}</span>,
            },
            {
              key: 'netSales',
              header: 'Net Sales',
              align: 'right',
              render: (r) => (
                <span className="font-mono font-semibold text-teal-700">{formatCurrency(r.netSales)}</span>
              ),
            },
          ]}
        />
      )}

      {/* Thermal-style Receipt & KOT Modal */}
      <Modal
        open={!!receipt}
        onClose={() => setReceipt(null)}
        title="Tax Receipt & KOT"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" /> Print
            </Button>
            <Button variant="primary" size="sm" onClick={() => setReceipt(null)}>
              Done
            </Button>
          </>
        }
      >
        {receipt && (
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-4 space-y-3 font-mono text-xs">
            <div className="text-center border-b border-dashed border-slate-300 pb-2.5 space-y-0.5">
              <p className="font-bold text-sm text-navy-900">{state.organization.name}</p>
              <p className="text-[0.6875rem] text-slate-500">
                {receipt.receiptNo} · {receipt.kotNo} · {receipt.orderType}
              </p>
              <p className="text-[0.625rem] text-slate-400">
                {formatDateTime(receipt.dateTime)} · {receipt.operatorName}
              </p>
            </div>
            <div className="space-y-1.5">
              {receipt.items.map((it, i) => (
                <div key={i} className="flex justify-between gap-2">
                  <span className="truncate">
                    {it.qty}× {it.name}
                  </span>
                  <span className="shrink-0 tabular-nums">{formatCurrency(it.qty * it.price)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-dashed border-slate-300 pt-2.5 space-y-1">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatCurrency(receipt.subtotal)}</span>
              </div>
              {receipt.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="tabular-nums">−{formatCurrency(receipt.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>GST (5%)</span>
                <span className="tabular-nums">{formatCurrency(receipt.tax)}</span>
              </div>
              <div className="flex justify-between font-bold text-sm text-navy-900 pt-1.5 border-t border-slate-200">
                <span>TOTAL ({receipt.paymentMode})</span>
                <span className="tabular-nums">{formatCurrency(receipt.total)}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!refundTarget}
        onClose={() => setRefundTarget(null)}
        onConfirm={() => {
          if (refundTarget) refundPosOrder(refundTarget.id);
          setRefundTarget(null);
        }}
        title="Refund POS Receipt"
        description={
          refundTarget
            ? `Issue a full refund of ${formatCurrency(refundTarget.total)} for ${refundTarget.receiptNo} (${refundTarget.paymentMode})?`
            : ''
        }
        confirmLabel="Confirm Refund"
      />
    </div>
  );
};
