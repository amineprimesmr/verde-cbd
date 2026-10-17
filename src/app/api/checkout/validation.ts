import { z } from "zod";

const nonEmpty = (min: number, msg: string) => z.string().trim().min(min, msg).max(200, msg);

const contactSchema = z.object({
  billing_same_as_shipping: z.boolean(),
  age_confirmed: z.literal(true),
  terms_accepted: z.literal(true),
  billing_first_name: z.string().max(200).optional(),
  billing_last_name: z.string().max(200).optional(),
  billing_address_line1: z.string().max(200).optional(),
  billing_city: z.string().max(200).optional(),
  billing_postal_code: z.string().optional(),
  email: z.string().trim().email("Adresse e-mail invalide"),
  shipping_first_name: nonEmpty(2, "Prénom requis"),
  shipping_last_name: nonEmpty(2, "Nom requis"),
  shipping_address_line1: nonEmpty(5, "Adresse de livraison requise"),
  shipping_city: nonEmpty(2, "Ville requise"),
  shipping_postal_code: z.string().trim().regex(/^\d{5}$/, "Code postal invalide"),
  shipping_phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s.-]{8,18}$/, "Numéro de téléphone invalide"),
}).superRefine((data, ctx) => {
  if (data.billing_same_as_shipping) return;
  for (const field of ["billing_first_name", "billing_last_name", "billing_address_line1", "billing_city"] as const) {
    if ((data[field]?.trim().length ?? 0) < 2) ctx.addIssue({ code: "custom", path: [field], message: "Adresse de facturation incomplète" });
  }
  if (!/^\d{5}$/.test(data.billing_postal_code ?? "")) ctx.addIssue({ code: "custom", path: ["billing_postal_code"], message: "Code postal de facturation invalide" });
});

/** Valide les coordonnées de commande côté serveur. Renvoie un message ou null. */
export function validateCheckoutContact(body: unknown): string | null {
  const parsed = contactSchema.safeParse(body);
  if (parsed.success) return null;
  return parsed.error.issues[0]?.message ?? "Informations de commande invalides";
}
