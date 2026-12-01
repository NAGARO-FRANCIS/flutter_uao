import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Building2,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  HelpCircle,
  Lock,
  RefreshCw,
  Search,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { Booking, Room, Slot } from '../types/campus';
import {
  addDaysIso,
  BOOKING_HORIZON_DAYS,
  formatFrenchDay,
  formatFrenchLongDate,
  getBookingStatusLabel,
  getSlotStateLabel,
  isSundayIso,
  toIsoDate,
} from '../utils/format';
import { downloadBookingIcs } from '../utils/ics';

export const RoomsAndBookingsView: React.FC = () => {
  const {
    currentUser,
    rooms,
    bookings,
    offlineMode,
    getSlotsForRoomDate,
    refreshSlotsForRoomDate,
    createBooking,
    cancelBooking,
    dismissConflictBooking,
    simulateExternalConflictForPending,
    deepLinkRoom,
    clearDeepLinkRoom,
    hasSeenNotifPrompt,
    notificationsEnabled,
    requestBrowserNotifications,
    dismissNotifPrompt,
  } = useCampus();

  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  const maxDateIso = useMemo(() => addDaysIso(todayIso, BOOKING_HORIZON_DAYS), [todayIso]);

  const [subView, setSubView] = useState<'rooms' | 'bookings'>('rooms');
  const [selectedRoomId, setSelectedRoomId] = useState<string>(rooms[0]?.id ?? '');
  const [selectedDateIso, setSelectedDateIso] = useState<string>(todayIso);
  const [roomSearch, setRoomSearch] = useState('');
  const [minCapacity, setMinCapacity] = useState<number>(0);

  const [isRefreshingSlots, setIsRefreshingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);

  // Booking confirmation modal
  const [slotModal, setSlotModal] = useState<{ room: Room; slot: Slot } | null>(null);
  const [purposeInput, setPurposeInput] = useState('');
  const [simulateConflict, setSimulateConflict] = useState(false);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [showNotifBanner, setShowNotifBanner] = useState(false);

  // Handle deep link from "Choisir un autre créneau"
  useEffect(() => {
    if (deepLinkRoom) {
      setSelectedRoomId(deepLinkRoom.roomId);
      setSelectedDateIso(deepLinkRoom.dateIso);
      setSubView('rooms');
      clearDeepLinkRoom();
    }
  }, [clearDeepLinkRoom, deepLinkRoom]);

  const filteredRooms = useMemo(() => {
    const q = roomSearch.trim().toLowerCase();
    return rooms.filter((r) => {
      if (r.capacity < minCapacity) return false;
      if (q) {
        const hay = `${r.name} ${r.building} ${r.equipment.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [minCapacity, roomSearch, rooms]);

  const selectedRoom = useMemo(
    () => rooms.find((r) => r.id === selectedRoomId) ?? filteredRooms[0] ?? rooms[0],
    [filteredRooms, rooms, selectedRoomId]
  );

  const dateRibbon = useMemo(() => {
    const days: string[] = [];
    for (let i = 0; i <= 13; i++) {
      days.push(addDaysIso(todayIso, i));
    }
    return days;
  }, [todayIso]);

  const isSunday = isSundayIso(selectedDateIso);
  const slotResult = selectedRoom
    ? getSlotsForRoomDate(selectedRoom.id, selectedDateIso)
    : { slots: [], fromCache: false, hasCache: false };

  const myBookings = useMemo(
    () =>
      currentUser?.role === 'admin'
        ? bookings
        : bookings.filter((b) => b.userId === currentUser?.id),
    [bookings, currentUser?.id, currentUser?.role]
  );

  const handleRefreshSlots = async () => {
    if (!selectedRoom || isSunday) return;
    setIsRefreshingSlots(true);
    setSlotsError(null);
    const res = await refreshSlotsForRoomDate(selectedRoom.id, selectedDateIso);
    if (!res.ok) setSlotsError(res.error ?? 'Impossible de charger les créneaux.');
    setIsRefreshingSlots(false);
  };

  const openBookModal = (slot: Slot) => {
    if (!selectedRoom) return;
    if (slot.state !== 'free' && slot.state !== 'unknown') return;
    setPurposeInput('');
    setSimulateConflict(false);
    setBookingError(null);
    setSlotModal({ room: selectedRoom, slot });
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotModal) return;
    setBookingSubmitting(true);
    setBookingError(null);
    const res = await createBooking({
      room: slotModal.room,
      dateIso: selectedDateIso,
      timeSlot: slotModal.slot.timeSlot,
      purpose: purposeInput,
      simulateConflictOnSync: simulateConflict,
    });
    setBookingSubmitting(false);

    if (!res.ok) {
      setBookingError(res.error ?? 'Réservation impossible.');
      return;
    }

    setSlotModal(null);
    if (!hasSeenNotifPrompt && !notificationsEnabled) {
      setShowNotifBanner(true);
    }
  };

  const renderSlotStyle = (slot: Slot) => {
    switch (slot.state) {
      case 'free':
        return 'border-emerald-200 bg-emerald-50/60 hover:border-[#0B6E4F] hover:bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:hover:border-emerald-500';
      case 'mine':
        return 'border-[#0B6E4F] bg-emerald-100/60 dark:border-emerald-600 dark:bg-emerald-950/50';
      case 'pending':
        return 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30';
      case 'unknown':
        return 'border-dashed border-slate-300 bg-slate-50/80 hover:border-[#0B6E4F] dark:border-slate-700 dark:bg-slate-900/60 dark:hover:border-emerald-500';
      case 'taken':
        return 'border-slate-200 bg-slate-100/80 opacity-75 dark:border-slate-800 dark:bg-slate-900/40';
    }
  };

  const renderBookingStatus = (booking: Booking) => {
    switch (booking.status) {
      case 'confirmed':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {getBookingStatusLabel(booking.status)}
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
            <Clock className="h-3.5 w-3.5" />
            {getBookingStatusLabel(booking.status)}
          </span>
        );
      case 'cancelling':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            {getBookingStatusLabel(booking.status)}
          </span>
        );
      case 'conflict':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400">
            <AlertTriangle className="h-3.5 w-3.5" />
            {getBookingStatusLabel(booking.status)}
          </span>
        );
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Salles & Réservations
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Réservation jusqu’à 30 jours à l’avance (fermé le dimanche)
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#111922]">
          <button
            type="button"
            onClick={() => setSubView('rooms')}
            className={`h-10 whitespace-nowrap rounded-lg px-4 text-xs font-semibold transition sm:text-sm ${
              subView === 'rooms'
                ? 'bg-[#0B6E4F] text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            Salles ({rooms.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView('bookings')}
            className={`h-10 whitespace-nowrap rounded-lg px-4 text-xs font-semibold transition sm:text-sm ${
              subView === 'bookings'
                ? 'bg-[#0B6E4F] text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            Mes réservations (<span className="font-mono-tabular">{myBookings.length}</span>)
          </button>
        </div>
      </div>

      {showNotifBanner && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Bell className="mt-0.5 h-5 w-5 shrink-0 text-[#0B6E4F] dark:text-emerald-400" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Recevoir un rappel 15 minutes avant votre séance ?
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                CampusUAO peut vous prévenir localement pour chacune de vos réservations confirmées ou en attente.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                dismissNotifPrompt();
                setShowNotifBanner(false);
              }}
              className="h-9 rounded-lg px-3 text-xs font-medium text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Plus tard
            </button>
            <button
              type="button"
              onClick={async () => {
                await requestBrowserNotifications();
                setShowNotifBanner(false);
              }}
              className="h-9 rounded-lg bg-[#0B6E4F] px-3.5 text-xs font-semibold text-white hover:bg-[#08553D]"
            >
              Activer les rappels
            </button>
          </div>
        </div>
      )}

      {subView === 'rooms' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111922]">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={roomSearch}
                  onChange={(e) => setRoomSearch(e.target.value)}
                  placeholder="Filtrer par salle ou équipement..."
                  className="h-10 w-full rounded-xl border border-slate-300 bg-slate-50/50 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-[#0B6E4F] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'Toutes', min: 0 },
                  { label: '30+ places', min: 30 },
                  { label: '40+ places', min: 40 },
                  { label: '200+ places', min: 200 },
                ].map((opt) => (
                  <button
                    key={opt.min}
                    type="button"
                    onClick={() => setMinCapacity(opt.min)}
                    className={`h-8 rounded-lg px-2.5 text-xs font-semibold transition ${
                      minCapacity === opt.min
                        ? 'bg-[#0B6E4F] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              {filteredRooms.map((room) => {
                const isSelected = selectedRoom?.id === room.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => setSelectedRoomId(room.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      isSelected
                        ? 'border-[#0B6E4F] bg-emerald-50/40 dark:border-emerald-500 dark:bg-emerald-950/25'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#111922] dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                          {room.name}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <Building2 className="h-3.5 w-3.5" />
                          <span>{room.building}</span>
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 font-mono-tabular text-xs font-semibold text-slate-700 dark:text-slate-300">
                        <Users className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-emerald-400" />
                        {room.capacity}
                      </span>
                    </div>
                    <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-400">
                      {room.equipment.join(' · ')}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 lg:col-span-7">
            {selectedRoom && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111922]">
                <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {selectedRoom.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {selectedRoom.building} · <span className="font-mono-tabular">{selectedRoom.capacity}</span> places
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={selectedDateIso}
                      min={todayIso}
                      max={maxDateIso}
                      onChange={(e) => e.target.value && setSelectedDateIso(e.target.value)}
                      aria-label="Choisir une date jusqu'à 30 jours"
                      className="h-10 rounded-xl border border-slate-300 bg-white px-3 font-mono-tabular text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={handleRefreshSlots}
                      disabled={isRefreshingSlots || offlineMode || isSunday}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${isRefreshingSlots ? 'animate-spin' : ''}`} />
                      <span>Actualiser</span>
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
                  {dateRibbon.map((d) => {
                    const sunday = isSundayIso(d);
                    const active = d === selectedDateIso;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setSelectedDateIso(d)}
                        className={`flex shrink-0 flex-col items-center rounded-xl border px-3 py-2 text-xs transition ${
                          active
                            ? 'border-[#0B6E4F] bg-[#0B6E4F] text-white'
                            : sunday
                            ? 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-500'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        <span className="whitespace-nowrap font-medium capitalize">
                          {formatFrenchDay(d)}
                        </span>
                        {sunday && <span className="text-[10px]">Fermé</span>}
                      </button>
                    );
                  })}
                </div>

                <p className="mt-3 text-xs font-medium capitalize text-slate-500 dark:text-slate-400">
                  {formatFrenchLongDate(selectedDateIso)}
                </p>

                {offlineMode && !isSunday && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                    <WifiOff className="h-4 w-4 shrink-0" />
                    <span>
                      {slotResult.hasCache
                        ? 'Hors ligne : créneaux issus du cache local.'
                        : 'Hors ligne sans cache pour cette date : disponibilité inconnue (réservation possible, vérifiée à la reconnexion).'}
                    </span>
                  </div>
                )}

                {slotsError && (
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
                    <span>{slotsError}</span>
                    <button
                      type="button"
                      onClick={handleRefreshSlots}
                      className="rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white"
                    >
                      Réessayer
                    </button>
                  </div>
                )}

                {isSunday ? (
                  <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-6 text-center dark:border-slate-800 dark:bg-slate-900/50">
                    <Lock className="mx-auto h-6 w-6 text-slate-400" />
                    <p className="mt-2 font-display text-sm font-semibold text-slate-800 dark:text-slate-200">
                      Les salles sont fermées le dimanche.
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Sélectionnez un jour ouvré du lundi au samedi pour consulter les créneaux.
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    {slotResult.slots.map((slot) => {
                      const canBook = slot.state === 'free' || slot.state === 'unknown';
                      return (
                        <div
                          key={slot.timeSlot}
                          className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition sm:flex-row sm:items-center ${renderSlotStyle(slot)}`}
                        >
                          <div>
                            <p className="font-mono-tabular text-sm font-bold text-slate-900 dark:text-white">
                              {slot.timeSlot}
                            </p>
                            <div className="mt-0.5 flex items-center gap-1.5 text-xs">
                              {slot.state === 'free' && (
                                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                  {getSlotStateLabel(slot.state)}
                                </span>
                              )}
                              {slot.state === 'mine' && (
                                <span className="font-semibold text-[#0B6E4F] dark:text-emerald-400">
                                  {getSlotStateLabel(slot.state)}
                                </span>
                              )}
                              {slot.state === 'pending' && (
                                <span className="font-semibold text-amber-700 dark:text-amber-400">
                                  {getSlotStateLabel(slot.state)} (envoi au retour du réseau)
                                </span>
                              )}
                              {slot.state === 'unknown' && (
                                <span className="inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                                  <HelpCircle className="h-3.5 w-3.5" />
                                  {getSlotStateLabel(slot.state)}
                                </span>
                              )}
                              {slot.state === 'taken' && (
                                <span className="text-slate-500 dark:text-slate-400">
                                  {getSlotStateLabel(slot.state)}
                                  {slot.takenByLabel ? ` · ${slot.takenByLabel}` : ''}
                                </span>
                              )}
                            </div>
                          </div>

                          {canBook && (
                            <button
                              type="button"
                              onClick={() => openBookModal(slot)}
                              className="inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-xl bg-[#0B6E4F] px-4 text-xs font-semibold text-white transition hover:bg-[#08553D]"
                            >
                              {slot.state === 'unknown' ? 'Réserver hors ligne' : 'Réserver ce créneau'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {myBookings.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-[#111922]">
              <Calendar className="mx-auto h-7 w-7 text-slate-400" />
              <p className="mt-2 font-display text-base font-semibold text-slate-900 dark:text-white">
                Aucune réservation pour le moment
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Parcourez les amphithéâtres et laboratoires pour réserver un créneau.
              </p>
              <button
                type="button"
                onClick={() => setSubView('rooms')}
                className="mt-4 inline-flex h-10 items-center rounded-xl bg-[#0B6E4F] px-4 text-sm font-semibold text-white hover:bg-[#08553D]"
              >
                Voir les salles
              </button>
            </div>
          ) : (
            myBookings.map((booking) => (
              <div
                key={booking.localId}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111922]"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {booking.roomName}
                      </h3>
                      <span>·</span>
                      {renderBookingStatus(booking)}
                    </div>
                    <p className="font-mono-tabular text-xs font-medium text-slate-600 dark:text-slate-300">
                      {formatFrenchLongDate(booking.dateIso)} · {booking.timeSlot}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {booking.building} · {booking.purpose}
                      {booking.userName ? ` · Par ${booking.userName}` : ''}
                    </p>
                    {booking.status === 'conflict' && booking.conflictReason && (
                      <p className="mt-2 text-xs font-medium text-rose-700 dark:text-rose-300">
                        {booking.conflictReason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {booking.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => downloadBookingIcs(booking)}
                        className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <CalendarPlus className="h-4 w-4 text-[#0B6E4F] dark:text-emerald-400" />
                        <span>Ajouter (.ics)</span>
                      </button>
                    )}

                    {booking.status === 'pending' && offlineMode && (
                      <button
                        type="button"
                        onClick={() => simulateExternalConflictForPending(booking.localId)}
                        className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>Simuler conflit 409</span>
                      </button>
                    )}

                    {booking.status === 'conflict' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            dismissConflictBooking(booking.localId);
                            setSelectedRoomId(booking.roomId);
                            setSelectedDateIso(booking.dateIso);
                            setSubView('rooms');
                          }}
                          className="inline-flex h-10 items-center whitespace-nowrap rounded-xl bg-[#0B6E4F] px-3.5 text-xs font-semibold text-white hover:bg-[#08553D]"
                        >
                          Choisir un autre créneau
                        </button>
                        <button
                          type="button"
                          onClick={() => dismissConflictBooking(booking.localId)}
                          className="inline-flex h-10 items-center whitespace-nowrap rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                        >
                          Retirer
                        </button>
                      </>
                    ) : (
                      booking.status !== 'cancelling' && (
                        <button
                          type="button"
                          onClick={() => cancelBooking(booking.localId)}
                          className="inline-flex h-10 items-center whitespace-nowrap rounded-xl border border-rose-200 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-300 dark:hover:bg-rose-950/30"
                        >
                          Annuler
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {slotModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-slot-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#111922]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="book-slot-title" className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Confirmer la réservation
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {slotModal.room.name} · <span className="font-mono-tabular">{slotModal.slot.timeSlot}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSlotModal(null)}
                aria-label="Fermer"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmBooking} className="mt-4 space-y-4">
              <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                <p className="font-medium capitalize">{formatFrenchLongDate(selectedDateIso)}</p>
                <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                  {offlineMode
                    ? 'Hors ligne : la réservation sera placée en file FIFO (statut En attente).'
                    : 'Un rappel automatique sera programmé 15 minutes avant le début.'}
                </p>
              </div>

              <div>
                <label
                  htmlFor="booking-purpose"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Motif / Groupe (optionnel)
                </label>
                <input
                  id="booking-purpose"
                  type="text"
                  value={purposeInput}
                  onChange={(e) => setPurposeInput(e.target.value)}
                  placeholder="Ex. Révision M2-INFO ou répétition soutenance"
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-[#0B6E4F] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              {offlineMode && (
                <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 text-xs text-slate-700 dark:border-slate-800 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={simulateConflict}
                    onChange={(e) => setSimulateConflict(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded accent-[#0B6E4F]"
                  />
                  <span>
                    <strong className="font-semibold">Scénario soutenance :</strong> simuler la prise de ce créneau par un tiers (409 Conflict) lors de la resynchronisation.
                  </span>
                </label>
              )}

              {bookingError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{bookingError}</p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSlotModal(null)}
                  className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={bookingSubmitting}
                  className="h-10 rounded-xl bg-[#0B6E4F] px-4 text-sm font-semibold text-white hover:bg-[#08553D] disabled:opacity-60"
                >
                  {bookingSubmitting ? 'Enregistrement...' : 'Confirmer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
