import React, { useMemo, useState } from 'react';
import { AlertTriangle, Clock, DoorOpen, MapPin } from 'lucide-react';
import { CAMPUS_BUILDINGS } from '../data/seedData';
import { useCampus } from '../context/CampusContext';
import { toIsoDate } from '../utils/format';

export const CampusMapView: React.FC = () => {
  const { rooms, incidents, navigateToRoomDate } = useCampus();
  const [selectedId, setSelectedId] = useState<string>(CAMPUS_BUILDINGS[0].id);

  const selectedBuilding = useMemo(
    () => CAMPUS_BUILDINGS.find((b) => b.id === selectedId) ?? CAMPUS_BUILDINGS[0],
    [selectedId]
  );

  const buildingRooms = useMemo(
    () => rooms.filter((r) => selectedBuilding.roomIds.includes(r.id)),
    [rooms, selectedBuilding.roomIds]
  );

  const activeIncidentsForBuilding = useMemo(() => {
    const key = selectedBuilding.shortName.toLowerCase().split(' ')[0];
    return incidents.filter(
      (i) =>
        i.syncStatus !== 'rejected' &&
        i.serverStatus !== 'resolved' &&
        (i.locationLabel ?? '').toLowerCase().includes(key)
    );
  }, [incidents, selectedBuilding.shortName]);

  const todayIso = toIsoDate(new Date());

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Plan & Services du Campus (Bouaké)
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Sélectionnez un bâtiment pour consulter ses horaires, services et salles réservables
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111922] lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Carte interactive · Campus 1 & Campus 2</span>
            <span className="font-mono-tabular">7.6912° N, 5.0298° O</span>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B1117]">
            <svg
              viewBox="0 0 800 465"
              className="h-auto w-full select-none"
              role="img"
              aria-label="Plan architectural interactif du campus UAO Bouaké"
            >
              {/* Campus roads & greenery grid */}
              <rect x="0" y="0" width="800" height="465" fill="transparent" />
              <line x1="20" y1="200" x2="780" y2="200" stroke="currentColor" strokeOpacity="0.12" strokeWidth="10" />
              <line x1="296" y1="20" x2="296" y2="445" stroke="currentColor" strokeOpacity="0.12" strokeWidth="10" />

              <text x="48" y="34" fontSize="11" fontWeight="700" fill="#64748B">
                CAMPUS 1 · PÔLE INSTITUTIONNEL & DOCUMENTAIRE
              </text>
              <text x="48" y="222" fontSize="11" fontWeight="700" fill="#64748B">
                CAMPUS 2 · SCIENCES, LABOS & VIE ÉTUDIANTE
              </text>

              {CAMPUS_BUILDINGS.map((b) => {
                const isSelected = b.id === selectedBuilding.id;
                return (
                  <g
                    key={b.id}
                    onClick={() => setSelectedId(b.id)}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedId(b.id);
                      }
                    }}
                    aria-label={b.name}
                  >
                    <rect
                      x={b.mapX}
                      y={b.mapY}
                      width={b.mapW}
                      height={b.mapH}
                      rx="14"
                      fill={isSelected ? b.accentColor : '#FFFFFF'}
                      fillOpacity={isSelected ? 0.16 : 0.92}
                      stroke={isSelected ? b.accentColor : '#CBD5E1'}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                      className="transition-all dark:fill-[#16212C] dark:stroke-slate-700"
                    />
                    <rect
                      x={b.mapX + 12}
                      y={b.mapY + 14}
                      width="10"
                      height="10"
                      rx="3"
                      fill={b.accentColor}
                    />
                    <text
                      x={b.mapX + 30}
                      y={b.mapY + 23}
                      fontSize="13"
                      fontWeight="700"
                      className="fill-slate-900 dark:fill-slate-100"
                    >
                      {b.shortName}
                    </text>
                    <text
                      x={b.mapX + 14}
                      y={b.mapY + 48}
                      fontSize="11"
                      className="fill-slate-500 dark:fill-slate-400"
                    >
                      {b.hours}
                    </text>
                    {b.roomIds.length > 0 && (
                      <text
                        x={b.mapX + 14}
                        y={b.mapY + b.mapH - 16}
                        fontSize="11"
                        fontWeight="600"
                        fill={b.accentColor}
                      >
                        {b.roomIds.length} salle(s) réservable(s)
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <aside className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111922] lg:col-span-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0B6E4F] dark:text-emerald-400">
              {selectedBuilding.zone}
            </p>
            <h3 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
              {selectedBuilding.name}
            </h3>
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Clock className="h-3.5 w-3.5" />
              <span>{selectedBuilding.hours}</span>
            </p>
          </div>

          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {selectedBuilding.description}
          </p>

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Services & Équipements sur place
            </h4>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-700 dark:text-slate-200">
              {selectedBuilding.services.map((srv) => (
                <li key={srv} className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0B6E4F] dark:text-emerald-400" />
                  <span>{srv}</span>
                </li>
              ))}
            </ul>
          </div>

          {buildingRooms.length > 0 && (
            <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Salles réservables dans ce bâtiment
              </h4>
              <div className="space-y-2">
                {buildingRooms.map((room) => (
                  <div
                    key={room.id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-900/60"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {room.name}
                      </p>
                      <p className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                        {room.capacity} places
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateToRoomDate(room.id, todayIso)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0B6E4F] px-3 text-xs font-semibold text-white hover:bg-[#08553D]"
                    >
                      <DoorOpen className="h-3.5 w-3.5" />
                      <span>Réserver</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeIncidentsForBuilding.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{activeIncidentsForBuilding.length} incident(s) signalé(s) dans cette zone</span>
              </div>
              <p className="mt-1 opacity-90">{activeIncidentsForBuilding[0].description}</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
