export const BANK_DETAILS = {
  iban: process.env.NEXT_PUBLIC_BANK_IBAN || "",
  bic: process.env.NEXT_PUBLIC_BANK_BIC || "",
  beneficiary: process.env.NEXT_PUBLIC_BANK_BENEFICIARY || "",
};

export function isBankTransferConfigured() {
  return /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(BANK_DETAILS.iban.replace(/\s/g, "")) &&
    Boolean(BANK_DETAILS.bic && BANK_DETAILS.beneficiary);
}
