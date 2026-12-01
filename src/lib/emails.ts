import { getResend, FROM_EMAIL, CONTACT_INBOX_EMAIL, ORDER_NOTIFICATION_EMAIL } from "@/lib/resend";
import { formatPrice } from "@/lib/utils";
import { createOrderAccessToken } from "@/lib/order-access";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

interface OrderConfirmationItem {
  product_name: string;
  quantity: number;
  unit_price_cents: number;
  total_cents?: number;
}

export async function sendOrderConfirmationEmail(params: {
  to: string;
  orderNumber: string;
  items: OrderConfirmationItem[];
  totalCents: number;
}) {
  const resend = getResend();
  if (!resend) return;

  const itemsHtml = params.items
    .map(
      (item) =>
        `<tr><td style="padding:8px 0;">${escapeHtml(item.product_name)} × ${item.quantity}</td><td style="padding:8px 0;text-align:right;">${formatPrice(item.total_cents ?? item.unit_price_cents * item.quantity)}</td></tr>`
    )
    .join("");

  const trackingUrl = `${process.env.NEXT_PUBLIC_SITE_URL}/commande/${encodeURIComponent(params.orderNumber)}?token=${createOrderAccessToken(params.orderNumber)}`;
  const result = await resend.emails.send({
    from: FROM_EMAIL,
    to: params.to,
    subject: `Confirmation de commande ${params.orderNumber} — Impact Flower`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;">
        <h1 style="font-size:20px;">Merci pour votre commande !</h1>
        <p>Votre commande <strong>${params.orderNumber}</strong> a bien été enregistrée.</p>
        <table style="width:100%;border-collapse:collapse;margin-top:16px;">
          ${itemsHtml}
          <tr><td style="padding:8px 0;font-weight:bold;border-top:1px solid #eee;">Total</td><td style="padding:8px 0;text-align:right;font-weight:bold;border-top:1px solid #eee;">${formatPrice(params.totalCents)}</td></tr>
        </table>
        <p><a href="${escapeHtml(trackingUrl)}">Consulter ma commande</a></p>
        <p style="margin-top:24px;color:#666;font-size:13px;">Impact Flower — Vous recevrez un email dès l'expédition de votre commande.</p>
      </div>
    `,
  });
  if (result.error) console.error("Order confirmation email failed:", result.error.message);
}

/** Prévient la boutique qu'une commande vient d'être payée et doit être expédiée. */
export async function sendNewOrderNotificationEmail(params: {
  orderNumber: string;
  items: OrderConfirmationItem[];
  totalCents: number;
  shippingCents: number;
  customerEmail: string;
  shipping: {
    name: string;
    company?: string | null;
    line1: string;
    line2?: string | null;
    postalCode: string;
    city: string;
    country: string;
    phone?: string | null;
  };
  notes?: string | null;
}) {
  const resend = getResend();
  if (!resend) return;

  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://impactflower.fr";
  const s = params.shipping;
  const itemsHtml = params.items
    .map(
      (item) =>
        `<tr><td style="padding:6px 0;">${escapeHtml(item.product_name)} × ${item.quantity}</td><td style="padding:6px 0;text-align:right;">${formatPrice(item.total_cents ?? item.unit_price_cents * item.quantity)}</td></tr>`
    )
    .join("");
  const address = [s.name, s.company, s.line1, s.line2, `${s.postalCode} ${s.city}`, s.country, s.phone]
    .filter(Boolean)
    .map((l) => escapeHtml(String(l)))
    .join("<br />");

  const result = await resend.emails.send({
    from: FROM_EMAIL,
    to: ORDER_NOTIFICATION_EMAIL,
    replyTo: params.customerEmail,
    subject: `Nouvelle commande ${params.orderNumber} — ${formatPrice(params.totalCents)}`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:0 auto;">
        <h1 style="font-size:20px;">Nouvelle commande payée</h1>
        <p>Commande <strong>${escapeHtml(params.orderNumber)}</strong>, à préparer et expédier.</p>
        <table style="width:100%;border-collapse:collapse;margin-top:12px;">
          ${itemsHtml}
          <tr><td style="padding:6px 0;color:#666;">Livraison</td><td style="padding:6px 0;text-align:right;color:#666;">${formatPrice(params.shippingCents)}</td></tr>
          <tr><td style="padding:8px 0;font-weight:bold;border-top:1px solid #eee;">Total payé</td><td style="padding:8px 0;text-align:right;font-weight:bold;border-top:1px solid #eee;">${formatPrice(params.totalCents)}</td></tr>
        </table>
        <h2 style="font-size:15px;margin-top:20px;">Adresse de livraison</h2>
        <p style="line-height:1.5;">${address}</p>
        <p>Client : ${escapeHtml(params.customerEmail)}</p>
        ${params.notes ? `<p>Note du client : ${escapeHtml(params.notes)}</p>` : ""}
        <p style="margin-top:20px;"><a href="${site}/admin/commandes" style="background:#1f4d2e;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;">Ouvrir le portail admin</a></p>
        <p style="color:#666;font-size:13px;">Ouvrez la commande dans le portail, imprimez le bon de préparation, déposez le colis à La Poste puis saisissez le numéro de suivi : le client le reçoit par e-mail.</p>
      </div>
    `,
  });
  if (result.error) console.error("New order notification email failed:", result.error.message);
}

/** Informe le client que son colis est parti, avec le lien de suivi Colissimo. */
export async function sendShippingEmail(params: {
  to: string;
  firstName: string;
  orderNumber: string;
  trackingNumber: string;
  trackingUrl: string;
  carrier?: string;
}) {
  const resend = getResend();
  if (!resend) return;

  const result = await resend.emails.send({
    from: FROM_EMAIL,
    to: params.to,
    replyTo: ORDER_NOTIFICATION_EMAIL !== FROM_EMAIL ? ORDER_NOTIFICATION_EMAIL : undefined,
    subject: `Votre commande ${params.orderNumber} est expédiée — Impact Flower`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;">
        <h1 style="font-size:20px;">Votre colis est en route</h1>
        <p>Bonjour ${escapeHtml(params.firstName)},</p>
        <p>Votre commande <strong>${escapeHtml(params.orderNumber)}</strong> vient d'être confiée à ${escapeHtml(params.carrier ?? "Colissimo")}.</p>
        <p>Numéro de suivi : <strong>${escapeHtml(params.trackingNumber)}</strong></p>
        ${params.trackingUrl ? `<p style="margin-top:20px;"><a href="${escapeHtml(params.trackingUrl)}" style="background:#1f4d2e;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;">Suivre mon colis</a></p>` : ""}
        <p style="margin-top:24px;color:#666;font-size:13px;">Merci pour votre confiance. Impact Flower</p>
      </div>
    `,
  });
  if (result.error) console.error("Shipping email failed:", result.error.message);
}

/** Lien de connexion (remplace l'e-mail intégré de Supabase). Renvoie false en cas d'échec. */
export async function sendLoginLinkEmail(params: { to: string; url: string }): Promise<boolean> {
  const resend = getResend();
  if (!resend) return false;
  const result = await resend.emails.send({
    from: FROM_EMAIL,
    to: params.to,
    subject: "Votre lien de connexion — Impact Flower",
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;">
        <h1 style="font-size:20px;">Connexion à Impact Flower</h1>
        <p>Cliquez sur le bouton pour vous connecter. Le lien est valable une heure et ne sert qu'une fois.</p>
        <p style="margin:24px 0;"><a href="${escapeHtml(params.url)}" style="background:#1f4d2e;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none;">Me connecter</a></p>
        <p style="color:#666;font-size:13px;">Vous n'avez rien demandé ? Ignorez cet e-mail, personne ne pourra se connecter sans ce lien.</p>
      </div>
    `,
  });
  if (result.error) {
    console.error("Login link email failed:", result.error.message);
    return false;
  }
  return true;
}

export async function sendContactNotificationEmail(params: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  const resend = getResend();
  if (!resend) throw new Error("Le service de contact est momentanément indisponible.");

  const result = await resend.emails.send({
    from: FROM_EMAIL,
    to: CONTACT_INBOX_EMAIL,
    replyTo: params.email,
    subject: `[Contact] ${params.subject}`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;">
        <p><strong>De :</strong> ${escapeHtml(params.name)} (${escapeHtml(params.email)})</p>
        <p><strong>Sujet :</strong> ${escapeHtml(params.subject)}</p>
        <p style="white-space:pre-wrap;margin-top:16px;">${escapeHtml(params.message)}</p>
      </div>
    `,
  });
  if (result.error) throw new Error("Le message n'a pas pu être envoyé.");
}

export async function sendNewsletterWelcomeEmail(email: string) {
  const resend = getResend();
  if (!resend) return;

  await resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: "Bienvenue chez Impact Flower",
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;">
        <h1 style="font-size:20px;">Bienvenue !</h1>
        <p>Merci de vous être inscrit à notre newsletter. Vous recevrez nos meilleures offres et nouveautés CBD en avant-première.</p>
      </div>
    `,
  });
}
