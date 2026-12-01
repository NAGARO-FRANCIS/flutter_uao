import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Check,
  Plus,
  RefreshCw,
  Search,
  WifiOff,
  X,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { Announcement, AnnouncementCategory } from '../types/campus';
import {
  ANNOUNCEMENT_CATEGORIES,
  formatFrenchDateTime,
  formatRelativeTime,
  getAnnouncementCategoryLabel,
  normalizeText,
} from '../utils/format';

const PAGE_SIZE = 10;

export const AnnouncementsView: React.FC = () => {
  const {
    currentUser,
    announcements,
    announcementsFromCache,
    announcementsError,
    refreshAnnouncements,
    bookmarkedIds,
    readIds,
    toggleBookmark,
    markAsRead,
    publishAnnouncement,
  } = useCampus();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | AnnouncementCategory>('all');
  const [onlyBookmarks, setOnlyBookmarks] = useState(false);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);

  // Admin publish modal
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newCategory, setNewCategory] = useState<AnnouncementCategory>('administration');
  const [newPinned, setNewPinned] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  // Debounce 350ms conforme à F2
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput);
      setVisibleCount(PAGE_SIZE);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const filtered = useMemo(() => {
    const normQuery = normalizeText(debouncedQuery);
    return announcements.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (onlyBookmarks && !bookmarkedIds.includes(item.id)) return false;
      if (onlyUnread && readIds.includes(item.id)) return false;
      if (normQuery) {
        const hay = normalizeText(`${item.title} ${item.body} ${item.authorName}`);
        if (!hay.includes(normQuery)) return false;
      }
      return true;
    });
  }, [announcements, bookmarkedIds, debouncedQuery, onlyBookmarks, onlyUnread, readIds, selectedCategory]);

  const paginated = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshAnnouncements();
    setIsRefreshing(false);
  };

  const openDetail = (ann: Announcement) => {
    setSelectedAnnouncement(ann);
    markAsRead(ann.id, true);
  };

  const handlePublishSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTitle.trim().length < 5) {
      setPublishError('Le titre doit contenir au moins 5 caractères.');
      return;
    }
    if (newBody.trim().length < 15) {
      setPublishError('Le contenu doit contenir au moins 15 caractères.');
      return;
    }
    publishAnnouncement({
      title: newTitle,
      body: newBody,
      category: newCategory,
      pinned: newPinned,
    });
    setNewTitle('');
    setNewBody('');
    setNewPinned(false);
    setPublishError(null);
    setShowPublishModal(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Annonces du campus
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            <span className="font-mono-tabular">{filtered.length}</span> annonce(s) disponible(s)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-[#111922] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>
          {currentUser?.role === 'admin' && (
            <button
              type="button"
              onClick={() => setShowPublishModal(true)}
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-xl bg-[#0B6E4F] px-3.5 text-sm font-semibold text-white transition hover:bg-[#08553D]"
            >
              <Plus className="h-4 w-4" />
              <span>Publier une annonce</span>
            </button>
          )}
        </div>
      </div>

      {announcementsFromCache && (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>Hors ligne : annonces enregistrées localement.</span>
        </div>
      )}

      {announcementsError && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{announcementsError}</span>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Réessayer
          </button>
        </div>
      )}

      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111922]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Rechercher (ex. bibliotheque, soutenance, wifi...)"
              aria-label="Rechercher dans les annonces"
              className="h-11 w-full rounded-xl border border-slate-300 bg-slate-50/50 pr-4 pl-10 text-sm text-slate-900 outline-none transition focus:border-[#0B6E4F] focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyBookmarks((v) => !v)}
              className={`inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 text-xs font-semibold transition ${
                onlyBookmarks
                  ? 'border-[#0B6E4F] bg-emerald-50 text-[#0B6E4F] dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>Épinglées</span>
            </button>
            <button
              type="button"
              onClick={() => setOnlyUnread((v) => !v)}
              className={`inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 text-xs font-semibold transition ${
                onlyUnread
                  ? 'border-[#0B6E4F] bg-emerald-50 text-[#0B6E4F] dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <span>Non lues uniquement</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrer par catégorie">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setVisibleCount(PAGE_SIZE);
            }}
            className={`h-9 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition ${
              selectedCategory === 'all'
                ? 'bg-[#0B6E4F] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            Toutes
          </button>
          {ANNOUNCEMENT_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.id);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`h-9 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition ${
                selectedCategory === cat.id
                  ? 'bg-[#0B6E4F] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {paginated.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-[#111922]">
          <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Aucune annonce trouvée
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Modifiez vos critères de recherche ou réinitialisez les filtres actifs.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchInput('');
              setSelectedCategory('all');
              setOnlyBookmarks(false);
              setOnlyUnread(false);
            }}
            className="mt-4 inline-flex h-10 items-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {paginated.map((ann) => {
            const isRead = readIds.includes(ann.id);
            const isBookmarked = bookmarkedIds.includes(ann.id);
            return (
              <article
                key={ann.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-slate-300 dark:border-slate-800 dark:bg-[#111922] dark:hover:border-slate-700"
              >
                <div className="flex items-start justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => openDetail(ann)}
                    className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B6E4F]"
                  >
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                      <span
                        className={`font-semibold ${
                          ann.category === 'examens'
                            ? 'text-amber-700 dark:text-amber-400'
                            : ann.category === 'cours'
                            ? 'text-sky-700 dark:text-sky-400'
                            : ann.category === 'bibliotheque'
                            ? 'text-indigo-700 dark:text-indigo-400'
                            : ann.category === 'sport'
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-[#0B6E4F] dark:text-emerald-400'
                        }`}
                      >
                        {getAnnouncementCategoryLabel(ann.category)}
                      </span>
                      <span>·</span>
                      <span>{ann.authorName}</span>
                      <span>·</span>
                      <span className="font-mono-tabular">{formatRelativeTime(ann.publishedAt)}</span>
                      {ann.pinned && (
                        <>
                          <span>·</span>
                          <span className="font-semibold text-amber-700 dark:text-amber-400">À la une</span>
                        </>
                      )}
                      {!isRead && (
                        <>
                          <span>·</span>
                          <span className="font-semibold text-slate-900 dark:text-white">Nouveau</span>
                        </>
                      )}
                    </div>
                    <h3
                      className={`mt-1.5 font-display text-base leading-snug ${
                        isRead
                          ? 'font-semibold text-slate-800 dark:text-slate-200'
                          : 'font-bold text-slate-900 dark:text-white'
                      }`}
                    >
                      {ann.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {ann.body}
                    </p>
                  </button>

                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleBookmark(ann.id)}
                      aria-label={isBookmarked ? "Retirer des annonces épinglées" : "Épingler cette annonce"}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      <Bookmark
                        className={`h-4 w-4 ${
                          isBookmarked
                            ? 'fill-[#0B6E4F] text-[#0B6E4F] dark:fill-emerald-400 dark:text-emerald-400'
                            : ''
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => markAsRead(ann.id, !isRead)}
                      aria-label={isRead ? 'Marquer comme non lue' : 'Marquer comme lue'}
                      title={isRead ? 'Marquer comme non lue' : 'Marquer comme lue'}
                      className="flex h-9 w-10 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <Check className={`h-4 w-4 ${isRead ? 'text-[#0B6E4F] dark:text-emerald-400' : ''}`} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}

          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111922] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <span>
                  Charger plus (<span className="font-mono-tabular">{filtered.length - paginated.length}</span> restante(s))
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {selectedAnnouncement && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ann-detail-title"
        >
          <div className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#111922]">
            <div className="flex items-start justify-between gap-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-[#0B6E4F] dark:text-emerald-400">
                  {getAnnouncementCategoryLabel(selectedAnnouncement.category)}
                </span>
                {' · '}
                <span className="font-mono-tabular">
                  {formatFrenchDateTime(selectedAnnouncement.publishedAt)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAnnouncement(null)}
                aria-label="Fermer le détail"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <h3
              id="ann-detail-title"
              className="mt-2 font-display text-xl font-bold text-slate-900 dark:text-white"
            >
              {selectedAnnouncement.title}
            </h3>
            <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              Publié par {selectedAnnouncement.authorName}
            </p>
            <div className="mt-4 border-t border-slate-100 pt-4 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:text-slate-300">
              {selectedAnnouncement.body}
            </div>
            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => toggleBookmark(selectedAnnouncement.id)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Bookmark className="h-4 w-4" />
                <span>
                  {bookmarkedIds.includes(selectedAnnouncement.id) ? 'Retirer des épinglés' : 'Épingler'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedAnnouncement(null)}
                className="inline-flex h-10 items-center rounded-xl bg-[#0B6E4F] px-4 text-sm font-semibold text-white hover:bg-[#08553D]"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {showPublishModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="publish-ann-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#111922]">
            <div className="flex items-center justify-between">
              <h3 id="publish-ann-title" className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Publier une annonce officielle
              </h3>
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                aria-label="Fermer"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handlePublishSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Catégorie
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as AnnouncementCategory)}
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  {ANNOUNCEMENT_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Titre
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ex. Report de la séance de TP..."
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Contenu
                </label>
                <textarea
                  rows={4}
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  placeholder="Détails complets pour les étudiants..."
                  className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={newPinned}
                  onChange={(e) => setNewPinned(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#0B6E4F]"
                />
                <span>Mettre à la une du campus</span>
              </label>
              {publishError && <p className="text-xs text-rose-600 dark:text-rose-400">{publishError}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPublishModal(false)}
                  className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="h-10 rounded-xl bg-[#0B6E4F] px-4 text-sm font-semibold text-white hover:bg-[#08553D]"
                >
                  Publier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
