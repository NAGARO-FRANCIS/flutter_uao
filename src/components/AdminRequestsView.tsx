import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileCheck2,
  FileText,
  Plus,
  X,
  XCircle,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { AdminRequest, AdminRequestStatus, AdminRequestType } from '../types/campus';
import {
  ADMIN_REQUEST_TYPES,
  formatRelativeTime,
  getAdminRequestStatusLabel,
  getAdminRequestTypeLabel,
} from '../utils/format';
import { validateMinLength } from '../utils/validators';

export const AdminRequestsView: React.FC = () => {
  const { currentUser, adminRequests, createAdminRequest, updateAdminRequestStatus } = useCampus();

  const [statusFilter, setStatusFilter] = useState<'all' | AdminRequestStatus>('all');
  const [showModal, setShowModal] = useState(false);
  const [reqType, setReqType] = useState<AdminRequestType>('attestation');
  const [motif, setMotif] = useState('');
  const [motifError, setMotifError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Admin decision modal
  const [editingRequest, setEditingRequest] = useState<AdminRequest | null>(null);
  const [adminStatus, setAdminStatus] = useState<AdminRequestStatus>('processing');
  const [adminNote, setAdminNote] = useState('');

  const visibleRequests = useMemo(() => {
    return adminRequests.filter((r) => {
      if (currentUser?.role !== 'admin' && r.userId !== currentUser?.id) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      return true;
    });
  }, [adminRequests, currentUser?.id, currentUser?.role, statusFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateMinLength(motif, 10, 'Le motif de la demande');
    setMotifError(err);
    if (err) return;

    setSubmitting(true);
    await createAdminRequest({ type: reqType, motif });
    setSubmitting(false);
    setMotif('');
    setMotifError(null);
    setShowModal(false);
  };

  const openAdminEdit = (req: AdminRequest) => {
    setEditingRequest(req);
    setAdminStatus(req.status);
    setAdminNote(req.adminNote ?? '');
  };

  const handleAdminUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRequest) return;
    updateAdminRequestStatus(editingRequest.localId, adminStatus, adminNote.trim() || undefined);
    setEditingRequest(null);
  };

  const renderStatus = (req: AdminRequest) => {
    const label = getAdminRequestStatusLabel(req.status);
    switch (req.status) {
      case 'ready':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {label}
          </span>
        );
      case 'processing':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-400">
            <Clock className="h-3.5 w-3.5" />
            {label}
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400">
            <XCircle className="h-3.5 w-3.5" />
            {label}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
            <FileText className="h-3.5 w-3.5" />
            {req.syncStatus === 'pending' ? `${label} (hors ligne)` : label}
          </span>
        );
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Guichet Scolarité & Documents
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {currentUser?.role === 'admin'
              ? 'Traitement centralisé des attestations, relevés de notes et conventions de stage'
              : 'Déposez et suivez vos demandes administratives sans file d’attente'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#0B6E4F] px-4 text-sm font-semibold text-white transition hover:bg-[#08553D]"
        >
          <Plus className="h-4 w-4" />
          <span>Nouvelle demande</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#111922]">
        {[
          { id: 'all', label: 'Tous les dossiers' },
          { id: 'submitted', label: 'Soumises' },
          { id: 'processing', label: 'En traitement' },
          { id: 'ready', label: 'Prêtes au retrait' },
          { id: 'rejected', label: 'Refusées' },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setStatusFilter(f.id as 'all' | AdminRequestStatus)}
            className={`h-9 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition ${
              statusFilter === f.id
                ? 'bg-[#0B6E4F] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {visibleRequests.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-[#111922]">
          <FileCheck2 className="mx-auto h-7 w-7 text-slate-400" />
          <p className="mt-2 font-display text-base font-semibold text-slate-900 dark:text-white">
            Aucun dossier administratif dans cette vue
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Cliquez sur « Nouvelle demande » pour solliciter une attestation, un relevé ou une convention.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleRequests.map((req) => (
            <article
              key={req.localId}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111922]"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono-tabular font-bold text-slate-800 dark:text-slate-200">
                      {req.ticketNumber}
                    </span>
                    <span>·</span>
                    <span className="font-semibold text-[#0B6E4F] dark:text-emerald-400">
                      {getAdminRequestTypeLabel(req.type)}
                    </span>
                    <span>·</span>
                    <span className="font-mono-tabular">{formatRelativeTime(req.createdAt)}</span>
                  </div>

                  <p className="text-sm font-medium text-slate-900 dark:text-white">{req.motif}</p>

                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Demandeur : {req.studentName} · <span className="font-mono-tabular">{req.studentMatricule}</span>
                    {req.studentGroup ? ` · ${req.studentGroup}` : ''}
                  </p>

                  {req.adminNote && (
                    <p className="mt-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                      Note Scolarité : {req.adminNote}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                  {renderStatus(req)}
                  {currentUser?.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => openAdminEdit(req)}
                      className="inline-flex h-9 items-center rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Traiter le dossier
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-request-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#111922]">
            <div className="flex items-center justify-between">
              <h3 id="new-request-title" className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Demande de document officiel
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Fermer"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Type de document
                </label>
                <select
                  value={reqType}
                  onChange={(e) => setReqType(e.target.value as AdminRequestType)}
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  {ADMIN_REQUEST_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label} (Délai indicatif : {t.delayLabel})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Motif / Détails utiles
                </label>
                <textarea
                  rows={3}
                  value={motif}
                  onChange={(e) => {
                    setMotif(e.target.value);
                    if (motifError) setMotifError(validateMinLength(e.target.value, 10, 'Le motif'));
                  }}
                  placeholder="Ex. Convention de stage 6 mois ou attestation pour dossier de bourse..."
                  className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                {motifError && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{motifError}</p>}
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-10 rounded-xl bg-[#0B6E4F] px-4 text-sm font-semibold text-white hover:bg-[#08553D]"
                >
                  {submitting ? 'Envoi...' : 'Déposer la demande'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingRequest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-request-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#111922]">
            <div className="flex items-center justify-between">
              <h3 id="admin-request-title" className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Traiter {editingRequest.ticketNumber}
              </h3>
              <button
                type="button"
                onClick={() => setEditingRequest(null)}
                aria-label="Fermer"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {editingRequest.studentName} · {getAdminRequestTypeLabel(editingRequest.type)}
            </p>
            <form onSubmit={handleAdminUpdate} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Décision / Statut
                </label>
                <select
                  value={adminStatus}
                  onChange={(e) => setAdminStatus(e.target.value as AdminRequestStatus)}
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="submitted">Soumise</option>
                  <option value="processing">En traitement</option>
                  <option value="ready">Prête au retrait</option>
                  <option value="rejected">Refusée</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Note pour l’étudiant (guichet, pièce manquante...)
                </label>
                <textarea
                  rows={3}
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Ex. Document signé et disponible au guichet 2..."
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingRequest(null)}
                  className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="h-10 rounded-xl bg-[#0B6E4F] px-4 text-sm font-semibold text-white hover:bg-[#08553D]"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
