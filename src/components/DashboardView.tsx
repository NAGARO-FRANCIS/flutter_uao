import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Bookmark,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  DoorOpen,
  Download,
  FileCheck2,
  MapPin,
  Megaphone,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import {
  downloadCsv,
  formatFrenchDay,
  formatRelativeTime,
  getAdminRequestStatusLabel,
  getAdminRequestTypeLabel,
  getAnnouncementCategoryLabel,
  getBookingStatusLabel,
  getIncidentCategoryLabel,
  getIncidentDisplayStatus,
  INCIDENT_CATEGORIES,
  WEEK_DAYS,
} from '../utils/format';
import { StudentCardModal } from './StudentCardModal';

export const DashboardView: React.FC = () => {
  const {
    currentUser,
    announcements,
    readIds,
    bookmarkedIds,
    rooms,
    bookings,
    incidents,
    timetable,
    adminRequests,
    reminders,
    offlineMode,
    setActiveTab,
    navigateToRoomDate,
    triggerTestReminder,
  } = useCampus();

  const [showCardModal, setShowCardModal] = useState(false);
  const isAdmin = currentUser?.role === 'admin';

  const myBookings = bookings.filter((b) => b.userId === currentUser?.id);
  const activeBookings = myBookings.filter((b) => b.status === 'confirmed' || b.status === 'pending');
  const conflictBookings = myBookings.filter((b) => b.status === 'conflict');
  const unreadCount = announcements.filter((a) => !readIds.includes(a.id)).length;
  const openIncidents = incidents.filter(
    (i) => i.syncStatus !== 'rejected' && i.serverStatus !== 'resolved'
  );
  const pendingRequestsCount = adminRequests.filter(
    (r) =>
      (isAdmin || r.userId === currentUser?.id) &&
      (r.status === 'submitted' || r.status === 'processing')
  ).length;
  const nextReminder = reminders[0];
  const topAnnouncements = announcements.slice(0, 3);

  const studentFiliere = currentUser?.group ?? 'M2-INFO';
  const nextClasses = useMemo(
    () => timetable.filter((s) => s.filiere === studentFiliere).slice(0, 3),
    [studentFiliere, timetable]
  );

  // Admin analytics computations
  const roomOccupancyStats = useMemo(() => {
    return rooms.map((r) => {
      const count = bookings.filter((b) => b.roomId === r.id && b.status === 'confirmed').length;
      return { name: r.name, count, pct: Math.min(100, Math.max(12, count * 28 + 15)) };
    });
  }, [bookings, rooms]);

  const incidentCategoryStats = useMemo(() => {
    return INCIDENT_CATEGORIES.map((cat) => ({
      label: cat.label,
      count: incidents.filter((i) => i.category === cat.id).length,
    })).filter((c) => c.count > 0);
  }, [incidents]);

  const handleExportAdminCsv = () => {
    downloadCsv(
      `CampusUAO-Rapport-Administration-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Module', 'Référence / Salle', 'Catégorie / Motif', 'Statut', 'Date'],
      [
        ...bookings.map((b) => [
          'Réservation',
          b.roomName,
          b.purpose,
          getBookingStatusLabel(b.status),
          `${b.dateIso} ${b.timeSlot}`,
        ]),
        ...incidents.map((i) => [
          'Incident',
          i.locationLabel ?? 'Campus',
          getIncidentCategoryLabel(i.category),
          getIncidentDisplayStatus(i.syncStatus, i.serverStatus),
          i.createdAt.slice(0, 10),
        ]),
        ...adminRequests.map((r) => [
          'Scolarité',
          r.ticketNumber,
          getAdminRequestTypeLabel(r.type),
          getAdminRequestStatusLabel(r.status),
          r.createdAt.slice(0, 10),
        ]),
      ]
    );
  };

  return (
    <div className="space-y-6">
      {/* Institutional Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#064E3B] via-[#0B6E4F] to-[#0E7C5B] p-6 text-white shadow-md sm:p-7">
        <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
              {isAdmin
                ? 'Pilotage Administration · Année 2025–2026'
                : `Espace Étudiant · ${currentUser?.group ?? 'Université Alassane Ouattara'} · Semestre 2`}
            </p>
            <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Bonjour, {currentUser?.fullName}
            </h2>
            <p className="max-w-2xl text-sm text-emerald-50/90">
              {offlineMode
                ? 'Mode hors ligne actif : consultez vos cours, annonces et réservations en cache.'
                : isAdmin
                ? 'Supervisez les réservations de salles, les demandes scolarité et les interventions techniques.'
                : 'Accédez à votre emploi du temps, vos réservations de salles et au guichet scolarité.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowCardModal(true)}
              className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl bg-white/15 px-4 text-sm font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/25"
            >
              <CreditCard className="h-4 w-4 text-amber-300" />
              <span>Carte UAO</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('rooms')}
              className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl bg-amber-400 px-4 text-sm font-bold text-slate-950 transition hover:bg-amber-300"
            >
              <DoorOpen className="h-4 w-4" />
              <span>Réserver une salle</span>
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={handleExportAdminCsv}
                className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl bg-white px-4 text-sm font-semibold text-[#064E3B] transition hover:bg-emerald-50"
              >
                <Download className="h-4 w-4" />
                <span>Exporter CSV</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {conflictBookings.length > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/80 p-4 dark:border-rose-900/60 dark:bg-rose-950/30 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
            <div>
              <p className="text-sm font-semibold text-rose-900 dark:text-rose-200">
                {conflictBookings.length} réservation(s) en conflit suite à la synchronisation
              </p>
              <p className="text-xs text-rose-700 dark:text-rose-300">
                {conflictBookings[0].roomName} · {formatFrenchDay(conflictBookings[0].dateIso)} ({conflictBookings[0].timeSlot})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              navigateToRoomDate(conflictBookings[0].roomId, conflictBookings[0].dateIso)
            }
            className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-rose-600 px-3.5 text-xs font-semibold text-white transition hover:bg-rose-700"
          >
            <span>Choisir un autre créneau</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 4 Colorful KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => setActiveTab('announcements')}
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:border-emerald-300 dark:border-slate-800 dark:bg-[#11181F] dark:hover:border-emerald-700"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Annonces non lues
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#0B6E4F] dark:bg-emerald-950/50 dark:text-emerald-400">
              <Megaphone className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-mono-tabular text-3xl font-bold text-slate-900 dark:text-white">
            {unreadCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {bookmarkedIds.length} épinglée(s) · {announcements.length} publiée(s)
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('rooms')}
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:border-sky-300 dark:border-slate-800 dark:bg-[#11181F] dark:hover:border-sky-700"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {isAdmin ? 'Réservations campus' : 'Mes réservations'}
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-400">
              <CalendarClock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-mono-tabular text-3xl font-bold text-slate-900 dark:text-white">
            {isAdmin ? bookings.length : activeBookings.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {isAdmin ? `${rooms.length} salles gérées` : `${reminders.length} rappel(s) à −15 min`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('requests')}
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:border-indigo-300 dark:border-slate-800 dark:bg-[#11181F] dark:hover:border-indigo-700"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Guichet Scolarité
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-400">
              <FileCheck2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-mono-tabular text-3xl font-bold text-slate-900 dark:text-white">
            {pendingRequestsCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Dossier(s) en cours de traitement
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('incidents')}
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:border-amber-300 dark:border-slate-800 dark:bg-[#11181F] dark:hover:border-amber-700"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Incidents ouverts
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-mono-tabular text-3xl font-bold text-slate-900 dark:text-white">
            {openIncidents.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Suivi maintenance · Campus Bouaké
          </p>
        </button>
      </div>

      {/* Admin Analytics Charts */}
      {isAdmin && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11181F] lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Occupation des salles & amphithéâtres
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Réservations actives et charge prévisionnelle par infrastructure
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('rooms')}
                className="text-xs font-semibold text-[#0B6E4F] hover:underline dark:text-emerald-400"
              >
                Gérer les salles
              </button>
            </div>
            <div className="space-y-3">
              {roomOccupancyStats.map((item) => (
                <div key={item.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {item.name}
                    </span>
                    <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                      {item.count} résa(s) · {item.pct}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#0B6E4F] to-emerald-500 transition-all"
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11181F] lg:col-span-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Incidents par domaine technique
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Répartition des tickets enregistrés sur le campus
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('incidents')}
                className="text-xs font-semibold text-[#0B6E4F] hover:underline dark:text-emerald-400"
              >
                Traiter
              </button>
            </div>
            <div className="space-y-3">
              {incidentCategoryStats.map((stat) => (
                <div key={stat.label} className="flex items-center justify-between gap-3 text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {stat.label}
                  </span>
                  <div className="flex flex-1 items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-amber-500"
                        style={{ width: `${Math.min(100, stat.count * 33)}%` }}
                      />
                    </div>
                    <span className="w-5 text-right font-mono-tabular font-bold text-slate-900 dark:text-white">
                      {stat.count}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('requests')}
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:text-indigo-300"
              >
                <FileCheck2 className="h-3.5 w-3.5" />
                <span>Dossiers Scolarité</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('map')}
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-emerald-50 px-3 text-xs font-semibold text-[#0B6E4F] hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>Carte Campus</span>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Lower Split: Announcements + Timetable & Reminders */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11181F] lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Dernières annonces officielles
            </h3>
            <button
              type="button"
              onClick={() => setActiveTab('announcements')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B6E4F] hover:underline dark:text-emerald-400"
            >
              <span>Tout voir</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {topAnnouncements.map((ann) => {
              const isRead = readIds.includes(ann.id);
              const isBookmarked = bookmarkedIds.includes(ann.id);
              return (
                <button
                  key={ann.id}
                  type="button"
                  onClick={() => setActiveTab('announcements')}
                  className="flex w-full items-start justify-between gap-4 py-3.5 text-left transition hover:bg-slate-50/70 dark:hover:bg-slate-900/40"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-[#0B6E4F] dark:text-emerald-400">
                        {getAnnouncementCategoryLabel(ann.category)}
                      </span>
                      <span>·</span>
                      <span>{formatRelativeTime(ann.publishedAt)}</span>
                      {ann.pinned && (
                        <>
                          <span>·</span>
                          <span className="font-semibold text-amber-700 dark:text-amber-400">À la une</span>
                        </>
                      )}
                    </div>
                    <p
                      className={`text-sm leading-snug ${
                        isRead
                          ? 'font-medium text-slate-700 dark:text-slate-300'
                          : 'font-semibold text-slate-900 dark:text-white'
                      }`}
                    >
                      {ann.title}
                    </p>
                  </div>
                  {isBookmarked && (
                    <Bookmark className="mt-1 h-4 w-4 shrink-0 fill-[#0B6E4F] text-[#0B6E4F] dark:fill-emerald-400 dark:text-emerald-400" />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11181F]">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Prochain rappel de salle
              </h3>
              <button
                type="button"
                onClick={triggerTestReminder}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B6E4F] hover:underline dark:text-emerald-400"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>Tester (3 s)</span>
              </button>
            </div>

            {nextReminder ? (
              <div className="space-y-2 rounded-xl bg-emerald-50/60 p-4 dark:bg-emerald-950/25">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {nextReminder.roomName}
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {nextReminder.status === 'confirmed' ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                    )}
                    {getBookingStatusLabel(nextReminder.status)}
                  </span>
                </div>
                <p className="font-mono-tabular text-xs font-medium text-slate-700 dark:text-slate-300">
                  {formatFrenchDay(nextReminder.dateIso)} · {nextReminder.timeSlot}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {nextReminder.building} · Notification 15 min avant
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Aucune réservation à venir. Réservez un créneau pour activer un rappel.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11181F]">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Emploi du temps ({studentFiliere})
              </h3>
              <button
                type="button"
                onClick={() => setActiveTab('schedule')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B6E4F] hover:underline dark:text-emerald-400"
              >
                <CalendarDays className="h-3.5 w-3.5" />
                <span>Semaine</span>
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {nextClasses.map((cls) => {
                const day = WEEK_DAYS.find((d) => d.dayOfWeek === cls.dayOfWeek)?.short ?? '';
                return (
                  <div key={cls.id} className="py-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-sky-700 dark:text-sky-400">
                        {cls.type} · {cls.courseCode}
                      </span>
                      <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                        {day} {cls.timeSlot}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                      {cls.courseTitle} ({cls.roomName})
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {showCardModal && currentUser && (
        <StudentCardModal user={currentUser} onClose={() => setShowCardModal(false)} />
      )}
    </div>
  );
};
