import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdminRequest,
  AdminRequestStatus,
  AdminRequestType,
  Announcement,
  AnnouncementCategory,
  AppTab,
  Booking,
  DaySlotsCache,
  Incident,
  IncidentCategory,
  IncidentLocation,
  IncidentServerStatus,
  PendingOperation,
  ReminderItem,
  Room,
  SessionEvent,
  Slot,
  TimetableCourseType,
  TimetableSession,
  ToastMessage,
  User,
} from '../types/campus';
import {
  createInitialBookings,
  createInitialIncidents,
  DEMO_ACCOUNTS,
  getBaselineServerTakenSlots,
  getNextOpenDateIso,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_REQUESTS,
  INITIAL_ROOMS,
  INITIAL_TIMETABLE,
} from '../data/seedData';
import {
  computeReminderTriggerIso,
  DAILY_SLOTS,
  generateUuid,
  isSundayIso,
} from '../utils/format';

const STORAGE_KEY = 'campus_uao_state_v2';

interface RegisteredUserRecord {
  user: User;
  password: string;
}

interface PersistedState {
  theme: 'light' | 'dark';
  currentUser: User | null;
  accessToken: string | null;
  tokenExpiresAt: number | null;
  registeredUsers: RegisteredUserRecord[];
  announcements: Announcement[];
  cachedAnnouncements: Announcement[];
  bookmarkedAnnouncementIds: string[];
  readAnnouncementIds: string[];
  rooms: Room[];
  cachedSlots: Record<string, DaySlotsCache>;
  serverForcedTaken: Record<string, string>; // key: `${roomId}::${dateIso}::${timeSlot}` -> label
  bookings: Booking[];
  incidents: Incident[];
  timetable: TimetableSession[];
  adminRequests: AdminRequest[];
  pendingOperations: PendingOperation[];
  offlineMode: boolean;
  chaosMode: boolean;
  notificationsEnabled: boolean;
  hasSeenNotifPrompt: boolean;
  sessionEvents: SessionEvent[];
}

function buildDefaultState(): PersistedState {
  return {
    theme: 'light',
    currentUser: DEMO_ACCOUNTS[0].user,
    accessToken: 'uao_jwt_' + generateUuid().slice(0, 12),
    tokenExpiresAt: Date.now() + 3600 * 1000,
    registeredUsers: DEMO_ACCOUNTS.map((a) => ({ user: a.user, password: a.password })),
    announcements: INITIAL_ANNOUNCEMENTS,
    cachedAnnouncements: INITIAL_ANNOUNCEMENTS,
    bookmarkedAnnouncementIds: ['ann-01'],
    readAnnouncementIds: ['ann-03', 'ann-07'],
    rooms: INITIAL_ROOMS,
    cachedSlots: {},
    serverForcedTaken: {},
    bookings: createInitialBookings(),
    incidents: createInitialIncidents(),
    timetable: INITIAL_TIMETABLE,
    adminRequests: INITIAL_REQUESTS,
    pendingOperations: [],
    offlineMode: false,
    chaosMode: false,
    notificationsEnabled: false,
    hasSeenNotifPrompt: false,
    sessionEvents: [
      {
        id: generateUuid(),
        timestamp: new Date().toISOString(),
        message: 'Session CampusUAO initialisée (Bouaké · M2-INFO)',
        type: 'auth',
      },
    ],
  };
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildDefaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const defaults = buildDefaultState();
    return {
      ...defaults,
      ...parsed,
      registeredUsers: parsed.registeredUsers?.length ? parsed.registeredUsers : defaults.registeredUsers,
      rooms: parsed.rooms?.length ? parsed.rooms : defaults.rooms,
      announcements: parsed.announcements?.length ? parsed.announcements : defaults.announcements,
      cachedAnnouncements: parsed.cachedAnnouncements?.length
        ? parsed.cachedAnnouncements
        : defaults.cachedAnnouncements,
      timetable: parsed.timetable?.length ? parsed.timetable : defaults.timetable,
      adminRequests: parsed.adminRequests?.length ? parsed.adminRequests : defaults.adminRequests,
    };
  } catch {
    return buildDefaultState();
  }
}

export interface CreateIncidentPayload {
  category: IncidentCategory;
  description: string;
  locationLabel?: string;
  photoDataUrl?: string;
  photoSizeBytes?: number;
  coordinates?: IncidentLocation;
  simulateRejectOnSync?: boolean;
}

export interface CreateBookingPayload {
  room: Room;
  dateIso: string;
  timeSlot: string;
  purpose: string;
  simulateConflictOnSync?: boolean;
}

interface CampusContextValue {
  // Navigation & Theme
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  deepLinkRoom: { roomId: string; dateIso: string } | null;
  clearDeepLinkRoom: () => void;
  navigateToRoomDate: (roomId: string, dateIso: string) => void;

  // Auth & Session
  currentUser: User | null;
  accessToken: string | null;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  register: (payload: {
    email: string;
    password: string;
    fullName: string;
    group: string | null;
  }) => { ok: boolean; error?: string };
  logout: () => void;
  simulateTokenExpiration: () => void;

  // Network & Sync Simulator
  offlineMode: boolean;
  setOfflineMode: (value: boolean) => void;
  chaosMode: boolean;
  setChaosMode: (value: boolean) => void;
  isSyncing: boolean;
  pendingOperations: PendingOperation[];
  syncPendingOperations: () => Promise<void>;
  simulateExternalConflictForPending: (bookingLocalId: string) => void;
  sessionEvents: SessionEvent[];
  resetDemoWorkspace: () => void;

  // Announcements
  announcements: Announcement[];
  announcementsFromCache: boolean;
  announcementsError: string | null;
  refreshAnnouncements: () => Promise<void>;
  bookmarkedIds: string[];
  readIds: string[];
  toggleBookmark: (id: string) => void;
  markAsRead: (id: string, read?: boolean) => void;
  publishAnnouncement: (payload: {
    title: string;
    body: string;
    category: AnnouncementCategory;
    pinned?: boolean;
  }) => void;

  // Rooms & Bookings
  rooms: Room[];
  bookings: Booking[];
  getSlotsForRoomDate: (roomId: string, dateIso: string) => {
    slots: Slot[];
    fromCache: boolean;
    hasCache: boolean;
  };
  refreshSlotsForRoomDate: (roomId: string, dateIso: string) => Promise<{ ok: boolean; error?: string }>;
  createBooking: (payload: CreateBookingPayload) => Promise<{ ok: boolean; booking?: Booking; error?: string }>;
  cancelBooking: (bookingLocalId: string) => Promise<void>;
  dismissConflictBooking: (bookingLocalId: string) => void;

  // Incidents
  incidents: Incident[];
  createIncident: (payload: CreateIncidentPayload) => Promise<{ ok: boolean; incident?: Incident }>;
  removeRejectedIncident: (localId: string) => void;
  updateIncidentServerStatus: (localId: string, nextStatus: IncidentServerStatus) => void;

  // Timetable & Admin Requests
  timetable: TimetableSession[];
  addTimetableSession: (payload: {
    filiere: string;
    dayOfWeek: 1 | 2 | 3 | 4 | 5 | 6;
    timeSlot: string;
    courseCode: string;
    courseTitle: string;
    type: TimetableCourseType;
    professor: string;
    roomId: string;
  }) => void;
  adminRequests: AdminRequest[];
  createAdminRequest: (payload: { type: AdminRequestType; motif: string }) => Promise<void>;
  updateAdminRequestStatus: (
    localId: string,
    status: AdminRequestStatus,
    adminNote?: string
  ) => void;

  // Reminders & Toasts
  reminders: ReminderItem[];
  notificationsEnabled: boolean;
  hasSeenNotifPrompt: boolean;
  requestBrowserNotifications: () => Promise<boolean>;
  dismissNotifPrompt: () => void;
  triggerTestReminder: () => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
}

const CampusContext = createContext<CampusContextValue | null>(null);

export const CampusProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [deepLinkRoom, setDeepLinkRoom] = useState<{ roomId: string; dateIso: string } | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [announcementsError, setAnnouncementsError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const syncLockRef = useRef(false);
  const stateRef = useRef<PersistedState>(state);
  stateRef.current = state;

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  // Persist state in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors if very large images are tested
    }
  }, [state]);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = generateUuid();
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 5200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const appendEvent = useCallback((message: string, type: SessionEvent['type']) => {
    setState((prev) => ({
      ...prev,
      sessionEvents: [
        { id: generateUuid(), timestamp: new Date().toISOString(), message, type },
        ...prev.sessionEvents.slice(0, 29),
      ],
    }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  }, []);

  const navigateToRoomDate = useCallback((roomId: string, dateIso: string) => {
    setDeepLinkRoom({ roomId, dateIso });
    setActiveTab('rooms');
  }, []);

  const clearDeepLinkRoom = useCallback(() => {
    setDeepLinkRoom(null);
  }, []);

  const ensureValidTokenOrRefresh = useCallback((): boolean => {
    if (!state.tokenExpiresAt) return true;
    if (Date.now() > state.tokenExpiresAt) {
      const nextToken = 'uao_jwt_' + generateUuid().slice(0, 12);
      setState((prev) => ({
        ...prev,
        accessToken: nextToken,
        tokenExpiresAt: Date.now() + 3600 * 1000,
        sessionEvents: [
          {
            id: generateUuid(),
            timestamp: new Date().toISOString(),
            message: 'Jeton expiré (401 TOKEN_EXPIRED) — renouvellement silencieux réussi.',
            type: 'auth',
          },
          ...prev.sessionEvents.slice(0, 29),
        ],
      }));
    }
    return true;
  }, [state.tokenExpiresAt]);

  const simulateTokenExpiration = useCallback(() => {
    const newToken = 'uao_jwt_' + generateUuid().slice(0, 12);
    setState((prev) => ({
      ...prev,
      accessToken: newToken,
      tokenExpiresAt: Date.now() + 3600 * 1000,
      sessionEvents: [
        {
          id: generateUuid(),
          timestamp: new Date().toISOString(),
          message: `401 TOKEN_EXPIRED intercepté → nouveau jeton ${newToken.slice(0, 14)}… émis sans déconnexion.`,
          type: 'auth',
        },
        ...prev.sessionEvents.slice(0, 29),
      ],
    }));
    pushToast({
      title: 'Jeton renouvelé silencieusement',
      description: 'Le refresh token a prolongé votre session sans interrompre votre travail.',
      tone: 'info',
    });
  }, [pushToast]);

  const login = useCallback(
    (email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase();
      const found = state.registeredUsers.find(
        (rec) => rec.user.email.toLowerCase() === cleanEmail && rec.password === password
      );
      if (!found) {
        return { ok: false, error: 'Email ou mot de passe incorrect.' };
      }
      setState((prev) => ({
        ...prev,
        currentUser: found.user,
        accessToken: 'uao_jwt_' + generateUuid().slice(0, 12),
        tokenExpiresAt: Date.now() + 3600 * 1000,
        sessionEvents: [
          {
            id: generateUuid(),
            timestamp: new Date().toISOString(),
            message: `Connexion réussie : ${found.user.fullName} (${found.user.role}).`,
            type: 'auth',
          },
          ...prev.sessionEvents.slice(0, 29),
        ],
      }));
      setActiveTab('dashboard');
      return { ok: true };
    },
    [state.registeredUsers]
  );

  const register = useCallback(
    (payload: { email: string; password: string; fullName: string; group: string | null }) => {
      const cleanEmail = payload.email.trim().toLowerCase();
      const exists = state.registeredUsers.some(
        (rec) => rec.user.email.toLowerCase() === cleanEmail
      );
      if (exists) {
        return { ok: false, error: 'Un compte existe déjà avec cette adresse email.' };
      }
      const suffix = String(Math.floor(1000 + Math.random() * 9000));
      const newUser: User = {
        id: 'usr-' + generateUuid().slice(0, 8),
        email: cleanEmail,
        fullName: payload.fullName.trim(),
        role: 'student',
        group: payload.group?.trim() || null,
        matricule: `UAO-2026-ETU-${suffix}`,
      };
      setState((prev) => ({
        ...prev,
        currentUser: newUser,
        accessToken: 'uao_jwt_' + generateUuid().slice(0, 12),
        tokenExpiresAt: Date.now() + 3600 * 1000,
        registeredUsers: [...prev.registeredUsers, { user: newUser, password: payload.password }],
        sessionEvents: [
          {
            id: generateUuid(),
            timestamp: new Date().toISOString(),
            message: `Nouveau compte créé : ${newUser.fullName}.`,
            type: 'auth',
          },
          ...prev.sessionEvents.slice(0, 29),
        ],
      }));
      setActiveTab('dashboard');
      return { ok: true };
    },
    [state.registeredUsers]
  );

  const logout = useCallback(() => {
    setState((prev) => ({
      ...prev,
      currentUser: null,
      accessToken: null,
      tokenExpiresAt: null,
      pendingOperations: [],
      bookings: prev.bookings.filter((b) => b.status === 'confirmed'),
      incidents: prev.incidents.filter((i) => i.syncStatus === 'synced'),
      sessionEvents: [
        {
          id: generateUuid(),
          timestamp: new Date().toISOString(),
          message: 'Déconnexion effectuée et cache de file d’attente nettoyé.',
          type: 'auth',
        },
        ...prev.sessionEvents.slice(0, 29),
      ],
    }));
  }, []);

  // Build live slots for any room + date
  const buildLiveSlotsForRoomDate = useCallback(
    (roomId: string, dateIso: string, snapshot: PersistedState): Slot[] => {
      if (isSundayIso(dateIso)) return [];
      const baseline = getBaselineServerTakenSlots(roomId, dateIso);
      const userId = snapshot.currentUser?.id;

      return DAILY_SLOTS.map((timeSlot) => {
        const key = `${roomId}::${dateIso}::${timeSlot}`;
        const forcedTaken = snapshot.serverForcedTaken[key];

        // Check active user/other bookings
        const myBooking = snapshot.bookings.find(
          (b) =>
            b.roomId === roomId &&
            b.dateIso === dateIso &&
            b.timeSlot === timeSlot &&
            b.userId === userId &&
            b.status !== 'conflict'
        );

        if (myBooking) {
          if (myBooking.status === 'pending') {
            return { timeSlot, state: 'pending', bookingId: myBooking.localId };
          }
          if (myBooking.status === 'confirmed' || myBooking.status === 'cancelling') {
            return { timeSlot, state: 'mine', bookingId: myBooking.localId };
          }
        }

        const otherBooking = snapshot.bookings.find(
          (b) =>
            b.roomId === roomId &&
            b.dateIso === dateIso &&
            b.timeSlot === timeSlot &&
            b.userId !== userId &&
            b.status === 'confirmed'
        );

        if (forcedTaken) {
          return { timeSlot, state: 'taken', takenByLabel: forcedTaken };
        }
        if (otherBooking) {
          return { timeSlot, state: 'taken', takenByLabel: 'Réservé (groupe étudiant)' };
        }
        if (baseline[timeSlot]) {
          return { timeSlot, state: 'taken', takenByLabel: baseline[timeSlot] };
        }
        return { timeSlot, state: 'free' };
      });
    },
    []
  );

  const getSlotsForRoomDate = useCallback(
    (roomId: string, dateIso: string) => {
      if (isSundayIso(dateIso)) {
        return { slots: [], fromCache: false, hasCache: true };
      }

      const cacheKey = `${roomId}::${dateIso}`;
      const cached = state.cachedSlots[cacheKey];

      if (state.offlineMode) {
        if (cached) {
          // Overlay any local pending / cancelling changes onto cached slots
          const overlayed = cached.slots.map((slot) => {
            const pendingOrMine = state.bookings.find(
              (b) =>
                b.roomId === roomId &&
                b.dateIso === dateIso &&
                b.timeSlot === slot.timeSlot &&
                b.userId === state.currentUser?.id &&
                b.status !== 'conflict'
            );
            if (pendingOrMine?.status === 'pending') {
              return { ...slot, state: 'pending' as const, bookingId: pendingOrMine.localId };
            }
            if (pendingOrMine?.status === 'cancelling') {
              return { ...slot, state: 'free' as const, bookingId: undefined };
            }
            return slot;
          });
          return { slots: overlayed, fromCache: true, hasCache: true };
        }

        // Offline with no cache for that date -> "Disponibilité inconnue" (bookable!)
        const unknownSlots: Slot[] = DAILY_SLOTS.map((timeSlot) => {
          const pending = state.bookings.find(
            (b) =>
              b.roomId === roomId &&
              b.dateIso === dateIso &&
              b.timeSlot === timeSlot &&
              b.userId === state.currentUser?.id &&
              b.status === 'pending'
          );
          if (pending) {
            return { timeSlot, state: 'pending', bookingId: pending.localId };
          }
          return { timeSlot, state: 'unknown' };
        });
        return { slots: unknownSlots, fromCache: true, hasCache: false };
      }

      const liveSlots = buildLiveSlotsForRoomDate(roomId, dateIso, state);
      return { slots: liveSlots, fromCache: false, hasCache: true };
    },
    [buildLiveSlotsForRoomDate, state]
  );

  const refreshSlotsForRoomDate = useCallback(
    async (roomId: string, dateIso: string) => {
      if (state.offlineMode) {
        return { ok: false, error: 'Mode hors ligne actif.' };
      }
      if (state.chaosMode) {
        await new Promise((r) => setTimeout(r, 450));
        return { ok: false, error: 'Serveur momentanément indisponible (HTTP 503). Réessayez.' };
      }
      ensureValidTokenOrRefresh();
      await new Promise((r) => setTimeout(r, 180));
      setState((prev) => {
        const live = buildLiveSlotsForRoomDate(roomId, dateIso, prev);
        const cacheKey = `${roomId}::${dateIso}`;
        return {
          ...prev,
          cachedSlots: {
            ...prev.cachedSlots,
            [cacheKey]: {
              roomId,
              dateIso,
              slots: live,
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
      return { ok: true };
    },
    [buildLiveSlotsForRoomDate, ensureValidTokenOrRefresh, state.chaosMode, state.offlineMode]
  );

  // Cache today's slots on startup when online so offline demo immediately shows realistic cache vs uncached future dates
  useEffect(() => {
    if (state.offlineMode) return;
    const todayOpen = getNextOpenDateIso(0);
    setState((prev) => {
      const nextCache = { ...prev.cachedSlots };
      let changed = false;
      for (const room of prev.rooms.slice(0, 2)) {
        const key = `${room.id}::${todayOpen}`;
        if (!nextCache[key]) {
          nextCache[key] = {
            roomId: room.id,
            dateIso: todayOpen,
            slots: buildLiveSlotsForRoomDate(room.id, todayOpen, prev),
            updatedAt: new Date().toISOString(),
          };
          changed = true;
        }
      }
      return changed ? { ...prev, cachedSlots: nextCache } : prev;
    });
  }, [buildLiveSlotsForRoomDate, state.offlineMode]);

  const refreshAnnouncements = useCallback(async () => {
    if (state.offlineMode) {
      setAnnouncementsError(null);
      return;
    }
    if (state.chaosMode) {
      await new Promise((r) => setTimeout(r, 500));
      setAnnouncementsError("Impossible de joindre le serveur CampusUAO (erreur réseau simulée).");
      return;
    }
    ensureValidTokenOrRefresh();
    setAnnouncementsError(null);
    await new Promise((r) => setTimeout(r, 220));
    setState((prev) => ({
      ...prev,
      cachedAnnouncements: prev.announcements,
    }));
  }, [ensureValidTokenOrRefresh, state.chaosMode, state.offlineMode]);

  const toggleBookmark = useCallback((id: string) => {
    setState((prev) => {
      const exists = prev.bookmarkedAnnouncementIds.includes(id);
      return {
        ...prev,
        bookmarkedAnnouncementIds: exists
          ? prev.bookmarkedAnnouncementIds.filter((item) => item !== id)
          : [...prev.bookmarkedAnnouncementIds, id],
      };
    });
  }, []);

  const markAsRead = useCallback((id: string, read = true) => {
    setState((prev) => {
      const exists = prev.readAnnouncementIds.includes(id);
      if (read && exists) return prev;
      if (!read && !exists) return prev;
      return {
        ...prev,
        readAnnouncementIds: read
          ? [...prev.readAnnouncementIds, id]
          : prev.readAnnouncementIds.filter((item) => item !== id),
      };
    });
  }, []);

  const publishAnnouncement = useCallback(
    (payload: { title: string; body: string; category: AnnouncementCategory; pinned?: boolean }) => {
      const newAnnouncement: Announcement = {
        id: 'ann-' + generateUuid().slice(0, 8),
        title: payload.title.trim(),
        body: payload.body.trim(),
        category: payload.category,
        authorName: state.currentUser?.fullName ?? 'Administration UAO',
        publishedAt: new Date().toISOString(),
        pinned: Boolean(payload.pinned),
      };
      setState((prev) => ({
        ...prev,
        announcements: [newAnnouncement, ...prev.announcements],
        cachedAnnouncements: [newAnnouncement, ...prev.cachedAnnouncements],
      }));
      pushToast({
        title: 'Annonce publiée',
        description: newAnnouncement.title,
        tone: 'success',
      });
    },
    [pushToast, state.currentUser?.fullName]
  );

  // SyncService FIFO sequential processor (Séances 3 & 4)
  const syncPendingOperations = useCallback(async () => {
    if (syncLockRef.current) return;
    if (state.offlineMode) return;
    if (state.pendingOperations.length === 0) return;

    syncLockRef.current = true;
    setIsSyncing(true);
    ensureValidTokenOrRefresh();

    let syncedCount = 0;
    let conflictCount = 0;
    let rejectedCount = 0;
    let stoppedByError = false;

    // Work sequentially over snapshot queue
    const workingQueue = [...stateRef.current.pendingOperations];

    for (let index = 0; index < workingQueue.length; index++) {
      const op = workingQueue[index];
      await new Promise((r) => setTimeout(r, 320));

      const snapshot = stateRef.current;
      if (snapshot.offlineMode) {
        stoppedByError = true;
        break;
      }

      if (snapshot.chaosMode) {
        const failedOpId = op.id;
        setState((prev) => ({
          ...prev,
          pendingOperations: prev.pendingOperations.map((item) =>
            item.id === failedOpId
              ? {
                  ...item,
                  attempts: item.attempts + 1,
                  lastError: 'HTTP 503 : perturbation réseau simulée',
                }
              : item
          ),
        }));
        stoppedByError = true;
        break;
      }

      if (op.type === 'create_booking') {
        const target = snapshot.bookings.find((b) => b.localId === op.targetLocalId);
        if (!target) {
          setState((prev) => ({
            ...prev,
            pendingOperations: prev.pendingOperations.filter((p) => p.id !== op.id),
          }));
          continue;
        }

        const slotKey = `${target.roomId}::${target.dateIso}::${target.timeSlot}`;
        const baseline = getBaselineServerTakenSlots(target.roomId, target.dateIso);
        const alreadyConfirmedByOther = snapshot.bookings.some(
          (b) =>
            b.localId !== target.localId &&
            b.roomId === target.roomId &&
            b.dateIso === target.dateIso &&
            b.timeSlot === target.timeSlot &&
            b.status === 'confirmed'
        );

        const hasConflict =
          Boolean(op.simulateConflictOnSync) ||
          Boolean(snapshot.serverForcedTaken[slotKey]) ||
          Boolean(baseline[target.timeSlot]) ||
          alreadyConfirmedByOther;

        const conflictReason =
          'Créneau déjà réservé par un autre groupe pendant votre absence du réseau (409 Conflict).';

        setState((prev) => ({
          ...prev,
          bookings: prev.bookings.map((b) =>
            b.localId === target.localId
              ? hasConflict
                ? {
                    ...b,
                    status: 'conflict',
                    conflictReason,
                    updatedAt: new Date().toISOString(),
                  }
                : {
                    ...b,
                    status: 'confirmed',
                    serverId: 'srv-bkg-' + generateUuid().slice(0, 6),
                    updatedAt: new Date().toISOString(),
                  }
              : b
          ),
          pendingOperations: prev.pendingOperations.filter((p) => p.id !== op.id),
          sessionEvents: [
            {
              id: generateUuid(),
              timestamp: new Date().toISOString(),
              message: hasConflict
                ? `409 Conflict détecté pour ${target.roomName} (${target.timeSlot}) — Idempotency-Key ${op.idempotencyKey.slice(0, 8)}…`
                : `Réservation synchronisée : ${target.roomName} (${target.timeSlot}).`,
              type: 'sync',
            },
            ...prev.sessionEvents.slice(0, 29),
          ],
        }));

        if (hasConflict) conflictCount += 1;
        else syncedCount += 1;
      } else if (op.type === 'cancel_booking') {
        setState((prev) => ({
          ...prev,
          bookings: prev.bookings.filter((b) => b.localId !== op.targetLocalId),
          pendingOperations: prev.pendingOperations.filter((p) => p.id !== op.id),
          sessionEvents: [
            {
              id: generateUuid(),
              timestamp: new Date().toISOString(),
              message: `Annulation synchronisée (${op.payloadSummary}).`,
              type: 'sync',
            },
            ...prev.sessionEvents.slice(0, 29),
          ],
        }));
        syncedCount += 1;
      } else if (op.type === 'create_incident') {
        const target = snapshot.incidents.find((i) => i.localId === op.targetLocalId);
        if (!target) {
          setState((prev) => ({
            ...prev,
            pendingOperations: prev.pendingOperations.filter((p) => p.id !== op.id),
          }));
          continue;
        }

        const isRejected =
          Boolean(op.simulateRejectOnSync) ||
          Boolean(target.photoSizeBytes && target.photoSizeBytes > 500 * 1024);

        setState((prev) => ({
          ...prev,
          incidents: prev.incidents.map((inc) =>
            inc.localId === target.localId
              ? isRejected
                ? {
                    ...inc,
                    syncStatus: 'rejected',
                    rejectionReason: 'Photo ou contenu refusé par le serveur (HTTP 422 / 413).',
                    updatedAt: new Date().toISOString(),
                  }
                : {
                    ...inc,
                    syncStatus: 'synced',
                    serverId: 'srv-inc-' + generateUuid().slice(0, 6),
                    serverStatus: 'open',
                    updatedAt: new Date().toISOString(),
                  }
              : inc
          ),
          pendingOperations: prev.pendingOperations.filter((p) => p.id !== op.id),
          sessionEvents: [
            {
              id: generateUuid(),
              timestamp: new Date().toISOString(),
              message: isRejected
                ? `Signalement refusé lors de la synchronisation (${target.category}).`
                : `Signalement envoyé au service technique (${op.payloadSummary}).`,
              type: 'sync',
            },
            ...prev.sessionEvents.slice(0, 29),
          ],
        }));

        if (isRejected) rejectedCount += 1;
        else syncedCount += 1;
      } else if (op.type === 'create_request') {
        setState((prev) => ({
          ...prev,
          adminRequests: prev.adminRequests.map((req) =>
            req.localId === op.targetLocalId
              ? { ...req, syncStatus: 'synced', updatedAt: new Date().toISOString() }
              : req
          ),
          pendingOperations: prev.pendingOperations.filter((p) => p.id !== op.id),
          sessionEvents: [
            {
              id: generateUuid(),
              timestamp: new Date().toISOString(),
              message: `Demande scolarité transmise (${op.payloadSummary}).`,
              type: 'sync',
            },
            ...prev.sessionEvents.slice(0, 29),
          ],
        }));
        syncedCount += 1;
      }
    }

    syncLockRef.current = false;
    setIsSyncing(false);

    if (stoppedByError) {
      pushToast({
        title: 'Synchronisation interrompue',
        description: 'Perturbation réseau détectée. La file FIFO reprendra automatiquement.',
        tone: 'warning',
      });
    } else if (conflictCount > 0 || rejectedCount > 0) {
      pushToast({
        title: 'Synchronisation avec action requise',
        description: `${syncedCount} envoyée(s), ${conflictCount} conflit(s), ${rejectedCount} refusée(s).`,
        tone: 'warning',
      });
    } else if (syncedCount > 0) {
      pushToast({
        title: 'Synchronisation terminée',
        description: `${syncedCount} opération(s) confirmée(s) par le serveur CampusUAO.`,
        tone: 'success',
      });
    }
  }, [ensureValidTokenOrRefresh, pushToast, state.offlineMode, state.pendingOperations]);

  const setOfflineMode = useCallback(
    (value: boolean) => {
      setState((prev) => ({
        ...prev,
        offlineMode: value,
        sessionEvents: [
          {
            id: generateUuid(),
            timestamp: new Date().toISOString(),
            message: value
              ? 'Mode hors ligne (avion) activé — les actions sont mises en file FIFO.'
              : 'Connexion réseau rétablie.',
            type: 'network',
          },
          ...prev.sessionEvents.slice(0, 29),
        ],
      }));
    },
    []
  );

  // Trigger automatic sync when returning online
  useEffect(() => {
    if (!state.offlineMode && state.pendingOperations.length > 0 && !state.chaosMode) {
      const timer = window.setTimeout(() => {
        void syncPendingOperations();
      }, 400);
      return () => window.clearTimeout(timer);
    }
  }, [state.offlineMode, state.chaosMode, state.pendingOperations.length, syncPendingOperations]);

  const setChaosMode = useCallback((value: boolean) => {
    setState((prev) => ({
      ...prev,
      chaosMode: value,
      sessionEvents: [
        {
          id: generateUuid(),
          timestamp: new Date().toISOString(),
          message: value
            ? 'Mode perturbations réseau activé (erreurs 503 simulées).'
            : 'Mode perturbations désactivé.',
          type: 'network',
        },
        ...prev.sessionEvents.slice(0, 29),
      ],
    }));
  }, []);

  const simulateExternalConflictForPending = useCallback(
    (bookingLocalId: string) => {
      setState((prev) => {
        const target = prev.bookings.find((b) => b.localId === bookingLocalId);
        if (!target) return prev;
        const slotKey = `${target.roomId}::${target.dateIso}::${target.timeSlot}`;
        return {
          ...prev,
          serverForcedTaken: {
            ...prev.serverForcedTaken,
            [slotKey]: 'Réservé par un tiers (simulation 409)',
          },
          pendingOperations: prev.pendingOperations.map((op) =>
            op.targetLocalId === bookingLocalId ? { ...op, simulateConflictOnSync: true } : op
          ),
          sessionEvents: [
            {
              id: generateUuid(),
              timestamp: new Date().toISOString(),
              message: `Conflit 409 armé côté serveur sur ${target.roomName} (${target.timeSlot}). Repassez en ligne pour observer la résolution.`,
              type: 'sync',
            },
            ...prev.sessionEvents.slice(0, 29),
          ],
        };
      });
      pushToast({
        title: 'Conflit serveur simulé (409)',
        description: 'Désactivez le mode hors ligne pour tester la détection de conflit.',
        tone: 'info',
      });
    },
    [pushToast]
  );

  const createBooking = useCallback(
    async (payload: CreateBookingPayload) => {
      if (!state.currentUser) {
        return { ok: false, error: 'Veuillez vous connecter.' };
      }
      if (isSundayIso(payload.dateIso)) {
        return { ok: false, error: 'Les salles sont fermées le dimanche.' };
      }

      const localId = 'bkg-' + generateUuid().slice(0, 8);
      const idempotencyKey = generateUuid();
      const now = new Date().toISOString();

      // Immediate online path when online & not chaos
      if (!state.offlineMode && !state.chaosMode) {
        ensureValidTokenOrRefresh();
        await new Promise((r) => setTimeout(r, 240));

        const slotKey = `${payload.room.id}::${payload.dateIso}::${payload.timeSlot}`;
        const baseline = getBaselineServerTakenSlots(payload.room.id, payload.dateIso);
        const alreadyBooked = state.bookings.some(
          (b) =>
            b.roomId === payload.room.id &&
            b.dateIso === payload.dateIso &&
            b.timeSlot === payload.timeSlot &&
            b.status === 'confirmed'
        );

        if (
          payload.simulateConflictOnSync ||
          state.serverForcedTaken[slotKey] ||
          baseline[payload.timeSlot] ||
          alreadyBooked
        ) {
          return {
            ok: false,
            error: 'Ce créneau vient d’être pris (409 Conflict). Choisissez un autre créneau.',
          };
        }

        const confirmedBooking: Booking = {
          localId,
          serverId: 'srv-bkg-' + generateUuid().slice(0, 6),
          userId: state.currentUser.id,
          userName: state.currentUser.fullName,
          roomId: payload.room.id,
          roomName: payload.room.name,
          building: payload.room.building,
          dateIso: payload.dateIso,
          timeSlot: payload.timeSlot,
          purpose: payload.purpose.trim() || 'Séance de travail',
          status: 'confirmed',
          createdAt: now,
          updatedAt: now,
        };

        setState((prev) => ({
          ...prev,
          bookings: [confirmedBooking, ...prev.bookings],
          sessionEvents: [
            {
              id: generateUuid(),
              timestamp: now,
              message: `Réservation confirmée : ${confirmedBooking.roomName} · ${confirmedBooking.timeSlot} (Idempotency-Key ${idempotencyKey.slice(0, 8)}…).`,
              type: 'sync',
            },
            ...prev.sessionEvents.slice(0, 29),
          ],
        }));

        pushToast({
          title: 'Réservation confirmée',
          description: `${confirmedBooking.roomName} · ${confirmedBooking.timeSlot}`,
          tone: 'success',
        });

        return { ok: true, booking: confirmedBooking };
      }

      // Offline or Chaos -> Optimistic local save + FIFO queue
      const pendingBooking: Booking = {
        localId,
        userId: state.currentUser.id,
        userName: state.currentUser.fullName,
        roomId: payload.room.id,
        roomName: payload.room.name,
        building: payload.room.building,
        dateIso: payload.dateIso,
        timeSlot: payload.timeSlot,
        purpose: payload.purpose.trim() || 'Séance de travail',
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      };

      const pendingOp: PendingOperation = {
        id: 'op-' + generateUuid().slice(0, 8),
        type: 'create_booking',
        targetLocalId: localId,
        idempotencyKey,
        payloadSummary: `${payload.room.name} (${payload.dateIso} ${payload.timeSlot})`,
        createdAt: now,
        attempts: 0,
        simulateConflictOnSync: payload.simulateConflictOnSync,
      };

      setState((prev) => ({
        ...prev,
        bookings: [pendingBooking, ...prev.bookings],
        pendingOperations: [...prev.pendingOperations, pendingOp],
        sessionEvents: [
          {
            id: generateUuid(),
            timestamp: now,
            message: `Réservation mise en file FIFO (En attente) : ${pendingOp.payloadSummary}.`,
            type: 'sync',
          },
          ...prev.sessionEvents.slice(0, 29),
        ],
      }));

      pushToast({
        title: 'Réservation enregistrée localement',
        description: "Elle sera envoyée dès le retour du réseau (statut En attente).",
        tone: 'info',
      });

      return { ok: true, booking: pendingBooking };
    },
    [ensureValidTokenOrRefresh, pushToast, state.bookings, state.chaosMode, state.currentUser, state.offlineMode, state.serverForcedTaken]
  );

  const cancelBooking = useCallback(
    async (bookingLocalId: string) => {
      const target = state.bookings.find((b) => b.localId === bookingLocalId);
      if (!target) return;

      // Case 1: Pending locally (not yet sent to server) -> remove creation op & booking immediately
      if (target.status === 'pending') {
        setState((prev) => ({
          ...prev,
          bookings: prev.bookings.filter((b) => b.localId !== bookingLocalId),
          pendingOperations: prev.pendingOperations.filter((op) => op.targetLocalId !== bookingLocalId),
        }));
        pushToast({
          title: 'Réservation annulée',
          description: 'L’opération en attente a été retirée de la file.',
          tone: 'info',
        });
        return;
      }

      // Case 2: Conflict -> clean removal
      if (target.status === 'conflict') {
        setState((prev) => ({
          ...prev,
          bookings: prev.bookings.filter((b) => b.localId !== bookingLocalId),
        }));
        return;
      }

      // Case 3: Confirmed booking while online
      if (!state.offlineMode && !state.chaosMode) {
        ensureValidTokenOrRefresh();
        await new Promise((r) => setTimeout(r, 180));
        setState((prev) => ({
          ...prev,
          bookings: prev.bookings.filter((b) => b.localId !== bookingLocalId),
          sessionEvents: [
            {
              id: generateUuid(),
              timestamp: new Date().toISOString(),
              message: `Réservation annulée : ${target.roomName} (${target.timeSlot}).`,
              type: 'sync',
            },
            ...prev.sessionEvents.slice(0, 29),
          ],
        }));
        pushToast({
          title: 'Réservation annulée',
          description: `${target.roomName} · ${target.timeSlot} est de nouveau libre.`,
          tone: 'info',
        });
        return;
      }

      // Case 4: Confirmed booking while offline -> "Annulation en cours" + queue DELETE op
      const now = new Date().toISOString();
      const cancelOp: PendingOperation = {
        id: 'op-' + generateUuid().slice(0, 8),
        type: 'cancel_booking',
        targetLocalId: bookingLocalId,
        idempotencyKey: generateUuid(),
        payloadSummary: `Annulation ${target.roomName} (${target.timeSlot})`,
        createdAt: now,
        attempts: 0,
      };

      setState((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.localId === bookingLocalId ? { ...b, status: 'cancelling', updatedAt: now } : b
        ),
        pendingOperations: [...prev.pendingOperations, cancelOp],
      }));

      pushToast({
        title: 'Annulation en cours',
        description: "L'annulation sera transmise au serveur dès le retour du réseau.",
        tone: 'info',
      });
    },
    [ensureValidTokenOrRefresh, pushToast, state.bookings, state.chaosMode, state.offlineMode]
  );

  const dismissConflictBooking = useCallback((bookingLocalId: string) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.filter((b) => b.localId !== bookingLocalId),
    }));
  }, []);

  const createIncident = useCallback(
    async (payload: CreateIncidentPayload) => {
      if (!state.currentUser) return { ok: false };
      const localId = 'inc-' + generateUuid().slice(0, 8);
      const now = new Date().toISOString();
      const idempotencyKey = generateUuid();

      if (!state.offlineMode && !state.chaosMode) {
        ensureValidTokenOrRefresh();
        await new Promise((r) => setTimeout(r, 250));

        if (payload.simulateRejectOnSync) {
          const rejected: Incident = {
            localId,
            userId: state.currentUser.id,
            authorName: state.currentUser.fullName,
            category: payload.category,
            description: payload.description.trim(),
            locationLabel: payload.locationLabel?.trim() || undefined,
            photoDataUrl: payload.photoDataUrl,
            photoSizeBytes: payload.photoSizeBytes,
            coordinates: payload.coordinates,
            syncStatus: 'rejected',
            serverStatus: 'open',
            rejectionReason: 'Rejet serveur simulé (HTTP 422).',
            createdAt: now,
            updatedAt: now,
          };
          setState((prev) => ({
            ...prev,
            incidents: [rejected, ...prev.incidents],
          }));
          pushToast({
            title: 'Signalement refusé',
            description: 'Le serveur a renvoyé une erreur 422 (simulation).',
            tone: 'error',
          });
          return { ok: true, incident: rejected };
        }

        const synced: Incident = {
          localId,
          serverId: 'srv-inc-' + generateUuid().slice(0, 6),
          userId: state.currentUser.id,
          authorName: state.currentUser.fullName,
          category: payload.category,
          description: payload.description.trim(),
          locationLabel: payload.locationLabel?.trim() || undefined,
          photoDataUrl: payload.photoDataUrl,
          photoSizeBytes: payload.photoSizeBytes,
          coordinates: payload.coordinates,
          syncStatus: 'synced',
          serverStatus: 'open',
          createdAt: now,
          updatedAt: now,
        };
        setState((prev) => ({
          ...prev,
          incidents: [synced, ...prev.incidents],
          sessionEvents: [
            {
              id: generateUuid(),
              timestamp: now,
              message: `Signalement transmis (${synced.category}).`,
              type: 'sync',
            },
            ...prev.sessionEvents.slice(0, 29),
          ],
        }));
        pushToast({
          title: 'Signalement enregistré',
          description: 'Le service technique du campus a reçu votre ticket.',
          tone: 'success',
        });
        return { ok: true, incident: synced };
      }

      // Offline -> queue FIFO
      const pendingIncident: Incident = {
        localId,
        userId: state.currentUser.id,
        authorName: state.currentUser.fullName,
        category: payload.category,
        description: payload.description.trim(),
        locationLabel: payload.locationLabel?.trim() || undefined,
        photoDataUrl: payload.photoDataUrl,
        photoSizeBytes: payload.photoSizeBytes,
        coordinates: payload.coordinates,
        syncStatus: 'pending',
        serverStatus: 'open',
        createdAt: now,
        updatedAt: now,
      };

      const op: PendingOperation = {
        id: 'op-' + generateUuid().slice(0, 8),
        type: 'create_incident',
        targetLocalId: localId,
        idempotencyKey,
        payloadSummary: `Incident ${payload.category}`,
        createdAt: now,
        attempts: 0,
        simulateRejectOnSync: payload.simulateRejectOnSync,
      };

      setState((prev) => ({
        ...prev,
        incidents: [pendingIncident, ...prev.incidents],
        pendingOperations: [...prev.pendingOperations, op],
      }));

      pushToast({
        title: 'Signalement enregistré hors ligne',
        description: "Il sera envoyé automatiquement au retour du réseau.",
        tone: 'info',
      });

      return { ok: true, incident: pendingIncident };
    },
    [ensureValidTokenOrRefresh, pushToast, state.chaosMode, state.currentUser, state.offlineMode]
  );

  const removeRejectedIncident = useCallback((localId: string) => {
    setState((prev) => ({
      ...prev,
      incidents: prev.incidents.filter((i) => i.localId !== localId),
    }));
  }, []);

  const updateIncidentServerStatus = useCallback(
    (localId: string, nextStatus: IncidentServerStatus) => {
      setState((prev) => ({
        ...prev,
        incidents: prev.incidents.map((inc) =>
          inc.localId === localId
            ? { ...inc, serverStatus: nextStatus, updatedAt: new Date().toISOString() }
            : inc
        ),
      }));
      pushToast({
        title: 'Statut mis à jour',
        description: 'Le suivi technique du signalement a été actualisé.',
        tone: 'success',
      });
    },
    [pushToast]
  );

  const addTimetableSession = useCallback(
    (payload: {
      filiere: string;
      dayOfWeek: 1 | 2 | 3 | 4 | 5 | 6;
      timeSlot: string;
      courseCode: string;
      courseTitle: string;
      type: TimetableCourseType;
      professor: string;
      roomId: string;
    }) => {
      const room = state.rooms.find((r) => r.id === payload.roomId) ?? state.rooms[0];
      const next: TimetableSession = {
        id: 'tt-' + generateUuid().slice(0, 8),
        filiere: payload.filiere,
        dayOfWeek: payload.dayOfWeek,
        timeSlot: payload.timeSlot,
        courseCode: payload.courseCode.trim().toUpperCase(),
        courseTitle: payload.courseTitle.trim(),
        type: payload.type,
        professor: payload.professor.trim(),
        roomId: room.id,
        roomName: room.name,
      };
      setState((prev) => ({
        ...prev,
        timetable: [...prev.timetable, next],
      }));
      pushToast({
        title: 'Séance ajoutée au planning',
        description: `${next.courseCode} · ${next.courseTitle} (${next.roomName})`,
        tone: 'success',
      });
    },
    [pushToast, state.rooms]
  );

  const createAdminRequest = useCallback(
    async (payload: { type: AdminRequestType; motif: string }) => {
      if (!state.currentUser) return;
      const localId = 'req-' + generateUuid().slice(0, 8);
      const now = new Date().toISOString();
      const ticketNumber = `DOC-2026-${String(Math.floor(170 + Math.random() * 820))}`;
      const isOffline = state.offlineMode || state.chaosMode;

      const reqItem: AdminRequest = {
        localId,
        ticketNumber,
        userId: state.currentUser.id,
        studentName: state.currentUser.fullName,
        studentMatricule: state.currentUser.matricule ?? 'UAO-2026-ETU',
        studentGroup: state.currentUser.group,
        type: payload.type,
        motif: payload.motif.trim(),
        status: 'submitted',
        syncStatus: isOffline ? 'pending' : 'synced',
        createdAt: now,
        updatedAt: now,
      };

      if (isOffline) {
        const op: PendingOperation = {
          id: 'op-' + generateUuid().slice(0, 8),
          type: 'create_request',
          targetLocalId: localId,
          idempotencyKey: generateUuid(),
          payloadSummary: `Guichet ${ticketNumber}`,
          createdAt: now,
          attempts: 0,
        };
        setState((prev) => ({
          ...prev,
          adminRequests: [reqItem, ...prev.adminRequests],
          pendingOperations: [...prev.pendingOperations, op],
        }));
        pushToast({
          title: 'Demande enregistrée hors ligne',
          description: `Ticket ${ticketNumber} mis en file d’attente.`,
          tone: 'info',
        });
      } else {
        setState((prev) => ({
          ...prev,
          adminRequests: [reqItem, ...prev.adminRequests],
        }));
        pushToast({
          title: 'Demande transmise à la Scolarité',
          description: `Ticket ${ticketNumber} enregistré.`,
          tone: 'success',
        });
      }
    },
    [pushToast, state.chaosMode, state.currentUser, state.offlineMode]
  );

  const updateAdminRequestStatus = useCallback(
    (localId: string, status: AdminRequestStatus, adminNote?: string) => {
      setState((prev) => ({
        ...prev,
        adminRequests: prev.adminRequests.map((req) =>
          req.localId === localId
            ? {
                ...req,
                status,
                adminNote: adminNote !== undefined ? adminNote : req.adminNote,
                updatedAt: new Date().toISOString(),
              }
            : req
        ),
      }));
      pushToast({
        title: 'Dossier administratif mis à jour',
        description: 'L’étudiant voit désormais l’avancement en temps réel.',
        tone: 'success',
      });
    },
    [pushToast]
  );

  // ReminderService computation (F5)
  const reminders: ReminderItem[] = useMemo(() => {
    if (!state.currentUser) return [];
    return state.bookings
      .filter(
        (b) =>
          b.userId === state.currentUser?.id &&
          (b.status === 'confirmed' || b.status === 'pending')
      )
      .map((b) => ({
        bookingLocalId: b.localId,
        roomName: b.roomName,
        building: b.building,
        dateIso: b.dateIso,
        timeSlot: b.timeSlot,
        triggerAtIso: computeReminderTriggerIso(b.dateIso, b.timeSlot),
        status: b.status as 'confirmed' | 'pending',
      }))
      .sort((a, b) => a.triggerAtIso.localeCompare(b.triggerAtIso));
  }, [state.bookings, state.currentUser]);

  const requestBrowserNotifications = useCallback(async () => {
    let granted = false;
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (window.Notification.permission === 'granted') {
        granted = true;
      } else if (window.Notification.permission !== 'denied') {
        const res = await window.Notification.requestPermission();
        granted = res === 'granted';
      }
    }
    setState((prev) => ({
      ...prev,
      notificationsEnabled: true,
      hasSeenNotifPrompt: true,
    }));
    pushToast({
      title: granted ? 'Notifications activées' : 'Rappels CampusUAO activés',
      description: granted
        ? 'Vous recevrez un rappel 15 minutes avant chaque séance.'
        : 'Les rappels apparaîtront dans l’interface (notifications navigateur restreintes).',
      tone: 'success',
    });
    return granted;
  }, [pushToast]);

  const dismissNotifPrompt = useCallback(() => {
    setState((prev) => ({ ...prev, hasSeenNotifPrompt: true }));
  }, []);

  const triggerTestReminder = useCallback(() => {
    pushToast({
      title: 'Rappel programmé dans 3 secondes',
      description: 'Simulation du service de rappel local (15 min avant séance).',
      tone: 'info',
    });

    window.setTimeout(() => {
      const next = reminders[0];
      const title = next
        ? `Rappel · ${next.roomName}`
        : 'Rappel · Laboratoire informatique 1';
      const body = next
        ? `Votre séance (${next.timeSlot}) commence dans 15 minutes (${next.building}).`
        : 'Votre séance réservée commence dans 15 minutes au Pôle Sciences & Tech.';

      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        window.Notification.permission === 'granted'
      ) {
        new window.Notification(title, { body });
      }

      pushToast({
        title,
        description: body,
        tone: 'success',
      });
      appendEvent(`Rappel déclenché : ${title}`, 'reminder');
    }, 3000);
  }, [appendEvent, pushToast, reminders]);

  const resetDemoWorkspace = useCallback(() => {
    const fresh = buildDefaultState();
    setState({ ...fresh, theme: state.theme });
    pushToast({
      title: 'Données de démonstration réinitialisées',
      description: 'Annonces, salles, réservations et file de synchronisation remis à zéro.',
      tone: 'info',
    });
  }, [pushToast, state.theme]);

  const visibleAnnouncements = state.offlineMode
    ? state.cachedAnnouncements
    : state.announcements;

  const value: CampusContextValue = {
    activeTab,
    setActiveTab,
    theme: state.theme,
    toggleTheme,
    deepLinkRoom,
    clearDeepLinkRoom,
    navigateToRoomDate,
    currentUser: state.currentUser,
    accessToken: state.accessToken,
    login,
    register,
    logout,
    simulateTokenExpiration,
    offlineMode: state.offlineMode,
    setOfflineMode,
    chaosMode: state.chaosMode,
    setChaosMode,
    isSyncing,
    pendingOperations: state.pendingOperations,
    syncPendingOperations,
    simulateExternalConflictForPending,
    sessionEvents: state.sessionEvents,
    resetDemoWorkspace,
    announcements: visibleAnnouncements,
    announcementsFromCache: state.offlineMode,
    announcementsError,
    refreshAnnouncements,
    bookmarkedIds: state.bookmarkedAnnouncementIds,
    readIds: state.readAnnouncementIds,
    toggleBookmark,
    markAsRead,
    publishAnnouncement,
    rooms: state.rooms,
    bookings: state.bookings,
    getSlotsForRoomDate,
    refreshSlotsForRoomDate,
    createBooking,
    cancelBooking,
    dismissConflictBooking,
    incidents: state.incidents,
    createIncident,
    removeRejectedIncident,
    updateIncidentServerStatus,
    timetable: state.timetable,
    addTimetableSession,
    adminRequests: state.adminRequests,
    createAdminRequest,
    updateAdminRequestStatus,
    reminders,
    notificationsEnabled: state.notificationsEnabled,
    hasSeenNotifPrompt: state.hasSeenNotifPrompt,
    requestBrowserNotifications,
    dismissNotifPrompt,
    triggerTestReminder,
    toasts,
    dismissToast,
    pushToast,
  };

  return <CampusContext.Provider value={value}>{children}</CampusContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export function useCampus(): CampusContextValue {
  const ctx = useContext(CampusContext);
  if (!ctx) throw new Error('useCampus must be used within CampusProvider');
  return ctx;
}
