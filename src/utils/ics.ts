import { Booking, TimetableSession } from '../types/campus';
import { addDaysIso, parseIsoDate, toIsoDate } from './format';

function toIcsTimestamp(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const h = String(date.getUTCHours()).padStart(2, '0');
  const min = String(date.getUTCMinutes()).padStart(2, '0');
  const s = String(date.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${h}${min}${s}Z`;
}

function escapeIcsText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

function triggerIcsDownload(filename: string, lines: string[]): void {
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadBookingIcs(booking: Booking): void {
  const [startStr, endStr] = booking.timeSlot.split('–');
  const [sh, sm] = startStr.split(':').map(Number);
  const [eh, em] = endStr.split(':').map(Number);

  const startDate = parseIsoDate(booking.dateIso);
  startDate.setHours(sh, sm, 0, 0);

  const endDate = parseIsoDate(booking.dateIso);
  endDate.setHours(eh, em, 0, 0);

  const nowStamp = toIcsTimestamp(new Date());
  const summary = booking.purpose
    ? `${booking.roomName} — ${booking.purpose}`
    : `Réservation ${booking.roomName}`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CampusUAO//Reservation Salle//FR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${booking.localId}@campus-uao.ci`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${toIcsTimestamp(startDate)}`,
    `DTEND:${toIcsTimestamp(endDate)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(`${booking.roomName} (${booking.building}) — Université Alassane Ouattara`)}`,
    'DESCRIPTION:Réservation effectuée via CampusUAO (rappel 15 min avant).',
    'BEGIN:VALARM',
    'TRIGGER:-PT15M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Rappel : ${booking.roomName} dans 15 minutes`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  triggerIcsDownload(`CampusUAO-${booking.roomName.replace(/\s+/g, '-')}-${booking.dateIso}.ics`, lines);
}

export function downloadTimetableSessionIcs(session: TimetableSession): void {
  const today = new Date();
  const todayJsDay = today.getDay() === 0 ? 7 : today.getDay();
  const diffDays = (session.dayOfWeek - todayJsDay + 7) % 7;
  const nextDateIso = addDaysIso(toIsoDate(today), diffDays);

  const [startStr, endStr] = session.timeSlot.split('–');
  const [sh, sm] = startStr.split(':').map(Number);
  const [eh, em] = endStr.split(':').map(Number);

  const startDate = parseIsoDate(nextDateIso);
  startDate.setHours(sh, sm, 0, 0);

  const endDate = parseIsoDate(nextDateIso);
  endDate.setHours(eh, em, 0, 0);

  const nowStamp = toIcsTimestamp(new Date());
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CampusUAO//Emploi du temps//FR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${session.id}@campus-uao.ci`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${toIcsTimestamp(startDate)}`,
    `DTEND:${toIcsTimestamp(endDate)}`,
    `SUMMARY:${escapeIcsText(`[${session.type}] ${session.courseCode} · ${session.courseTitle}`)}`,
    `LOCATION:${escapeIcsText(`${session.roomName} — Université Alassane Ouattara`)}`,
    `DESCRIPTION:${escapeIcsText(`Enseignant : ${session.professor} · Filière : ${session.filiere}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  triggerIcsDownload(`CampusUAO-${session.courseCode}-${nextDateIso}.ics`, lines);
}
