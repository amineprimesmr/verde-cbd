export const AGE_COOKIE = "impact_age_ok";
const AGE_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;
const LEGAL_AGE = 18;

/** Masque l'écran avant le premier rendu pour un visiteur déjà vérifié. */
export const AGE_GATE_INIT_SCRIPT = `if(document.cookie.split("; ").includes("${AGE_COOKIE}=1"))document.documentElement.classList.add("age-ok")`;

/** Pages légales consultables avant vérification (liées depuis l'écran d'âge). */
export function isAgeGateExempt(pathname: string): boolean {
  return ["/mentions-legales", "/cgv", "/politique-confidentialite", "/politique-cookies"].some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
}

export function rememberAgeVerified(): void {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${AGE_COOKIE}=1; Max-Age=${AGE_COOKIE_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
  document.documentElement.classList.add("age-ok");
}

export function checkBirthDate(
  day: number,
  month: number,
  year: number,
  now = new Date()
): "invalid" | "minor" | "adult" {
  const birth = new Date(year, month - 1, day);
  const isRealDate =
    birth.getFullYear() === year && birth.getMonth() === month - 1 && birth.getDate() === day;
  if (!isRealDate || year < 1900 || birth > now) return "invalid";
  const adultFrom = new Date(year + LEGAL_AGE, month - 1, day);
  return adultFrom <= now ? "adult" : "minor";
}
