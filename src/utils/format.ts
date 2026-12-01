import {
  AdminRequestStatus,
  AdminRequestType,
  AnnouncementCategory,
  BookingStatus,
  IncidentCategory,
  IncidentServerStatus,
  IncidentSyncStatus,
  SlotState,
  TimetableCourseType,
} from '../types/campus';

/**
 * Normalise une chaîne pour la recherche insensible à la casse et aux accents
 * (conforme à la spécification F2).
 */
export function normalizeText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseIsoDate(dateIso: string): Date {
  const [y, m, d] = dateIso.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function isSundayIso(dateIso: string): boolean {
  return parseIsoDate(dateIso).getDay() === 0;
}

export function addDaysIso(dateIso: string, days: number): string {
  const date = parseIsoDate(dateIso);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

export function formatFrenchDay(dateIso: string): string {
  const date = parseIsoDate(dateIso);
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function formatFrenchLongDate(dateIso: string): string {
  const date = parseIsoDate(dateIso);
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatFrenchDateTime(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatRelativeTime(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "À l'instant";
  if (mins < 60) return `Il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Hier';
  if (days < 7) return `Il y a ${days} j`;
  return formatFrenchDateTime(isoString);
}

export function formatKilobytes(bytes: number): string {
  return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export const ANNOUNCEMENT_CATEGORIES: { id: AnnouncementCategory; label: string }[] = [
  { id: 'examens', label: 'Examens' },
  { id: 'cours', label: 'Cours' },
  { id: 'vie-etudiante', label: 'Vie étudiante' },
  { id: 'administration', label: 'Administration' },
  { id: 'bibliotheque', label: 'Bibliothèque' },
  { id: 'sport', label: 'Sport' },
];

export function getAnnouncementCategoryLabel(category: AnnouncementCategory): string {
  return ANNOUNCEMENT_CATEGORIES.find((c) => c.id === category)?.label ?? category;
}

export const DAILY_SLOTS = [
  '07:30–09:30',
  '09:30–11:30',
  '11:30–13:30',
  '13:30–15:30',
  '15:30–17:30',
] as const;

export const BOOKING_HORIZON_DAYS = 30;

export function getSlotStateLabel(state: SlotState): string {
  switch (state) {
    case 'free':
      return 'Libre';
    case 'taken':
      return 'Pris';
    case 'mine':
      return 'Réservé par moi';
    case 'pending':
      return 'En attente';
    case 'unknown':
      return 'Disponibilité inconnue';
  }
}

export function getBookingStatusLabel(status: BookingStatus): string {
  switch (status) {
    case 'confirmed':
      return 'Confirmée';
    case 'pending':
      return 'En attente';
    case 'cancelling':
      return 'Annulation en cours';
    case 'conflict':
      return 'En conflit';
  }
}

export const INCIDENT_CATEGORIES: { id: IncidentCategory; label: string }[] = [
  { id: 'electricite', label: 'Électricité' },
  { id: 'climatisation', label: 'Climatisation' },
  { id: 'videoprojecteur', label: 'Vidéoprojecteur' },
  { id: 'reseau', label: 'Réseau / Wi-Fi' },
  { id: 'mobilier', label: 'Mobilier' },
  { id: 'sanitaires', label: 'Sanitaires' },
  { id: 'securite', label: 'Sécurité' },
  { id: 'autre', label: 'Autre' },
];

export function getIncidentCategoryLabel(category: IncidentCategory): string {
  return INCIDENT_CATEGORIES.find((c) => c.id === category)?.label ?? category;
}

export function getIncidentDisplayStatus(
  syncStatus: IncidentSyncStatus,
  serverStatus: IncidentServerStatus
): string {
  if (syncStatus === 'pending') return "En attente d'envoi";
  if (syncStatus === 'rejected') return 'Refusé';
  switch (serverStatus) {
    case 'open':
      return 'Ouvert';
    case 'in_progress':
      return 'En cours';
    case 'resolved':
      return 'Résolu';
  }
}

export const WEEK_DAYS: { dayOfWeek: 1 | 2 | 3 | 4 | 5 | 6; label: string; short: string }[] = [
  { dayOfWeek: 1, label: 'Lundi', short: 'Lun' },
  { dayOfWeek: 2, label: 'Mardi', short: 'Mar' },
  { dayOfWeek: 3, label: 'Mercredi', short: 'Mer' },
  { dayOfWeek: 4, label: 'Jeudi', short: 'Jeu' },
  { dayOfWeek: 5, label: 'Vendredi', short: 'Ven' },
  { dayOfWeek: 6, label: 'Samedi', short: 'Sam' },
];

export const COURSE_TYPES: TimetableCourseType[] = ['CM', 'TD', 'TP', 'Examen'];

export const ADMIN_REQUEST_TYPES: { id: AdminRequestType; label: string; delayLabel: string }[] = [
  { id: 'attestation', label: 'Attestation de scolarité', delayLabel: '24–48 h' },
  { id: 'releve', label: 'Relevé de notes officiel', delayLabel: '48–72 h' },
  { id: 'convention', label: 'Convention de stage', delayLabel: '48 h' },
  { id: 'carte', label: 'Renouvellement carte étudiant', delayLabel: '3–5 jours' },
  { id: 'justificatif', label: "Justificatif d'absence / examen", delayLabel: '24 h' },
];

export function getAdminRequestTypeLabel(type: AdminRequestType): string {
  return ADMIN_REQUEST_TYPES.find((t) => t.id === type)?.label ?? type;
}

export function getAdminRequestStatusLabel(status: AdminRequestStatus): string {
  switch (status) {
    case 'submitted':
      return 'Soumise';
    case 'processing':
      return 'En traitement';
    case 'ready':
      return 'Prête au retrait';
    case 'rejected':
      return 'Refusée';
  }
}

export function computeSlotStartDate(dateIso: string, timeSlot: string): Date {
  const [startPart] = timeSlot.split('–');
  const [hours, minutes] = startPart.split(':').map(Number);
  const date = parseIsoDate(dateIso);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

export function computeReminderTriggerIso(dateIso: string, timeSlot: string): string {
  const start = computeSlotStartDate(dateIso, timeSlot);
  start.setMinutes(start.getMinutes() - 15);
  return start.toISOString();
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const lines = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
