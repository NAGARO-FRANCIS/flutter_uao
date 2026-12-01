import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  DoorOpen,
  FileCheck2,
  LayoutDashboard,
  MapPin,
  Megaphone,
  Menu,
  Moon,
  RefreshCw,
  Sun,
  UserCircle2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { CampusProvider, useCampus } from './context/CampusContext';
import { AppTab } from './types/campus';
import { BrandMark } from './components/BrandMark';
import { AuthScreen } from './components/AuthScreen';
import { DashboardView } from './components/DashboardView';
import { AnnouncementsView } from './components/AnnouncementsView';
import { TimetableView } from './components/TimetableView';
import { RoomsAndBookingsView } from './components/RoomsAndBookingsView';
import { AdminRequestsView } from './components/AdminRequestsView';
import { IncidentsView } from './components/IncidentsView';
import { CampusMapView } from './components/CampusMapView';
import { ProfileAndSyncView } from './components/ProfileAndSyncView';

const NAV_ITEMS: {
  id: AppTab;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Tableau de bord', mobileLabel: 'Accueil', icon: LayoutDashboard },
  { id: 'announcements', label: 'Annonces', mobileLabel: 'Annonces', icon: Megaphone },
  { id: 'schedule', label: 'Emploi du temps', mobileLabel: 'Planning', icon: CalendarDays },
  { id: 'rooms', label: 'Salles', mobileLabel: 'Salles', icon: DoorOpen },
  { id: 'requests', label: 'Guichet Scolarité', mobileLabel: 'Scolarité', icon: FileCheck2 },
  { id: 'incidents', label: 'Signalements', mobileLabel: 'Incidents', icon: AlertTriangle },
  { id: 'map', label: 'Plan du campus', mobileLabel: 'Plan', icon: MapPin },
  { id: 'profile', label: 'Profil & Sync', mobileLabel: 'Profil', icon: UserCircle2 },
];

const MOBILE_BAR_TABS: AppTab[] = ['dashboard', 'announcements', 'rooms', 'requests', 'profile'];

const CampusShell: React.FC = () => {
  const {
    currentUser,
    activeTab,
    setActiveTab,
    theme,
    toggleTheme,
    offlineMode,
    setOfflineMode,
    isSyncing,
    pendingOperations,
    toasts,
    dismissToast,
  } = useCampus();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!currentUser) {
    return (
      <>
        <AuthScreen />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-slate-900 dark:bg-[#090E12] dark:text-slate-100">
      {offlineMode && (
        <div
          role="status"
          className="sticky top-0 z-40 flex items-center justify-center gap-2 border-b border-amber-300 bg-amber-100 px-4 py-2 text-xs font-semibold text-amber-950 dark:border-amber-900/70 dark:bg-amber-950/90 dark:text-amber-100"
        >
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>Hors ligne : vos actions seront envoyées au retour du réseau</span>
        </div>
      )}

      <div className="mx-auto flex max-w-[1440px]">
        {/* Desktop Deep Royal Emerald Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between bg-[#064E3B] p-5 text-white dark:border-r dark:border-slate-800 dark:bg-[#0A1F19] lg:flex">
          <div className="space-y-6">
            <BrandMark inverse />

            <nav className="space-y-1" aria-label="Navigation principale">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex h-11 w-full items-center justify-between gap-2 whitespace-nowrap rounded-xl px-3.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
                      active
                        ? 'bg-white text-[#064E3B] shadow-xs dark:bg-emerald-500 dark:text-slate-950'
                        : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#0B6E4F] dark:text-slate-950' : 'text-amber-300/90'}`} />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'profile' && pendingOperations.length > 0 && (
                      <span
                        className={`font-mono-tabular text-xs font-bold ${
                          active ? 'text-[#064E3B]' : 'text-amber-300'
                        }`}
                      >
                        {pendingOperations.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="border-t border-white/15 pt-4">
            <div className="rounded-xl bg-white/10 p-3.5 ring-1 ring-white/10">
              <p className="truncate text-xs font-semibold text-white">{currentUser.fullName}</p>
              <p className="mt-0.5 truncate font-mono-tabular text-[11px] text-emerald-100/80">
                {currentUser.matricule}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-amber-300">
                {currentUser.group ?? (currentUser.role === 'admin' ? 'Administration UAO' : 'Étudiant')}
              </p>
            </div>
          </div>
        </aside>

        {/* Main workspace */}
        <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-8">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur-xs dark:border-slate-800 dark:bg-[#11181F]/90 sm:px-6">
            <div className="flex items-center gap-2.5 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Ouvrir le menu des modules"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="font-display text-base font-bold text-slate-900 dark:text-white">
                CampusUAO
              </span>
            </div>

            <div className="hidden items-center gap-2 lg:flex">
              <h1 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {NAV_ITEMS.find((i) => i.id === activeTab)?.label}
              </h1>
              {isSyncing && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B6E4F] dark:text-emerald-400">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  Synchronisation...
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setOfflineMode(!offlineMode)}
                className={`inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition ${
                  offlineMode
                    ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
                title="Basculer le mode hors ligne (simulation réseau)"
              >
                {offlineMode ? (
                  <WifiOff className="h-3.5 w-3.5" />
                ) : (
                  <Wifi className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-emerald-400" />
                )}
                <span>{offlineMode ? 'Hors ligne' : 'En ligne'}</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'light' ? 'Activer le mode sombre' : 'Activer le mode clair'}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </button>
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
            {activeTab === 'dashboard' && <DashboardView />}
            {activeTab === 'announcements' && <AnnouncementsView />}
            {activeTab === 'schedule' && <TimetableView />}
            {activeTab === 'rooms' && <RoomsAndBookingsView />}
            {activeTab === 'requests' && <AdminRequestsView />}
            {activeTab === 'incidents' && <IncidentsView />}
            {activeTab === 'map' && <CampusMapView />}
            {activeTab === 'profile' && <ProfileAndSyncView />}
          </main>
        </div>
      </div>

      {/* Mobile Full Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-slate-950/60 backdrop-blur-xs lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu des modules CampusUAO"
        >
          <div className="flex h-full w-72 flex-col justify-between bg-[#064E3B] p-5 text-white shadow-2xl dark:bg-[#0A1F19]">
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <BrandMark inverse />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Fermer le menu"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectTab(item.id)}
                      className={`flex h-11 w-full items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition ${
                        active
                          ? 'bg-white text-[#064E3B]'
                          : 'text-emerald-50/90 hover:bg-white/10'
                      }`}
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#0B6E4F]' : 'text-amber-300'}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="rounded-xl bg-white/10 p-3 text-xs">
              <p className="font-semibold text-white">{currentUser.fullName}</p>
              <p className="font-mono-tabular text-emerald-100/80">{currentUser.matricule}</p>
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigation mobile"
        className="fixed right-0 bottom-0 left-0 z-40 grid h-16 grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-[#11181F]/95 lg:hidden"
      >
        {MOBILE_BAR_TABS.map((tabId) => {
          const item = NAV_ITEMS.find((n) => n.id === tabId)!;
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-11 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold transition ${
                active
                  ? 'text-[#0B6E4F] dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate whitespace-nowrap">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

const ToastStack: React.FC<{
  toasts: { id: string; title: string; description?: string; tone: 'success' | 'info' | 'warning' | 'error' }[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div
      aria-live="polite"
      className="fixed right-4 bottom-20 z-50 flex w-full max-w-sm flex-col gap-2 lg:bottom-5"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-lg dark:border-slate-700 dark:bg-[#11181F]"
        >
          <div className="min-w-0">
            <p
              className={`text-sm font-semibold ${
                toast.tone === 'error'
                  ? 'text-rose-700 dark:text-rose-400'
                  : toast.tone === 'warning'
                  ? 'text-amber-700 dark:text-amber-400'
                  : toast.tone === 'success'
                  ? 'text-[#0B6E4F] dark:text-emerald-400'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {toast.title}
            </p>
            {toast.description && (
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                {toast.description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Fermer la notification"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

export function App() {
  return (
    <CampusProvider>
      <CampusShell />
    </CampusProvider>
  );
}

export default App;
