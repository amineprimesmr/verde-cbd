-- Les comptes créés avec une adresse de cette liste deviennent administrateurs.
-- La connexion se fait par lien magique : le gérant ouvre /admin, saisit son e-mail, clique le lien.
CREATE TABLE IF NOT EXISTS public.admin_emails (
  email TEXT PRIMARY KEY CHECK (email = lower(email))
);
ALTER TABLE public.admin_emails ENABLE ROW LEVEL SECURITY; -- aucune politique : invisible depuis le site

INSERT INTO public.admin_emails (email) VALUES ('sylvain.pigeont@gmx.fr') ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, first_name, last_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'first_name',
    NEW.raw_user_meta_data->>'last_name',
    CASE WHEN EXISTS (SELECT 1 FROM public.admin_emails a WHERE a.email = lower(NEW.email))
      THEN 'admin' ELSE 'customer' END
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Comptes déjà existants.
UPDATE public.profiles p SET role = 'admin'
FROM public.admin_emails a WHERE lower(p.email) = a.email;
