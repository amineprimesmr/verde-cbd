"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { LogoMark } from "@/components/layout/logo";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { checkBirthDate, isAgeGateExempt, rememberAgeVerified } from "@/lib/age-gate";

const FIELDS = [
  { name: "day", label: "Jour", placeholder: "JJ", maxLength: 2, autoComplete: "bday-day" },
  { name: "month", label: "Mois", placeholder: "MM", maxLength: 2, autoComplete: "bday-month" },
  { name: "year", label: "Année", placeholder: "AAAA", maxLength: 4, autoComplete: "bday-year" },
] as const;

type FieldName = (typeof FIELDS)[number]["name"];

export function AgeGate() {
  const pathname = usePathname();
  const [values, setValues] = useState<Record<FieldName, string>>({ day: "", month: "", year: "" });
  const [status, setStatus] = useState<"form" | "invalid" | "minor" | "verified">("form");
  const gateRef = useRef<HTMLDivElement>(null);
  const inputRefs = useRef<Partial<Record<FieldName, HTMLInputElement | null>>>({});
  const isOpen = status !== "verified" && !isAgeGateExempt(pathname);

  // Le contenu reste dans le HTML (robots, validation Mollie) mais hors d'atteinte du visiteur.
  useEffect(() => {
    if (!isOpen || document.documentElement.classList.contains("age-ok")) return;
    const gate = gateRef.current;
    const siblings = Array.from(document.body.children).filter((el) => el !== gate);
    siblings.forEach((el) => el.setAttribute("inert", ""));
    inputRefs.current.day?.focus();
    return () => siblings.forEach((el) => el.removeAttribute("inert"));
  }, [isOpen]);

  if (!isOpen) return null;

  function updateField(name: FieldName, raw: string, maxLength: number) {
    const value = raw.replace(/\D/g, "").slice(0, maxLength);
    setValues((current) => ({ ...current, [name]: value }));
    if (status === "invalid") setStatus("form");
    if (value.length === maxLength && name !== "year") {
      inputRefs.current[name === "day" ? "month" : "year"]?.focus();
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const result = checkBirthDate(Number(values.day), Number(values.month), Number(values.year));
    if (result === "adult") {
      rememberAgeVerified();
      setStatus("verified");
      return;
    }
    setStatus(result);
  }

  return (
    <div
      ref={gateRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-title"
      // Hors des extraits Google : le texte de la modale n'est pas le contenu de la page.
      data-nosnippet=""
      className="age-gate fixed inset-0 z-[1000] overflow-y-auto bg-foreground/70 backdrop-blur-md"
    >
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl bg-background p-6 text-center shadow-xl sm:p-8">
          <div className="flex justify-center">
            <LogoMark />
          </div>

          {status === "minor" ? (
            <div role="alert">
              <h2 id="age-gate-title" className="mt-6 font-display text-2xl text-foreground">
                Accès refusé
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-foreground/70">
                Ce site et ses produits sont réservés aux personnes de 18 ans et plus. Vous ne
                pouvez pas y accéder.
              </p>
              <div className="mt-6 flex flex-col gap-2">
                <Button asChild size="lg">
                  <a href="https://www.google.fr">Quitter le site</a>
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setValues({ day: "", month: "", year: "" });
                    setStatus("form");
                  }}
                >
                  Corriger ma date de naissance
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <h2 id="age-gate-title" className="mt-6 font-display text-2xl text-foreground">
                Vérification de votre âge
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-foreground/70">
                Impact Flower vend des produits à base de CBD, réservés aux personnes majeures.
                Indiquez votre date de naissance pour accéder au site.
              </p>

              <fieldset className="mt-6">
                <legend className="sr-only">Date de naissance</legend>
                <div className="grid grid-cols-[1fr_1fr_1.4fr] gap-3">
                  {FIELDS.map(({ name, label, placeholder, maxLength, autoComplete }) => (
                    <label key={name} className="text-left text-xs font-medium text-foreground/70">
                      {label}
                      <Input
                        ref={(el) => {
                          inputRefs.current[name] = el;
                        }}
                        value={values[name]}
                        onChange={(event) => updateField(name, event.target.value, maxLength)}
                        placeholder={placeholder}
                        inputMode="numeric"
                        autoComplete={autoComplete}
                        aria-invalid={status === "invalid"}
                        className="mt-1 text-center text-base"
                      />
                    </label>
                  ))}
                </div>
              </fieldset>

              {status === "invalid" && (
                <p role="alert" className="mt-3 text-sm text-red-600">
                  Date de naissance invalide.
                </p>
              )}

              <Button type="submit" size="lg" className="mt-6 w-full">
                Entrer sur le site
              </Button>
            </form>
          )}

          <p className="mt-6 text-xs leading-relaxed text-foreground/60">
            Votre date de naissance n&apos;est ni enregistrée ni transmise : seul un cookie garde
            votre confirmation pendant 30 jours.
          </p>
          <p className="mt-2 text-xs text-foreground/60">
            <Link href="/mentions-legales" className="underline">Mentions légales</Link>
            {" · "}
            <Link href="/cgv" className="underline">CGV</Link>
            {" · "}
            <Link href="/politique-cookies" className="underline">Cookies</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
