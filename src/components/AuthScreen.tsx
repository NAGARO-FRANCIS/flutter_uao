import React, { useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Eye,
  EyeOff,
  FileCheck2,
  KeyRound,
  MapPin,
  Moon,
  ShieldCheck,
  Sun,
  UserPlus,
  WifiOff,
} from 'lucide-react';
import { DEMO_ACCOUNTS } from '../data/seedData';
import { useCampus } from '../context/CampusContext';
import { validateEmail, validateNewPassword, validateRequired } from '../utils/validators';
import { BrandMark } from './BrandMark';

export const AuthScreen: React.FC = () => {
  const { login, register, theme, toggleTheme } = useCampus();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [group, setGroup] = useState('M2-INFO');
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string | null>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const handleQuickLogin = (demoEmail: string, demoPassword: string) => {
    setFormError(null);
    setFieldErrors({});
    const res = login(demoEmail, demoPassword);
    if (!res.ok) {
      setFormError(res.error ?? 'Connexion impossible.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const emailErr = validateEmail(email);
    const errors: Record<string, string | null> = { email: emailErr };

    if (mode === 'login') {
      errors.password = validateRequired(password, 'Le mot de passe');
    } else {
      errors.fullName = validateRequired(fullName, 'Le nom complet');
      errors.password = validateNewPassword(password);
    }

    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) return;

    if (mode === 'login') {
      const res = login(email, password);
      if (!res.ok) setFormError(res.error ?? 'Identifiants invalides.');
    } else {
      const res = register({
        email,
        password,
        fullName,
        group: group.trim() || null,
      });
      if (!res.ok) setFormError(res.error ?? "Impossible de créer le compte.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 dark:bg-[#090E12] dark:text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-6xl items-center justify-between pb-6">
        <BrandMark />
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B6E4F] dark:border-slate-800 dark:bg-[#11181F] dark:text-slate-200 dark:hover:bg-slate-800"
          aria-label={theme === 'light' ? 'Activer le mode sombre' : 'Activer le mode clair'}
        >
          {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          <span className="whitespace-nowrap">{theme === 'light' ? 'Mode sombre' : 'Mode clair'}</span>
        </button>
      </div>

      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col justify-between rounded-3xl bg-gradient-to-br from-[#064E3B] via-[#085C43] to-[#0B6E4F] p-7 text-white shadow-lg sm:p-9 lg:col-span-6">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
              Université Alassane Ouattara · Bouaké
            </p>
            <h1 className="font-display text-3xl leading-tight font-bold tracking-tight text-white sm:text-4xl">
              Le campus numérique unifié pour étudiants et administration.
            </h1>
            <p className="text-sm leading-relaxed text-emerald-50/90 sm:text-base">
              Centralisez les annonces officielles, la réservation d’amphithéâtres, l’emploi du
              temps, le guichet scolarité et les signalements techniques — même sans connexion.
            </p>

            <div className="grid gap-3 pt-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-white/10 p-3.5 ring-1 ring-white/15">
                <CalendarDays className="h-4 w-4 text-amber-300" />
                <p className="mt-2 text-sm font-semibold">Salles & Emploi du temps</p>
                <p className="mt-0.5 text-xs text-emerald-100/80">
                  Créneaux en direct et export calendrier .ics
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 p-3.5 ring-1 ring-white/15">
                <FileCheck2 className="h-4 w-4 text-amber-300" />
                <p className="mt-2 text-sm font-semibold">Guichet Scolarité</p>
                <p className="mt-0.5 text-xs text-emerald-100/80">
                  Attestations, relevés et conventions suivis par ticket
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 p-3.5 ring-1 ring-white/15">
                <MapPin className="h-4 w-4 text-amber-300" />
                <p className="mt-2 text-sm font-semibold">Plan & Incidents GPS</p>
                <p className="mt-0.5 text-xs text-emerald-100/80">
                  Carte interactive des campus et maintenance technique
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 p-3.5 ring-1 ring-white/15">
                <WifiOff className="h-4 w-4 text-amber-300" />
                <p className="mt-2 text-sm font-semibold">Architecture Offline-First</p>
                <p className="mt-0.5 text-xs text-emerald-100/80">
                  File FIFO idempotente et résolution des conflits
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 border-t border-white/15 pt-5">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-200">
              <ShieldCheck className="h-4 w-4" />
              <span>Accès direct · Comptes de démonstration</span>
            </div>
            <div className="space-y-2">
              {DEMO_ACCOUNTS.map((rec) => (
                <button
                  key={rec.user.id}
                  type="button"
                  onClick={() => handleQuickLogin(rec.user.email, rec.password)}
                  className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl bg-white/10 px-3.5 py-2 text-left transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {rec.user.fullName}
                    </p>
                    <p className="truncate font-mono-tabular text-xs text-emerald-100/80">
                      {rec.user.email} · {rec.tagline}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-amber-300" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-center rounded-3xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-[#11181F] sm:p-9 lg:col-span-6">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              {mode === 'login' ? 'Connexion au portail' : 'Créer un compte étudiant'}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Utilisez votre adresse universitaire @campus-uao.ci ou choisissez un compte de démonstration.
            </p>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setFieldErrors({});
                setFormError(null);
              }}
              className={`min-h-11 rounded-lg px-4 text-sm font-semibold transition ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Connexion
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setFieldErrors({});
                setFormError(null);
              }}
              className={`min-h-11 rounded-lg px-4 text-sm font-semibold transition ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Inscription
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === 'register' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="auth-fullname"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    Nom complet
                  </label>
                  <input
                    id="auth-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ex. Awa Koné"
                    className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:border-[#0B6E4F] focus:ring-2 focus:ring-[#0B6E4F]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  {fieldErrors.fullName && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{fieldErrors.fullName}</p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="auth-group"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    Filière / Groupe (optionnel)
                  </label>
                  <input
                    id="auth-group"
                    type="text"
                    value={group}
                    onChange={(e) => setGroup(e.target.value)}
                    placeholder="Ex. M2-INFO"
                    className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:border-[#0B6E4F] focus:ring-2 focus:ring-[#0B6E4F]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Adresse email universitaire
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="etudiant1@campus-uao.ci"
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:border-[#0B6E4F] focus:ring-2 focus:ring-[#0B6E4F]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Mot de passe
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? '8 caractères min., 1 lettre et 1 chiffre' : '••••••••'}
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white pr-11 pl-3.5 text-sm text-slate-900 outline-none transition focus:border-[#0B6E4F] focus:ring-2 focus:ring-[#0B6E4F]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-0 right-0 flex h-11 w-11 items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{fieldErrors.password}</p>
              )}
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
              >
                {formError}
              </div>
            )}

            <button
              type="submit"
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] px-4 text-sm font-semibold text-white transition hover:bg-[#08553D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B6E4F]"
            >
              {mode === 'login' ? (
                <>
                  <KeyRound className="h-4 w-4" />
                  <span>Se connecter</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  <span>Créer mon compte étudiant</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
