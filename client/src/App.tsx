import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { get, set, del } from 'idb-keyval';
import { useAuthStore } from '@/stores/authStore';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingState } from '@/components/shared/LoadingState';
import { SocketProvider } from '@/components/shared/SocketProvider';
import { useNetwork } from '@/hooks/useNetwork';
import { WifiOff } from 'lucide-react';
import { TelemetryProvider } from '@/components/providers/TelemetryProvider';
import { MaintenanceOverlay } from '@/components/shared/MaintenanceOverlay';

// Lazy-loaded pages (code splitting)
const LoginPage = React.lazy(() => import('@/pages/auth/LoginPage'));
const RegisterPage = React.lazy(() => import('@/pages/auth/RegisterPage'));
const HomeCommandCenter = React.lazy(() => import('@/pages/parent/HomeCommandCenter'));
const ParentDashboard = React.lazy(() => import('@/pages/parent/ParentDashboard'));
const ParentAnalyticsPage = React.lazy(() => import('@/pages/parent/ParentAnalyticsPage'));
const CreateChildPage = React.lazy(() => import('@/pages/parent/CreateChildPage'));
const ChildDetailsPage = React.lazy(() => import('@/pages/parent/ChildDetailsPage'));
const TimelinePage = React.lazy(() => import('@/pages/parent/TimelinePage'));
const FinancialInbox = React.lazy(() => import('@/pages/parent/FinancialInbox'));
const FSALPage = React.lazy(() => import('@/pages/parent/FSALPage'));
const SettingsPage = React.lazy(() => import('@/pages/parent/SettingsPage'));
const AutomationCenter = React.lazy(() => import('@/pages/parent/AutomationCenter'));
const TransferMoney = React.lazy(() => import('@/pages/TransferMoney').then(m => ({ default: m.TransferMoney })));
const FamilyLedger = React.lazy(() => import('@/pages/FamilyLedger').then(m => ({ default: m.FamilyLedger })));
const RequestCenter = React.lazy(() => import('@/pages/shared/RequestCenter').then(m => ({ default: m.RequestCenter })));
const CreateRequest = React.lazy(() => import('@/pages/shared/CreateRequest').then(m => ({ default: m.CreateRequest })));
const CreateVerification = React.lazy(() => import('@/pages/parent/CreateVerification').then(m => ({ default: m.CreateVerification })));
const AccountDetails = React.lazy(() => import('@/pages/AccountDetails').then(m => ({ default: m.AccountDetails })));
const EventInspector = React.lazy(() => import('@/pages/developer/EventInspector'));
const TestingMode = React.lazy(() => import('@/pages/developer/TestingMode'));
const ChildDashboard = React.lazy(() => import('@/pages/child/ChildDashboard'));
const AddCreditPage = React.lazy(() => import('@/pages/child/AddCreditPage'));
const AddDebitPage = React.lazy(() => import('@/pages/child/AddDebitPage'));
const GoalsPage = React.lazy(() => import('@/pages/child/GoalsPage'));
const OpsCommandCenter = React.lazy(() => import('@/pages/ops/OpsCommandCenter'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: true,
      staleTime: 60000, // 1 minute
      gcTime: 1000 * 60 * 60 * 24, // 24 hours caching for offline
    },
  },
});

const idbValidKey = (key: string) => key.replace(/[^a-zA-Z0-9_-]/g, '_');

const asyncStoragePersister = createAsyncStoragePersister({
  storage: {
    getItem: async (key) => await get(idbValidKey(key)),
    setItem: async (key, value) => await set(idbValidKey(key), value),
    removeItem: async (key) => await del(idbValidKey(key)),
  },
});

function PageLoader() {
  return (
    <div className="px-5 pt-12">
      <LoadingState type="card" count={2} />
    </div>
  );
}

// Offline banner component
function OfflineBanner() {
  const { isOnline } = useNetwork();
  if (isOnline) return null;
  return (
    <div
      className="fixed top-0 left-0 right-0 z-[100] flex items-center justify-center gap-2 py-2 text-xs font-bold uppercase tracking-widest animate-fade-in-up"
      style={{
        background: 'rgba(244, 63, 94, 0.9)',
        paddingTop: 'calc(0.5rem + env(safe-area-inset-top, 0px))',
      }}
    >
      <WifiOff size={14} />
      <span>You're offline — changes will sync when connected</span>
    </div>
  );
}

// Route guard
function ProtectedRoute({ children, allowedRole }: { children: React.ReactNode; allowedRole: 'parent' | 'child' }) {
  const { isAuthenticated, user, logout } = useAuthStore();

  React.useEffect(() => {
    if (isAuthenticated && !user) logout();
  }, [isAuthenticated, user, logout]);

  if (!isAuthenticated || !user) return <Navigate to="/login" replace />;
  if (user.role !== allowedRole) return <Navigate to={user.role === 'parent' ? '/parent' : '/child'} replace />;

  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user, logout } = useAuthStore();

  React.useEffect(() => {
    if (isAuthenticated && !user) logout();
  }, [isAuthenticated, user, logout]);

  if (isAuthenticated && user) return <Navigate to={user.role === 'parent' ? '/parent' : '/child'} replace />;
  return <>{children}</>;
}

function RootRedirect() {
  const { isAuthenticated, user, logout } = useAuthStore();

  React.useEffect(() => {
    if (isAuthenticated && !user) logout();
  }, [isAuthenticated, user, logout]);

  if (isAuthenticated && user) return <Navigate to={user.role === 'parent' ? '/parent' : '/child'} replace />;
  return <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister: asyncStoragePersister }}>
      <SocketProvider>
        <BrowserRouter>
          <TelemetryProvider>
            <OfflineBanner />
            <MaintenanceOverlay />
            <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Root */}
              <Route path="/" element={<RootRedirect />} />

              {/* Public */}
              <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
              <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

              {/* Parent routes (wrapped in AppShell for bottom nav) */}
              <Route path="/parent" element={<ProtectedRoute allowedRole="parent"><AppShell><HomeCommandCenter /></AppShell></ProtectedRoute>} />
              <Route path="/parent/family" element={<ProtectedRoute allowedRole="parent"><AppShell><ParentDashboard /></AppShell></ProtectedRoute>} />
              <Route path="/parent/analytics" element={<ProtectedRoute allowedRole="parent"><AppShell><ParentAnalyticsPage /></AppShell></ProtectedRoute>} />
              <Route path="/parent/inbox" element={<ProtectedRoute allowedRole="parent"><AppShell><FinancialInbox /></AppShell></ProtectedRoute>} />
              <Route path="/parent/transfer" element={<ProtectedRoute allowedRole="parent"><AppShell><TransferMoney /></AppShell></ProtectedRoute>} />
              <Route path="/parent/ledger" element={<ProtectedRoute allowedRole="parent"><AppShell><FamilyLedger /></AppShell></ProtectedRoute>} />
              <Route path="/parent/requests" element={<ProtectedRoute allowedRole="parent"><AppShell><RequestCenter /></AppShell></ProtectedRoute>} />
              <Route path="/parent/request/create" element={<ProtectedRoute allowedRole="parent"><AppShell><CreateRequest /></AppShell></ProtectedRoute>} />
              <Route path="/parent/verify" element={<ProtectedRoute allowedRole="parent"><AppShell><CreateVerification /></AppShell></ProtectedRoute>} />
              <Route path="/parent/settings" element={<ProtectedRoute allowedRole="parent"><AppShell><SettingsPage /></AppShell></ProtectedRoute>} />
              <Route path="/parent/automation" element={<ProtectedRoute allowedRole="parent"><AppShell><AutomationCenter /></AppShell></ProtectedRoute>} />
              <Route path="/parent/timeline" element={<ProtectedRoute allowedRole="parent"><AppShell><TimelinePage /></AppShell></ProtectedRoute>} />
              <Route path="/parent/sources" element={<ProtectedRoute allowedRole="parent"><AppShell><FSALPage /></AppShell></ProtectedRoute>} />
              <Route path="/parent/create-child" element={<ProtectedRoute allowedRole="parent"><AppShell><CreateChildPage /></AppShell></ProtectedRoute>} />
              <Route path="/parent/child/:id" element={<ProtectedRoute allowedRole="parent"><AppShell><ChildDetailsPage /></AppShell></ProtectedRoute>} />
              <Route path="/parent/account/:id" element={<ProtectedRoute allowedRole="parent"><AppShell><AccountDetails /></AppShell></ProtectedRoute>} />
              <Route path="/parent/developer/events" element={<ProtectedRoute allowedRole="parent"><AppShell><EventInspector /></AppShell></ProtectedRoute>} />
              <Route path="/parent/developer/testing" element={<ProtectedRoute allowedRole="parent"><AppShell><TestingMode /></AppShell></ProtectedRoute>} />
              <Route path="/parent/ops" element={<ProtectedRoute allowedRole="parent"><AppShell><OpsCommandCenter /></AppShell></ProtectedRoute>} />

              {/* Child routes */}
              <Route path="/child" element={<ProtectedRoute allowedRole="child"><AppShell><ChildDashboard /></AppShell></ProtectedRoute>} />
              <Route path="/child/transfer" element={<ProtectedRoute allowedRole="child"><AppShell><TransferMoney /></AppShell></ProtectedRoute>} />
              <Route path="/child/ledger" element={<ProtectedRoute allowedRole="child"><AppShell><FamilyLedger /></AppShell></ProtectedRoute>} />
              <Route path="/child/requests" element={<ProtectedRoute allowedRole="child"><AppShell><RequestCenter /></AppShell></ProtectedRoute>} />
              <Route path="/child/request/create" element={<ProtectedRoute allowedRole="child"><AppShell><CreateRequest /></AppShell></ProtectedRoute>} />
              <Route path="/child/dashboard" element={<ProtectedRoute allowedRole="child"><AppShell><ChildDashboard /></AppShell></ProtectedRoute>} />
              <Route path="/child/add-credit" element={<ProtectedRoute allowedRole="child"><AppShell><AddCreditPage /></AppShell></ProtectedRoute>} />
              <Route path="/child/add-debit" element={<ProtectedRoute allowedRole="child"><AppShell><AddDebitPage /></AppShell></ProtectedRoute>} />
              <Route path="/child/goals" element={<ProtectedRoute allowedRole="child"><AppShell><GoalsPage /></AppShell></ProtectedRoute>} />
              <Route path="/child/account/:id" element={<ProtectedRoute allowedRole="child"><AppShell><AccountDetails /></AppShell></ProtectedRoute>} />
              <Route path="/child/settings" element={<ProtectedRoute allowedRole="child"><AppShell><SettingsPage /></AppShell></ProtectedRoute>} />

              {/* Catch-all */}
              <Route path="*" element={<RootRedirect />} />
            </Routes>
            </Suspense>
          </TelemetryProvider>
        </BrowserRouter>
      </SocketProvider>
    </PersistQueryClientProvider>
  );
}
