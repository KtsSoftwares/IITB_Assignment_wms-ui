import React, { useState, useEffect } from 'react';
import { Warehouse, Bot, BarChart3, Users, LogOut } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { WarehouseMap } from './components/WarehouseMap';
import { ShuttleStatus } from './components/ShuttleStatus';
import { AuditorDashboard } from './components/AuditorDashboard';
import { UserAdminPanel } from './components/UserAdminPanel';

type Tab = 'map' | 'shuttle' | 'auditor' | 'admin';

const MainShell: React.FC = () => {
  const { user, loading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('map');

  // Always land on Warehouse Map when logging in or switching accounts
  useEffect(() => {
    setActiveTab('map');
  }, [user?.id]);

  if (loading) return <div className="center-screen">Loading session...</div>;

  if (!user) return <LoginPage />;

  const canViewAuditor = user.role === 'AUDITOR' || user.role === 'ADMIN';
  const canViewAdmin = user.role === 'ADMIN';

  // Ensure current tab is permitted for this role
  const effectiveTab: Tab =
    (activeTab === 'auditor' && !canViewAuditor) ||
      (activeTab === 'admin' && !canViewAdmin)
      ? 'map'
      : activeTab;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <Warehouse size={24} />
          <span>Shuttle WMS</span>
        </div>

        <nav className="nav-tabs" aria-label="Main Navigation">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'map' ? 'active' : ''}`}
            onClick={() => setActiveTab('map')} >
            <Warehouse size={16} /> Warehouse Map
          </button>

          <button
            type="button"
            className={`nav-tab ${activeTab === 'shuttle' ? 'active' : ''}`}
            onClick={() => setActiveTab('shuttle')} >
            <Bot size={16} /> Shuttle Status
          </button>

          {canViewAuditor && (
            <button
              type="button"
              className={`nav-tab ${activeTab === 'auditor' ? 'active' : ''}`}
              onClick={() => setActiveTab('auditor')} >
              <BarChart3 size={16} /> Auditor Dashboard
            </button>
          )}

          {canViewAdmin && (
            <button
              type="button"
              className={`nav-tab ${activeTab === 'admin' ? 'active' : ''}`}
              onClick={() => setActiveTab('admin')} >
              <Users size={16} /> Users
            </button>
          )}
        </nav>

        <div className="user-bar">
          <span className="user-chip">
            {user.username} ({user.role})
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={logout}>
            <LogOut size={14} /> Logout
          </button>
        </div>
      </header>

      <main className="main-content">
        {effectiveTab === 'map' && <WarehouseMap role={user.role} />}
        {effectiveTab === 'shuttle' && <ShuttleStatus />}
        {effectiveTab === 'auditor' && canViewAuditor && <AuditorDashboard />}
        {effectiveTab === 'admin' && canViewAdmin && <UserAdminPanel currentUserId={user.id} />}
      </main>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MainShell />
    </AuthProvider>
  );
}