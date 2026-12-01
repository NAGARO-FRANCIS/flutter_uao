import React, { useMemo } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { User } from '../types/campus';

interface StudentCardModalProps {
  user: User;
  onClose: () => void;
}

/**
 * Génère une matrice 11x11 déterministe à partir du matricule pour un rendu QR fidèle.
 */
function buildQrMatrix(seedText: string): boolean[][] {
  const size = 11;
  const matrix: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 4 && c < 4;
      const inTopRight = r < 4 && c >= size - 4;
      const inBottomLeft = r >= size - 4 && c < 4;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const localR = r >= size - 4 ? r - (size - 4) : r;
        const localC = c >= size - 4 ? c - (size - 4) : c;
        matrix[r][c] =
          localR === 0 ||
          localR === 3 ||
          localC === 0 ||
          localC === 3 ||
          (localR === 1 && localC === 1) ||
          (localR === 2 && localC === 2);
      } else {
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        matrix[r][c] = (hash & 1) === 1;
      }
    }
  }
  return matrix;
}

export const StudentCardModal: React.FC<StudentCardModalProps> = ({ user, onClose }) => {
  const qr = useMemo(() => buildQrMatrix(`${user.matricule}:${user.email}`), [user.email, user.matricule]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="uao-card-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-emerald-800/30 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#111922]">
        <div className="relative bg-gradient-to-br from-[#064E3B] via-[#0B6E4F] to-[#0E835E] p-6 text-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la carte"
            className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>

          <p className="text-[11px] font-semibold uppercase tracking-widest text-amber-300">
            Université Alassane Ouattara · Bouaké
          </p>
          <h3 id="uao-card-title" className="mt-1 font-display text-lg font-bold">
            Carte Numérique Universitaire
          </h3>

          <div className="mt-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs text-emerald-100/80">Titulaire</p>
              <p className="font-display text-xl font-bold tracking-tight">{user.fullName}</p>
              <p className="mt-1 font-mono-tabular text-xs font-semibold text-amber-200">
                {user.matricule}
              </p>
            </div>
            <div className="text-right text-xs">
              <p className="text-emerald-100/80">Année</p>
              <p className="font-mono-tabular font-bold">2025–2026</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-5 p-6">
          <div className="space-y-2 text-xs">
            <div>
              <p className="text-slate-400">Statut</p>
              <p className="font-semibold text-slate-900 dark:text-white">
                {user.role === 'admin' ? 'Personnel & Administration' : 'Étudiant inscrit'}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Filière / Service</p>
              <p className="font-semibold text-slate-900 dark:text-white">
                {user.group ?? 'Direction UAO'}
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 font-semibold text-[#0B6E4F] dark:text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
              <span>Valide · Accès BU & Examens</span>
            </div>
          </div>

          <div className="shrink-0 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xs dark:border-slate-700">
            <svg viewBox="0 0 110 110" className="h-24 w-24" aria-label="QR Code d'identification UAO">
              <rect width="110" height="110" fill="#FFFFFF" />
              {qr.map((row, r) =>
                row.map((filled, c) =>
                  filled ? (
                    <rect
                      key={`${r}-${c}`}
                      x={c * 10}
                      y={r * 10}
                      width="9"
                      height="9"
                      rx="1.5"
                      fill="#064E3B"
                    />
                  ) : null
                )
              )}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};
