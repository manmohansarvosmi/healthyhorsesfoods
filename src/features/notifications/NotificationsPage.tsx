import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCheck, Trash2 } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { formatDateTime } from '../../utils/format';

export const NotificationsPage: React.FC = () => {
  const { state, selectedBranchId, markNotificationRead, markAllNotificationsRead, deleteNotification } = useApp();
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');
  const navigate = useNavigate();

  const items = useMemo(
    () =>
      state.notifications.filter(
        (n) =>
          (selectedBranchId === 'ALL' || n.branchId === 'ALL' || n.branchId === selectedBranchId) &&
          (filter === 'ALL' || !n.read)
      ),
    [state.notifications, selectedBranchId, filter]
  );

  return (
    <div className="space-y-3.5">
      <PageHeader
        title="Notification Center"
        subtitle="Operational alerts for attendance approvals, low stock, FEFO expiry, QC, and billing overdue events"
        actions={
          <Button variant="outline" size="sm" onClick={markAllNotificationsRead}>
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </Button>
        }
      />

      <div className="flex items-center gap-1 rounded-md bg-slate-100 p-0.5 w-fit">
        {(['ALL', 'UNREAD'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded px-3 py-1 text-xs font-medium ${filter === f ? 'bg-white text-navy-900 shadow-xs' : 'text-slate-600'}`}
          >
            {f === 'ALL' ? 'All Alerts' : 'Unread Only'}
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">
        {items.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">No notifications in this view.</p>
        ) : (
          items.map((n) => (
            <div key={n.id} className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 ${!n.read ? 'bg-teal-50/30' : ''}`}>
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-navy-900">{n.category}</span>
                  <span>·</span>
                  <span className="font-mono">{formatDateTime(n.createdAt)}</span>
                  {!n.read && <span className="text-teal-700 font-semibold">· Unread</span>}
                </div>
                <p className="mt-1 text-sm font-medium text-navy-900">{n.title}</p>
                <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.linkTo && (
                  <Button size="sm" variant="outline" onClick={() => { markNotificationRead(n.id); navigate(n.linkTo!); }}>
                    Open Module
                  </Button>
                )}
                {!n.read && (
                  <Button size="sm" variant="ghost" onClick={() => markNotificationRead(n.id)}>
                    Mark Read
                  </Button>
                )}
                <button type="button" onClick={() => deleteNotification(n.id)} className="p-1.5 text-slate-400 hover:text-red-600" aria-label="Delete alert">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
