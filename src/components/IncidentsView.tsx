import React, { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  LocateFixed,
  MapPin,
  Plus,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { IncidentCategory, IncidentLocation, IncidentServerStatus } from '../types/campus';
import {
  formatKilobytes,
  formatRelativeTime,
  getIncidentCategoryLabel,
  getIncidentDisplayStatus,
  INCIDENT_CATEGORIES,
} from '../utils/format';
import { compressIncidentPhoto } from '../utils/imageCompression';
import { validateMinLength } from '../utils/validators';

type GpsState = 'idle' | 'loading' | 'obtained' | 'denied' | 'unavailable';

export const IncidentsView: React.FC = () => {
  const {
    currentUser,
    incidents,
    createIncident,
    removeRejectedIncident,
    updateIncidentServerStatus,
  } = useCampus();

  const [showFormModal, setShowFormModal] = useState(false);
  const [category, setCategory] = useState<IncidentCategory>('videoprojecteur');
  const [description, setDescription] = useState('');
  const [locationLabel, setLocationLabel] = useState('');
  const [descriptionError, setDescriptionError] = useState<string | null>(null);

  // Photo compression state
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [photoInfo, setPhotoInfo] = useState<{ original: number; compressed: number } | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);

  // GPS state
  const [gpsState, setGpsState] = useState<GpsState>('idle');
  const [coordinates, setCoordinates] = useState<IncidentLocation | undefined>(undefined);
  const [gpsMessage, setGpsMessage] = useState<string | null>(null);
  const [simulateReject, setSimulateReject] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = () => {
    setCategory('videoprojecteur');
    setDescription('');
    setLocationLabel('');
    setDescriptionError(null);
    setPhotoDataUrl(undefined);
    setPhotoInfo(null);
    setPhotoError(null);
    setGpsState('idle');
    setCoordinates(undefined);
    setGpsMessage(null);
    setSimulateReject(false);
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    setIsCompressing(true);
    try {
      const result = await compressIncidentPhoto(file);
      setPhotoDataUrl(result.dataUrl);
      setPhotoInfo({ original: result.originalBytes, compressed: result.compressedBytes });
    } catch (err) {
      setPhotoDataUrl(undefined);
      setPhotoInfo(null);
      setPhotoError(err instanceof Error ? err.message : 'Erreur lors du traitement de la photo.');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleRequestGps = () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsState('unavailable');
      setGpsMessage('Géolocalisation non prise en charge sur ce navigateur.');
      return;
    }
    setGpsState('loading');
    setGpsMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsState('obtained');
        setCoordinates({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
          accuracyMeters: Math.round(pos.coords.accuracy),
          sourceLabel: 'GPS appareil',
        });
        setGpsMessage(null);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGpsState('denied');
          setGpsMessage('Permission refusée par le navigateur.');
        } else {
          setGpsState('unavailable');
          setGpsMessage('Position indisponible (signal GPS faible ou désactivé).');
        }
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 30000 }
    );
  };

  const handleUseCampusPresetGps = () => {
    setGpsState('obtained');
    setCoordinates({
      lat: 7.69121,
      lng: -5.02983,
      accuracyMeters: 12,
      sourceLabel: 'Campus UAO Bouaké',
    });
    setGpsMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateMinLength(description, 10, 'La description');
    setDescriptionError(err);
    if (err) return;

    setIsSubmitting(true);
    await createIncident({
      category,
      description,
      locationLabel,
      photoDataUrl,
      photoSizeBytes: photoInfo?.compressed,
      coordinates,
      simulateRejectOnSync: simulateReject,
    });
    setIsSubmitting(false);
    resetForm();
    setShowFormModal(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Signalements d’incidents
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Remontée technique avec photo compressée et géolocalisation campus
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowFormModal(true)}
          className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#0B6E4F] px-4 text-sm font-semibold text-white transition hover:bg-[#08553D]"
        >
          <Plus className="h-4 w-4" />
          <span>Signaler un incident</span>
        </button>
      </div>

      {incidents.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-[#111922]">
          <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600 dark:text-emerald-400" />
          <p className="mt-2 font-display text-base font-semibold text-slate-900 dark:text-white">
            Aucun incident signalé
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Tous les équipements des amphithéâtres et laboratoires sont opérationnels.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {incidents.map((inc) => {
            const statusText = getIncidentDisplayStatus(inc.syncStatus, inc.serverStatus);
            return (
              <article
                key={inc.localId}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111922]"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 flex-1 gap-4">
                    {inc.photoDataUrl && (
                      <img
                        src={inc.photoDataUrl}
                        alt={`Photo de l'incident ${getIncidentCategoryLabel(inc.category)}`}
                        className="h-20 w-24 shrink-0 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-[#0B6E4F] dark:text-emerald-400">
                          {getIncidentCategoryLabel(inc.category)}
                        </span>
                        <span>·</span>
                        <span>{inc.authorName}</span>
                        <span>·</span>
                        <span className="font-mono-tabular">{formatRelativeTime(inc.createdAt)}</span>
                      </div>

                      <p className="text-sm leading-relaxed text-slate-900 dark:text-slate-100">
                        {inc.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        {inc.locationLabel && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {inc.locationLabel}
                          </span>
                        )}
                        {inc.coordinates && (
                          <span className="font-mono-tabular">
                            {inc.coordinates.lat}, {inc.coordinates.lng} (±{inc.coordinates.accuracyMeters} m)
                          </span>
                        )}
                        {inc.photoSizeBytes && (
                          <span className="font-mono-tabular">
                            Photo {formatKilobytes(inc.photoSizeBytes)}
                          </span>
                        )}
                      </div>

                      {inc.syncStatus === 'rejected' && inc.rejectionReason && (
                        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                          {inc.rejectionReason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold">
                      {inc.syncStatus === 'pending' && (
                        <>
                          <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                          <span className="text-amber-700 dark:text-amber-400">{statusText}</span>
                        </>
                      )}
                      {inc.syncStatus === 'rejected' && (
                        <>
                          <XCircle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                          <span className="text-rose-700 dark:text-rose-400">{statusText}</span>
                        </>
                      )}
                      {inc.syncStatus === 'synced' && (
                        <>
                          {inc.serverStatus === 'resolved' ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          ) : inc.serverStatus === 'in_progress' ? (
                            <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                          )}
                          <span
                            className={
                              inc.serverStatus === 'resolved'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : inc.serverStatus === 'in_progress'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-slate-700 dark:text-slate-300'
                            }
                          >
                            {statusText}
                          </span>
                        </>
                      )}
                    </div>

                    {inc.syncStatus === 'rejected' && (
                      <button
                        type="button"
                        onClick={() => removeRejectedIncident(inc.localId)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Retirer</span>
                      </button>
                    )}

                    {currentUser?.role === 'admin' && inc.syncStatus === 'synced' && (
                      <select
                        aria-label="Changer le statut serveur de l'incident"
                        value={inc.serverStatus}
                        onChange={(e) =>
                          updateIncidentServerStatus(
                            inc.localId,
                            e.target.value as IncidentServerStatus
                          )
                        }
                        className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        <option value="open">Ouvert</option>
                        <option value="in_progress">En cours</option>
                        <option value="resolved">Résolu</option>
                      </select>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {showFormModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="incident-form-title"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#111922]">
            <div className="flex items-center justify-between">
              <h3 id="incident-form-title" className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Nouveau signalement
              </h3>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                aria-label="Fermer"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="inc-category"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Catégorie
                </label>
                <select
                  id="inc-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as IncidentCategory)}
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  {INCIDENT_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="inc-location"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Salle ou bâtiment (optionnel)
                </label>
                <input
                  id="inc-location"
                  type="text"
                  value={locationLabel}
                  onChange={(e) => setLocationLabel(e.target.value)}
                  placeholder="Ex. Laboratoire informatique 1 · Rangée B"
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="inc-description"
                    className="text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    Description du problème
                  </label>
                  <span className="font-mono-tabular text-xs text-slate-400">
                    {description.trim().length}/10 min
                  </span>
                </div>
                <textarea
                  id="inc-description"
                  rows={3}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (descriptionError) {
                      setDescriptionError(validateMinLength(e.target.value, 10, 'La description'));
                    }
                  }}
                  placeholder="Décrivez précisément l’anomalie constatée..."
                  className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                {descriptionError && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{descriptionError}</p>
                )}
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Photo (optionnelle · max 500 Ko)
                  </span>
                  <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
                    <Camera className="h-3.5 w-3.5" />
                    <span>{isCompressing ? 'Compression...' : 'Choisir une photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="sr-only"
                    />
                  </label>
                </div>

                {photoDataUrl && photoInfo && (
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-3">
                      <img
                        src={photoDataUrl}
                        alt="Aperçu compressé"
                        className="h-14 w-16 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                      />
                      <div className="font-mono-tabular text-xs text-slate-600 dark:text-slate-300">
                        <p>
                          JPEG compressé : <strong>{formatKilobytes(photoInfo.compressed)}</strong>
                        </p>
                        <p className="text-slate-400">
                          Original : {formatKilobytes(photoInfo.original)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoDataUrl(undefined);
                        setPhotoInfo(null);
                      }}
                      className="text-xs font-medium text-rose-600 hover:underline dark:text-rose-400"
                    >
                      Retirer
                    </button>
                  </div>
                )}

                {photoError && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{photoError}</p>
                )}
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Position GPS (optionnelle)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRequestGps}
                      disabled={gpsState === 'loading'}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <LocateFixed className="h-3.5 w-3.5" />
                      <span>
                        {gpsState === 'loading' ? 'Localisation...' : 'Utiliser ma position'}
                      </span>
                    </button>
                    {(gpsState === 'denied' || gpsState === 'unavailable') && (
                      <button
                        type="button"
                        onClick={handleUseCampusPresetGps}
                        className="inline-flex h-9 items-center rounded-lg bg-slate-100 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                      >
                        Repère UAO Bouaké
                      </button>
                    )}
                  </div>
                </div>

                {gpsState === 'obtained' && coordinates && (
                  <p className="font-mono-tabular text-xs text-emerald-700 dark:text-emerald-400">
                    Position obtenue : {coordinates.lat}, {coordinates.lng} (±{coordinates.accuracyMeters} m · {coordinates.sourceLabel})
                  </p>
                )}
                {gpsMessage && (
                  <p className="text-xs text-amber-700 dark:text-amber-400">
                    {gpsMessage} Le signalement reste possible sans géolocalisation.
                  </p>
                )}
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 text-xs text-slate-700 dark:border-slate-800 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={simulateReject}
                  onChange={(e) => setSimulateReject(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-[#0B6E4F]"
                />
                <span>
                  <strong className="font-semibold">Scénario soutenance :</strong> simuler un refus serveur (HTTP 422) pour tester l’état Refusé + bouton Retirer.
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isCompressing}
                  className="h-10 rounded-xl bg-[#0B6E4F] px-4 text-sm font-semibold text-white hover:bg-[#08553D] disabled:opacity-60"
                >
                  {isSubmitting ? 'Envoi...' : 'Envoyer le signalement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
