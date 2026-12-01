import React, { useMemo, useState } from 'react';
import { CalendarPlus, Clock, DoorOpen, Plus, UserCheck, X } from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { TimetableCourseType } from '../types/campus';
import { COURSE_TYPES, DAILY_SLOTS, WEEK_DAYS } from '../utils/format';
import { downloadTimetableSessionIcs } from '../utils/ics';

const FILIERES = ['M2-INFO', 'L3-INFO', 'M1-MIAGE'] as const;

export const TimetableView: React.FC = () => {
  const { currentUser, timetable, rooms, addTimetableSession, navigateToRoomDate } = useCampus();

  const initialFiliere =
    currentUser?.group && FILIERES.includes(currentUser.group as (typeof FILIERES)[number])
      ? currentUser.group
      : 'M2-INFO';

  const [selectedFiliere, setSelectedFiliere] = useState<string>(initialFiliere);
  const [selectedDay, setSelectedDay] = useState<'all' | 1 | 2 | 3 | 4 | 5 | 6>('all');
  const [selectedType, setSelectedType] = useState<'all' | TimetableCourseType>('all');

  const [showAddModal, setShowAddModal] = useState(false);
  const [formFiliere, setFormFiliere] = useState<string>(initialFiliere);
  const [formDay, setFormDay] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [formSlot, setFormSlot] = useState<string>(DAILY_SLOTS[0]);
  const [formCode, setFormCode] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formType, setFormType] = useState<TimetableCourseType>('CM');
  const [formProf, setFormProf] = useState('');
  const [formRoomId, setFormRoomId] = useState<string>(rooms[0]?.id ?? '');
  const [formError, setFormError] = useState<string | null>(null);

  const filteredSessions = useMemo(() => {
    return timetable
      .filter((s) => {
        if (s.filiere !== selectedFiliere) return false;
        if (selectedDay !== 'all' && s.dayOfWeek !== selectedDay) return false;
        if (selectedType !== 'all' && s.type !== selectedType) return false;
        return true;
      })
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.timeSlot.localeCompare(b.timeSlot));
  }, [selectedDay, selectedFiliere, selectedType, timetable]);

  const getTypeStyle = (type: TimetableCourseType) => {
    switch (type) {
      case 'CM':
        return {
          text: 'text-sky-700 dark:text-sky-400',
          bar: 'bg-sky-600 dark:bg-sky-400',
        };
      case 'TD':
        return {
          text: 'text-indigo-700 dark:text-indigo-400',
          bar: 'bg-indigo-600 dark:bg-indigo-400',
        };
      case 'TP':
        return {
          text: 'text-[#0B6E4F] dark:text-emerald-400',
          bar: 'bg-[#0B6E4F] dark:bg-emerald-400',
        };
      case 'Examen':
        return {
          text: 'text-amber-700 dark:text-amber-400',
          bar: 'bg-amber-600 dark:bg-amber-400',
        };
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCode.trim() || !formTitle.trim() || !formProf.trim()) {
      setFormError('Veuillez renseigner le code UE, l’intitulé du cours et l’enseignant.');
      return;
    }
    addTimetableSession({
      filiere: formFiliere,
      dayOfWeek: formDay,
      timeSlot: formSlot,
      courseCode: formCode,
      courseTitle: formTitle,
      type: formType,
      professor: formProf,
      roomId: formRoomId,
    });
    setFormCode('');
    setFormTitle('');
    setFormProf('');
    setFormError(null);
    setShowAddModal(false);
  };

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Emploi du temps & Examens
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Planning hebdomadaire officiel · Semestre 2 (2025–2026)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#111922]">
            {FILIERES.map((fil) => (
              <button
                key={fil}
                type="button"
                onClick={() => setSelectedFiliere(fil)}
                className={`h-9 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition ${
                  selectedFiliere === fil
                    ? 'bg-[#0B6E4F] text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {fil}
              </button>
            ))}
          </div>

          {currentUser?.role === 'admin' && (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl bg-[#0B6E4F] px-4 text-sm font-semibold text-white transition hover:bg-[#08553D]"
            >
              <Plus className="h-4 w-4" />
              <span>Ajouter un cours</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111922] md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrer par jour">
          <button
            type="button"
            onClick={() => setSelectedDay('all')}
            className={`h-9 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition ${
              selectedDay === 'all'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            Toute la semaine
          </button>
          {WEEK_DAYS.map((d) => (
            <button
              key={d.dayOfWeek}
              type="button"
              onClick={() => setSelectedDay(d.dayOfWeek)}
              className={`h-9 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition ${
                selectedDay === d.dayOfWeek
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrer par type">
          <button
            type="button"
            onClick={() => setSelectedType('all')}
            className={`h-9 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition ${
              selectedType === 'all'
                ? 'bg-[#0B6E4F] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            Tous types
          </button>
          {COURSE_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSelectedType(t)}
              className={`h-9 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition ${
                selectedType === t
                  ? 'bg-[#0B6E4F] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {filteredSessions.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-[#111922]">
          <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Aucune séance pour ces filtres
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Changez de jour ou de type d’enseignement pour afficher le reste du planning.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredSessions.map((session) => {
            const style = getTypeStyle(session.type);
            const dayName =
              WEEK_DAYS.find((d) => d.dayOfWeek === session.dayOfWeek)?.label ?? 'Jour';

            return (
              <article
                key={session.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-slate-300 dark:border-slate-800 dark:bg-[#111922] dark:hover:border-slate-700"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 font-semibold">
                      <span className={`inline-block h-2.5 w-2.5 rounded-xs ${style.bar}`} />
                      <span className={style.text}>{session.type}</span>
                      <span className="text-slate-400">·</span>
                      <span className="font-mono-tabular text-slate-600 dark:text-slate-300">
                        {session.courseCode}
                      </span>
                    </div>
                    <span className="font-mono-tabular font-semibold text-slate-700 dark:text-slate-300">
                      {dayName} · {session.timeSlot}
                    </span>
                  </div>

                  <h3 className="mt-2 font-display text-base font-bold text-slate-900 dark:text-white">
                    {session.courseTitle}
                  </h3>

                  <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <UserCheck className="h-3.5 w-3.5" />
                      {session.professor}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <DoorOpen className="h-3.5 w-3.5" />
                      {session.roomName}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => navigateToRoomDate(session.roomId, todayIso)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    <span>Voir la salle</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadTimetableSessionIcs(session)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-50 px-3 text-xs font-semibold text-[#0B6E4F] hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    <span>Exporter (.ics)</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-session-title"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#111922]">
            <div className="flex items-center justify-between">
              <h3 id="add-session-title" className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Ajouter une séance au planning
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Fermer"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Filière
                  </label>
                  <select
                    value={formFiliere}
                    onChange={(e) => setFormFiliere(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {FILIERES.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Type
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as TimetableCourseType)}
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {COURSE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Jour
                  </label>
                  <select
                    value={formDay}
                    onChange={(e) => setFormDay(Number(e.target.value) as 1 | 2 | 3 | 4 | 5 | 6)}
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {WEEK_DAYS.map((d) => (
                      <option key={d.dayOfWeek} value={d.dayOfWeek}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Créneau horaire
                  </label>
                  <select
                    value={formSlot}
                    onChange={(e) => setFormSlot(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {DAILY_SLOTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Code UE
                  </label>
                  <input
                    type="text"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    placeholder="INF-520"
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Intitulé du cours / examen
                  </label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="Ex. Cloud Computing & DevOps"
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Enseignant / Jury
                  </label>
                  <input
                    type="text"
                    value={formProf}
                    onChange={(e) => setFormProf(e.target.value)}
                    placeholder="Pr. Konan Kouassi"
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Salle
                  </label>
                  <select
                    value={formRoomId}
                    onChange={(e) => setFormRoomId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {formError && <p className="text-xs text-rose-600 dark:text-rose-400">{formError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="h-10 rounded-xl bg-[#0B6E4F] px-4 text-sm font-semibold text-white hover:bg-[#08553D]"
                >
                  Publier la séance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
