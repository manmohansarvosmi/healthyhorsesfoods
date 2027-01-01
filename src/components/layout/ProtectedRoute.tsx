import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { ModuleKey } from '../../types';
import { canAccessModule, ROLE_LABELS } from '../../utils/permissions';
import { Button } from '../ui/Button';
import { useNavigate } from 'react-router-dom';

interface ProtectedRouteProps {
  module: ModuleKey;
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ module, children }) => {
  const { user } = useApp();
  const navigate = useNavigate();

  if (!user) return null;

  if (!canAccessModule(user.role, module)) {
    return (
      <div className="mx-auto max-w-md rounded-lg border border-slate-200 bg-white p-8 text-center my-12">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-600" />
        <h2 className="mt-4 font-display text-lg font-semibold text-navy-900">Access Restricted</h2>
        <p className="mt-2 text-sm text-slate-600">
          Your active role ({ROLE_LABELS[user.role]}) does not have permission to access this module.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Button variant="primary" size="sm" onClick={() => navigate('/')}>
            Return to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
