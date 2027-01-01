import React from 'react';
import { cn } from '../../utils/cn';

const TONE_MAP: Record<string, string> = {
  // Positive
  Active: 'text-emerald-700',
  Present: 'text-emerald-700',
  Approved: 'text-emerald-700',
  Paid: 'text-emerald-700',
  Completed: 'text-emerald-700',
  Delivered: 'text-emerald-700',
  Passed: 'text-emerald-700',
  Connected: 'text-emerald-700',
  Cleared: 'text-emerald-700',
  Reconciled: 'text-emerald-700',
  Settled: 'text-emerald-700',
  // Warning / Pending
  Pending: 'text-amber-700',
  'Pending Renewal': 'text-amber-700',
  'QC Pending': 'text-amber-700',
  Late: 'text-amber-700',
  'Half Day': 'text-amber-700',
  'Early Exit': 'text-amber-700',
  'Partially Paid': 'text-amber-700',
  'Partially Received': 'text-amber-700',
  'On Leave': 'text-amber-700',
  Draft: 'text-slate-600',
  Review: 'text-amber-700',
  Medium: 'text-amber-700',
  Maintenance: 'text-amber-700',
  // Info / Active workflow
  Planned: 'text-navy-700',
  Scheduled: 'text-navy-700',
  Issued: 'text-navy-700',
  'Material Reserved': 'text-teal-700',
  'In Kitchen': 'text-teal-700',
  'Queued for Kitchen': 'text-teal-700',
  Prepared: 'text-teal-700',
  Dispatched: 'text-navy-700',
  'In Progress': 'text-teal-700',
  'GRN Completed': 'text-teal-700',
  Invoiced: 'text-navy-700',
  Ready: 'text-teal-700',
  Admitted: 'text-teal-700',
  'Converted to PO': 'text-teal-700',
  Todo: 'text-slate-600',
  Low: 'text-slate-600',
  // Critical / Negative
  Absent: 'text-red-700',
  Rejected: 'text-red-700',
  Overdue: 'text-red-700',
  Failed: 'text-red-700',
  Returned: 'text-red-700',
  Refunded: 'text-red-700',
  Bounced: 'text-red-700',
  Blacklisted: 'text-red-700',
  Inactive: 'text-slate-500',
  Discharged: 'text-slate-500',
  Rework: 'text-red-700',
  High: 'text-red-700',
  Urgent: 'text-red-700',
  Manual: 'text-slate-600',
  'Weekly Off': 'text-slate-500',
};

/**
 * Clean unboxed status typography (zero-pill discipline).
 */
export const StatusText: React.FC<{ status: string; className?: string }> = ({ status, className }) => {
  return (
    <span className={cn('text-xs font-semibold whitespace-nowrap', TONE_MAP[status] || 'text-slate-700', className)}>
      {status}
    </span>
  );
};
