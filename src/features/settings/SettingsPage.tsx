import React, { useState } from 'react';
import { RotateCcw, ShieldCheck, Server } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { API_CONFIG } from '../../api/client';
import { API_ENDPOINTS } from '../../api/endpoints';
import { ROLE_LABELS, ROLE_PERMISSIONS } from '../../utils/permissions';
import { UserRole } from '../../types';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';

export const SettingsPage: React.FC = () => {
  const { state, user, resetDemo } = useApp();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="space-y-3.5">
      <PageHeader
        title="Settings & Architecture"
        subtitle="Backend API readiness (Java 21 + Spring Boot / PostgreSQL), JWT session info, role permissions, and demo controls"
        actions={
          <Button variant="outline" size="sm" onClick={() => setConfirmReset(true)}>
            <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
            <Server className="h-4 w-4 text-teal-600" />
            Spring Boot API Integration Configuration
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">API Base URL (VITE_API_BASE_URL)</span>
              <span className="font-mono text-navy-900">{state.organization.apiBaseUrl || API_CONFIG.baseUrl}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Active Data Mode</span>
              <span className="font-medium text-teal-700">{API_CONFIG.useMock ? 'Persistent Demo (localStorage)' : 'Live Spring Boot REST API'}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Auth Endpoint</span>
              <span className="font-mono">{API_ENDPOINTS.auth.login}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">HMS Sync Endpoint</span>
              <span className="font-mono">{API_ENDPOINTS.hmsSync}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Trial Balance Endpoint</span>
              <span className="font-mono">{API_ENDPOINTS.finance.trialBalance}</span>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
            <ShieldCheck className="h-4 w-4 text-teal-600" />
            Active JWT Session
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Signed-in User</span>
              <span className="font-medium text-navy-900">{user?.name} ({user?.email})</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Active Role</span>
              <span className="font-medium text-teal-700">{user ? ROLE_LABELS[user.role] : '—'}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Branch Scope</span>
              <span className="font-mono">{user?.branchId}</span>
            </div>
            <div>
              <p className="text-slate-500 mb-1">Bearer Token Preview</p>
              <p className="rounded bg-slate-50 border border-slate-200 p-2 font-mono text-[0.625rem] break-all text-slate-600">
                {user?.token.slice(0, 120)}...
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-3">
          <h3 className="text-sm font-semibold text-navy-900">Role-Based Access Matrix (10 Roles)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600">
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Accessible Modules</th>
                <th className="px-4 py-2.5 text-right">Count</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.values(UserRole).map((role) => (
                <tr key={role}>
                  <td className="px-4 py-2.5 font-medium text-navy-900 whitespace-nowrap">{ROLE_LABELS[role]}</td>
                  <td className="px-4 py-2.5 text-slate-600">{ROLE_PERMISSIONS[role].join(', ')}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{ROLE_PERMISSIONS[role].length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={resetDemo}
        title="Reset All Demo Data"
        description="This will restore all branches, employees, patients, recipes, inventory batches, invoices, and accounting entries back to the initial demonstration dataset."
        confirmLabel="Reset Data"
      />
    </div>
  );
};
