const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HAS_LETTER = /[A-Za-z]/;
const HAS_DIGIT = /[0-9]/;

export function validateEmail(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "L'adresse email est requise.";
  if (!EMAIL_REGEX.test(trimmed)) return 'Format email invalide (ex. nom@campus-uao.ci).';
  return null;
}

export function validateRequired(value: string, label = 'Ce champ'): string | null {
  if (!value.trim()) return `${label} est requis.`;
  return null;
}

export function validateNewPassword(value: string): string | null {
  if (!value) return 'Le mot de passe est requis.';
  if (value.length < 8) return 'Au moins 8 caractères requis.';
  if (!HAS_LETTER.test(value) || !HAS_DIGIT.test(value)) {
    return 'Doit contenir au moins une lettre et un chiffre.';
  }
  return null;
}

export function validateMinLength(value: string, min: number, label = 'Ce champ'): string | null {
  if (value.trim().length < min) {
    return `${label} doit contenir au moins ${min} caractères.`;
  }
  return null;
}
