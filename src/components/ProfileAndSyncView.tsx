import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CreditCard,
  KeyRound,
  LogOut,
  Moon,
  RefreshCw,
  RotateCcw,
  Shield,
  Sun,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { formatFrenchDateTime, formatFrenchDay } from '../utils/format';
import { StudentCardModal } from './StudentCardModal';

export const ProfileAndSyncView: React.FC = () => {
  const {
    currentUser,
    accessToken,
    logout,
    theme,
    toggleTheme,
    offlineMode,
    setOfflineMode,
    chaosMode,
    setChaosMode,
    isSyncing,
    pendingOperations,
    syncPendingOperations,
    simulateTokenExpiration,
    reminders,
    notificationsEnabled,
    requestBrowserNotifications,
    triggerTestReminder,
    sessionEvents,
    resetDemoWorkspace,
  } = useCampus();

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showCardModal, setShowCardModal] = useState(false);

  const handleLogoutClick = () => {
    if (pendingOperations.length > 0) {
      setShowLogoutConfirm(true);
      return;
    }
    logout();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Profil, Carte UAO & Synchronisation
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Compte universitaire, file FIFO hors ligne et outils de démonstration
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCardModal(true)}
            className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#0B6E4F] px-4 text-sm font-semibold text-white transition hover:bg-[#08553D]"
          >
            <CreditCard className="h-4 w-4 text-amber-300" />
            <span>Ma Carte UAO</span>
          </button>
          <button
            type="button"
            onClick={handleLogoutClick}
            className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-rose-200 bg-white px-4 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 dark:border-rose-900/60 dark:bg-[#11181F] dark:text-rose-300 dark:hover:bg-rose-950/30"
          >
            <LogOut className="h-4 w-4" />
            <span>Se déconnecter</span>
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11181F] lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0B6E4F] dark:text-emerald-400">
                {currentUser?.role === 'admin' ? 'Administrateur' : 'Étudiant'}
              </p>
              <h3 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                {currentUser?.fullName}
              </h3>
              <p className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                {currentUser?.email}
              </p>
              <p className="mt-1 font-mono-tabular text-xs font-semibold text-slate-700 dark:text-slate-300">
                Matricule : {currentUser?.matricule}
              </p>
              {currentUser?.group && (
                <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  Groupe : {currentUser.group}
                </p>
              )}
            </div>
            <Shield className="h-5 w-5 text-[#0B6E4F] dark:text-emerald-400" />
          </div>

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">Apparence</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Thème {theme === 'light' ? 'clair' : 'sombre'} actif
                </p>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                <span>{theme === 'light' ? 'Passer en sombre' : 'Passer en clair'}</span>
              </button>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Rappels de séance (−15 min)
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono-tabular">{reminders.length}</span> rappel(s) actif(s)
                </p>
              </div>
              <button
                type="button"
                onClick={triggerTestReminder}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0B6E4F] px-3 text-xs font-semibold text-white hover:bg-[#08553D]"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>Tester (3 s)</span>
              </button>
            </div>

            {!notificationsEnabled && (
              <button
                type="button"
                onClick={requestBrowserNotifications}
                className="mb-3 w-full rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-[#0B6E4F] hover:bg-emerald-50 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300"
              >
                Autoriser les notifications du navigateur
              </button>
            )}

            <div className="space-y-2">
              {reminders.slice(0, 4).map((rem) => (
                <div
                  key={rem.bookingLocalId}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-900/60"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-800 dark:text-slate-200">
                      {rem.roomName}
                    </p>
                    <p className="font-mono-tabular text-slate-500 dark:text-slate-400">
                      {formatFrenchDay(rem.dateIso)} · {rem.timeSlot}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono-tabular text-slate-500 dark:text-slate-400">
                    −15 min
                  </span>
                </div>
              ))}
              {reminders.length === 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Aucun rappel programmé.
                </p>
              )}
            </div>
          </div>
        </section>

        <section className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11181F]">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Simulateur Réseau & Démonstration
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Démontrez la résilience hors ligne, la file FIFO, le renouvellement de jeton et la gestion des erreurs.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setOfflineMode(!offlineMode)}
                className={`flex min-h-12 items-center justify-between rounded-xl border px-4 py-2.5 text-left text-xs font-semibold transition ${
                  offlineMode
                    ? 'border-amber-400 bg-amber-50 text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200'
                    : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-2">
                  {offlineMode ? (
                    <WifiOff className="h-4 w-4" />
                  ) : (
                    <Wifi className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
                  )}
                  <span>{offlineMode ? 'Mode Hors Ligne actif' : 'Mode En Ligne actif'}</span>
                </span>
                <span>{offlineMode ? 'Couper' : 'Activer avion'}</span>
              </button>

              <button
                type="button"
                onClick={() => setChaosMode(!chaosMode)}
                className={`flex min-h-12 items-center justify-between rounded-xl border px-4 py-2.5 text-left text-xs font-semibold transition ${
                  chaosMode
                    ? 'border-rose-400 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
                    : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Perturbations (503)</span>
                </span>
                <span>{chaosMode ? 'Activé' : 'Désactivé'}</span>
              </button>

              <button
                type="button"
                onClick={simulateTokenExpiration}
                className="flex min-h-11 items-center justify-between rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <span className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
                  <span>Simuler expiration jeton</span>
                </span>
                <span className="font-mono-tabular text-[11px] text-slate-400">
                  {accessToken?.slice(0, 12)}…
                </span>
              </button>

              <button
                type="button"
                onClick={resetDemoWorkspace}
                className="flex min-h-11 items-center justify-between rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <span className="flex items-center gap-2">
                  <RotateCcw className="h-4 w-4" />
                  <span>Réinitialiser la démo</span>
                </span>
                <span className="text-slate-400">Défaut</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11181F]">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  File d’attente FIFO (<span className="font-mono-tabular">{pendingOperations.length}</span>)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Opérations locales idempotentes en attente d’envoi séquentiel
                </p>
              </div>
              <button
                type="button"
                onClick={() => void syncPendingOperations()}
                disabled={offlineMode || pendingOperations.length === 0 || isSyncing}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0B6E4F] px-3 text-xs font-semibold text-white hover:bg-[#08553D] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>Synchroniser</span>
              </button>
            </div>

            {pendingOperations.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Aucune opération en attente. Passez en mode hors ligne puis créez une réservation, une demande scolarité ou un signalement.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {pendingOperations.map((op, idx) => (
                  <div
                    key={op.id}
                    className="flex flex-col justify-between gap-1 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/60 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-200">
                        #{idx + 1} · {op.payloadSummary}
                      </p>
                      <p className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                        Idempotency-Key: {op.idempotencyKey}
                      </p>
                      {op.lastError && (
                        <p className="text-[11px] text-rose-600 dark:text-rose-400">{op.lastError}</p>
                      )}
                    </div>
                    <span className="shrink-0 font-mono-tabular text-slate-500 dark:text-slate-400">
                      Tentatives : {op.attempts}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11181F]">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Journal de session
            </h3>
            <div className="mt-2.5 max-h-44 space-y-1.5 overflow-y-auto">
              {sessionEvents.slice(0, 10).map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-start justify-between gap-3 border-b border-slate-100 pb-1.5 text-xs last:border-0 dark:border-slate-800"
                >
                  <span className="text-slate-700 dark:text-slate-300">{ev.message}</span>
                  <span className="shrink-0 font-mono-tabular text-[11px] text-slate-400">
                    {formatFrenchDateTime(ev.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {showLogoutConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-warn-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#11181F]">
            <h3 id="logout-warn-title" className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Opérations non envoyées
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              <strong className="font-mono-tabular">{pendingOperations.length}</strong> opération(s) n’ont pas encore été envoyées au serveur et seront perdues si vous vous déconnectez maintenant.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                Rester connecté
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutConfirm(false);
                  logout();
                }}
                className="h-10 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700"
              >
                Se déconnecter quand même
              </button>
            </div>
          </div>
        </div>
      )}

      {showCardModal && currentUser && (
        <StudentCardModal user={currentUser} onClose={() => setShowCardModal(false)} />
      )}
    </div>
  );
};
