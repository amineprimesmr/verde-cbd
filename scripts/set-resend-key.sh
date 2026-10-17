#!/bin/zsh
# Enregistre la clé Resend dans .env.local et en production Vercel, sans l'afficher.
cd "$(dirname "$0")/.." || exit 1
printf "Colle ta clé Resend puis Entrée : "
read -rs K
echo
[ -z "$K" ] && { echo "❌ Clé vide, rien n'a été modifié."; exit 1; }
sed -i '' '/^RESEND_API_KEY=/d' .env.local
echo "RESEND_API_KEY=\"$K\"" >> .env.local
npx vercel env rm RESEND_API_KEY production --yes >/dev/null 2>&1
printf '%s' "$K" | npx vercel env add RESEND_API_KEY production >/dev/null || { echo "❌ Échec Vercel"; exit 1; }
unset K
echo "✅ Clé enregistrée en local et sur Vercel. Tu peux dire « c'est fait » à Claude."
