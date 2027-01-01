import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  FileText,
  Inbox,
  Search,
  X,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { exportToExcel, exportToPDF } from '../../utils/format';

export interface ColumnDef<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  sortable?: boolean;
  render?: (row: T) => React.ReactNode;
  exportValue?: (row: T) => string | number;
  className?: string;
}

interface DataTableProps<T extends { id?: string }> {
  data: T[];
  columns: ColumnDef<T>[];
  searchPlaceholder?: string;
  searchKeys?: (row: T) => string;
  pageSize?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  loading?: boolean;
  error?: string | null;
  exportFilename?: string;
  exportTitle?: string;
  toolbarExtra?: React.ReactNode;
  onRowClick?: (row: T) => void;
}

export function DataTable<T extends { id?: string }>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  searchKeys,
  pageSize = 10,
  emptyTitle = 'No matching records',
  emptyDescription = 'Try adjusting your search query or branch filter.',
  emptyAction,
  loading = false,
  error = null,
  exportFilename,
  exportTitle,
  toolbarExtra,
  onRowClick,
}: DataTableProps<T>) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let rows = data;
    if (q) {
      rows = data.filter((row) => {
        if (searchKeys) return searchKeys(row).toLowerCase().includes(q);
        return JSON.stringify(row).toLowerCase().includes(q);
      });
    }
    if (sortKey) {
      rows = [...rows].sort((a, b) => {
        const av = (a as Record<string, unknown>)[sortKey];
        const bv = (b as Record<string, unknown>)[sortKey];
        if (typeof av === 'number' && typeof bv === 'number') {
          return sortDir === 'asc' ? av - bv : bv - av;
        }
        return sortDir === 'asc'
          ? String(av ?? '').localeCompare(String(bv ?? ''))
          : String(bv ?? '').localeCompare(String(av ?? ''));
      });
    }
    return rows;
  }, [data, query, searchKeys, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const handleExport = (type: 'xlsx' | 'pdf') => {
    const cols = columns.filter((c) => c.key !== 'actions');
    const rows = filtered.map((row) => {
      const obj: Record<string, unknown> = {};
      cols.forEach((c) => {
        obj[c.key] = c.exportValue ? c.exportValue(row) : (row as Record<string, unknown>)[c.key] ?? '';
      });
      return obj;
    });
    const fname = exportFilename || 'erp_export';
    if (type === 'xlsx') {
      exportToExcel(fname, fname, cols.map((c) => ({ header: c.header, key: c.key })), rows);
    } else {
      exportToPDF(
        fname,
        exportTitle || 'Hospital Food & Operations ERP Report',
        `${filtered.length} records exported`,
        cols.map((c) => ({ header: c.header, key: c.key })),
        rows
      );
    }
  };

  const pageNumbers = useMemo(() => {
    const nums: number[] = [];
    const maxButtons = 5;
    let start = Math.max(1, safePage - 2);
    const end = Math.min(totalPages, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    for (let i = start; i <= end; i++) nums.push(i);
    return nums;
  }, [safePage, totalPages]);

  return (
    <div className="rounded-xl erp-surface overflow-hidden">
      {/* Enhanced Toolbar */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 px-4 py-2.5 bg-white">
        <div className="flex items-center gap-2.5 w-full sm:w-auto flex-1 min-w-0">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={searchPlaceholder}
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-9 pr-8 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 transition-all focus:bg-white focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setPage(1);
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-900"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <span className="hidden md:inline-flex items-center rounded-md bg-slate-100 px-2 py-1 font-mono text-[0.6875rem] font-medium text-slate-600 tabular-nums shrink-0">
            {filtered.length} {filtered.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {toolbarExtra}
          {exportFilename && (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleExport('xlsx')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/60 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100/80 transition-colors"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                Excel
              </button>
              <button
                type="button"
                onClick={() => handleExport('pdf')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
              >
                <FileText className="h-3.5 w-3.5 text-red-500" />
                PDF
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Table body */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/90">
              {columns.map((col) => {
                const isSorted = sortKey === col.key;
                return (
                  <th
                    key={col.key}
                    className={cn(
                      'px-4 py-2.5 text-[0.6875rem] font-semibold uppercase tracking-[0.04em] text-slate-500 whitespace-nowrap',
                      col.align === 'right' && 'text-right',
                      col.align === 'center' && 'text-center',
                      col.sortable && 'cursor-pointer select-none hover:text-navy-900 transition-colors',
                      isSorted && 'text-teal-700',
                      col.className
                    )}
                    onClick={() => col.sortable && handleSort(col.key)}
                  >
                    <span
                      className={cn(
                        'inline-flex items-center gap-1',
                        col.align === 'right' && 'justify-end',
                        col.align === 'center' && 'justify-center'
                      )}
                    >
                      {col.header}
                      {col.sortable && (
                        isSorted ? (
                          sortDir === 'asc' ? (
                            <ArrowUp className="h-3 w-3 text-teal-600" />
                          ) : (
                            <ArrowDown className="h-3 w-3 text-teal-600" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 text-slate-300" />
                        )
                      )}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100/90">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3">
                      <div className="h-3.5 w-3/4 animate-pulse rounded bg-slate-100" />
                    </td>
                  ))}
                </tr>
              ))
            ) : error ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-red-600">
                  {error}
                </td>
              </tr>
            ) : paged.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center">
                  <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                    <Inbox className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-semibold text-navy-900">{emptyTitle}</p>
                  <p className="mt-1 text-xs text-slate-500">{emptyDescription}</p>
                  {emptyAction && <div className="mt-4 flex justify-center">{emptyAction}</div>}
                </td>
              </tr>
            ) : (
              paged.map((row, idx) => (
                <tr
                  key={row.id || idx}
                  onClick={() => onRowClick?.(row)}
                  className={cn(
                    'transition-colors duration-100 hover:bg-teal-50/40',
                    idx % 2 === 1 && 'bg-slate-50/35',
                    onRowClick && 'cursor-pointer'
                  )}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        'px-4 py-2.5 text-xs sm:text-[0.8125rem] text-slate-700 align-middle',
                        col.align === 'right' && 'text-right tabular-nums',
                        col.align === 'center' && 'text-center',
                        col.className
                      )}
                    >
                      {col.render
                        ? col.render(row)
                        : String((row as Record<string, unknown>)[col.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-slate-200/80 px-4 py-2.5 bg-slate-50/50 text-xs text-slate-500">
        <span className="tabular-nums">
          Showing{' '}
          <strong className="font-semibold text-navy-900">
            {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)}
          </strong>{' '}
          of <strong className="font-semibold text-navy-900">{filtered.length}</strong> records
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={safePage <= 1}
            className="inline-flex items-center rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 transition-colors"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          {pageNumbers.map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => setPage(num)}
              className={cn(
                'min-w-[1.625rem] rounded-md px-2 py-1 font-mono text-[0.6875rem] font-semibold tabular-nums transition-colors',
                num === safePage
                  ? 'bg-navy-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-white hover:text-navy-900 border border-transparent hover:border-slate-200'
              )}
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={safePage >= totalPages}
            className="inline-flex items-center rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 transition-colors"
            aria-label="Next page"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
