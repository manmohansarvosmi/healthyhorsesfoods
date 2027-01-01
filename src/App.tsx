/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './store/AppContext';
import { AppShell } from './components/layout/AppShell';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { LoginPage } from './features/auth/LoginPage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { OrganizationPage } from './features/organization/OrganizationPage';
import { BranchManagementPage } from './features/branches/BranchManagementPage';
import { HrmsPage } from './features/hrms/HrmsPage';
import { EmployeeFormPage } from './features/hrms/EmployeeFormPage';
import { EmployeeProfilePage } from './features/hrms/EmployeeProfilePage';
import { HospitalsPage } from './features/hospitals/HospitalsPage';
import { PatientsPage } from './features/patients/PatientsPage';
import { DietsPage } from './features/diets/DietsPage';
import { KitchenPage } from './features/kitchen/KitchenPage';
import { ProductionPage } from './features/production/ProductionPage';
import { InventoryPage } from './features/inventory/InventoryPage';
import { PurchasePage } from './features/purchase/PurchasePage';
import { HospitalBillingPage } from './features/billing/HospitalBillingPage';
import { CanteenPosPage } from './features/pos/CanteenPosPage';
import { DeliveryPage } from './features/delivery/DeliveryPage';
import { FinancePage } from './features/finance/FinancePage';
import { BankingPage } from './features/banking/BankingPage';
import { ReportsPage } from './features/reports/ReportsPage';
import { TasksPage } from './features/tasks/TasksPage';
import { NotificationsPage } from './features/notifications/NotificationsPage';
import { SettingsPage } from './features/settings/SettingsPage';

const AppRoutes: React.FC = () => {
  const { user } = useApp();

  if (!user) {
    return <LoginPage />;
  }

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<ProtectedRoute module="dashboard"><DashboardPage /></ProtectedRoute>} />
        <Route path="/organization" element={<ProtectedRoute module="organization"><OrganizationPage /></ProtectedRoute>} />
        <Route path="/branches" element={<ProtectedRoute module="branches"><BranchManagementPage /></ProtectedRoute>} />
        <Route path="/hrms" element={<ProtectedRoute module="hrms"><HrmsPage /></ProtectedRoute>} />
        <Route path="/hrms/employees/new" element={<ProtectedRoute module="hrms"><EmployeeFormPage /></ProtectedRoute>} />
        <Route path="/hrms/employees/:id" element={<ProtectedRoute module="hrms"><EmployeeProfilePage /></ProtectedRoute>} />
        <Route path="/hrms/employees/:id/edit" element={<ProtectedRoute module="hrms"><EmployeeFormPage /></ProtectedRoute>} />
        <Route path="/hospitals" element={<ProtectedRoute module="hospitals"><HospitalsPage /></ProtectedRoute>} />
        <Route path="/patients" element={<ProtectedRoute module="patients"><PatientsPage /></ProtectedRoute>} />
        <Route path="/diets" element={<ProtectedRoute module="diets"><DietsPage /></ProtectedRoute>} />
        <Route path="/kitchen" element={<ProtectedRoute module="kitchen"><KitchenPage /></ProtectedRoute>} />
        <Route path="/production" element={<ProtectedRoute module="production"><ProductionPage /></ProtectedRoute>} />
        <Route path="/inventory" element={<ProtectedRoute module="inventory"><InventoryPage /></ProtectedRoute>} />
        <Route path="/purchase" element={<ProtectedRoute module="purchase"><PurchasePage /></ProtectedRoute>} />
        <Route path="/billing" element={<ProtectedRoute module="billing"><HospitalBillingPage /></ProtectedRoute>} />
        <Route path="/pos" element={<ProtectedRoute module="pos"><CanteenPosPage /></ProtectedRoute>} />
        <Route path="/delivery" element={<ProtectedRoute module="delivery"><DeliveryPage /></ProtectedRoute>} />
        <Route path="/finance" element={<ProtectedRoute module="finance"><FinancePage /></ProtectedRoute>} />
        <Route path="/banking" element={<ProtectedRoute module="banking"><BankingPage /></ProtectedRoute>} />
        <Route path="/reports" element={<ProtectedRoute module="reports"><ReportsPage /></ProtectedRoute>} />
        <Route path="/tasks" element={<ProtectedRoute module="tasks"><TasksPage /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute module="notifications"><NotificationsPage /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute module="settings"><SettingsPage /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProvider>
  );
}
