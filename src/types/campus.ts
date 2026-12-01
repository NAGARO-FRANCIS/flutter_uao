export type UserRole = 'student' | 'admin';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  group: string | null;
  matricule: string;
}

export type AnnouncementCategory =
  | 'examens'
  | 'cours'
  | 'vie-etudiante'
  | 'administration'
  | 'bibliotheque'
  | 'sport';

export interface Announcement {
  id: string;
  title: string;
  body: string;
  category: AnnouncementCategory;
  authorName: string;
  publishedAt: string; // ISO string
  pinned?: boolean;
}

export interface Room {
  id: string;
  name: string;
  building: string;
  capacity: number;
  equipment: string[];
}

export type SlotState = 'free' | 'taken' | 'mine' | 'pending' | 'unknown';

export interface Slot {
  timeSlot: string;
  state: SlotState;
  bookingId?: string;
  takenByLabel?: string;
}

export interface DaySlotsCache {
  roomId: string;
  dateIso: string; // YYYY-MM-DD
  slots: Slot[];
  updatedAt: string;
}

export type BookingStatus = 'confirmed' | 'pending' | 'cancelling' | 'conflict';

export interface Booking {
  localId: string;
  serverId?: string;
  userId: string;
  userName?: string;
  roomId: string;
  roomName: string;
  building: string;
  dateIso: string; // YYYY-MM-DD
  timeSlot: string; // e.g. "09:30–11:30"
  purpose: string;
  status: BookingStatus;
  conflictReason?: string;
  createdAt: string;
  updatedAt: string;
}

export type IncidentCategory =
  | 'electricite'
  | 'climatisation'
  | 'videoprojecteur'
  | 'reseau'
  | 'mobilier'
  | 'sanitaires'
  | 'securite'
  | 'autre';

export type IncidentSyncStatus = 'synced' | 'pending' | 'rejected';
export type IncidentServerStatus = 'open' | 'in_progress' | 'resolved';

export interface IncidentLocation {
  lat: number;
  lng: number;
  accuracyMeters: number;
  sourceLabel?: string;
}

export interface Incident {
  localId: string;
  serverId?: string;
  userId: string;
  authorName: string;
  category: IncidentCategory;
  description: string;
  locationLabel?: string;
  photoDataUrl?: string;
  photoSizeBytes?: number;
  coordinates?: IncidentLocation;
  syncStatus: IncidentSyncStatus;
  serverStatus: IncidentServerStatus;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export type TimetableCourseType = 'CM' | 'TD' | 'TP' | 'Examen';

export interface TimetableSession {
  id: string;
  filiere: string;
  dayOfWeek: 1 | 2 | 3 | 4 | 5 | 6; // 1 = Lundi ... 6 = Samedi
  timeSlot: string;
  courseCode: string;
  courseTitle: string;
  type: TimetableCourseType;
  professor: string;
  roomId: string;
  roomName: string;
}

export type AdminRequestType =
  | 'attestation'
  | 'releve'
  | 'convention'
  | 'carte'
  | 'justificatif';

export type AdminRequestStatus = 'submitted' | 'processing' | 'ready' | 'rejected';

export interface AdminRequest {
  localId: string;
  ticketNumber: string;
  userId: string;
  studentName: string;
  studentMatricule: string;
  studentGroup: string | null;
  type: AdminRequestType;
  motif: string;
  status: AdminRequestStatus;
  adminNote?: string;
  syncStatus: 'synced' | 'pending';
  createdAt: string;
  updatedAt: string;
}

export interface CampusBuilding {
  id: string;
  name: string;
  shortName: string;
  zone: 'Campus 1 · Principal' | 'Campus 2 · Sciences & Vie';
  hours: string;
  services: string[];
  description: string;
  roomIds: string[];
  accentColor: string;
  mapX: number;
  mapY: number;
  mapW: number;
  mapH: number;
}

export type PendingOpType =
  | 'create_booking'
  | 'cancel_booking'
  | 'create_incident'
  | 'create_request';

export interface PendingOperation {
  id: string;
  type: PendingOpType;
  targetLocalId: string;
  idempotencyKey: string;
  payloadSummary: string;
  createdAt: string;
  attempts: number;
  lastError?: string;
  simulateConflictOnSync?: boolean;
  simulateRejectOnSync?: boolean;
}

export interface ReminderItem {
  bookingLocalId: string;
  roomName: string;
  building: string;
  dateIso: string;
  timeSlot: string;
  triggerAtIso: string;
  status: 'confirmed' | 'pending';
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

export interface SessionEvent {
  id: string;
  timestamp: string;
  message: string;
  type: 'auth' | 'sync' | 'reminder' | 'network';
}

export type AppTab =
  | 'dashboard'
  | 'announcements'
  | 'schedule'
  | 'rooms'
  | 'requests'
  | 'incidents'
  | 'map'
  | 'profile';
