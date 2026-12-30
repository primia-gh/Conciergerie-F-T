-- Écrite à la main (comme 0036). Émission d'un document en une seule opération :
-- le numéro est pris ET le document enregistré dans la même transaction. Si
-- l'enregistrement échoue (double clic, document déjà émis pour ce mois), le
-- numéro n'est pas consommé : la numérotation reste sans trou.
-- Exécutée avec les droits de l'appelant : seul le Gérant passe les règles d'accès.
create or replace function public.emettre_document_facturation(
  p_type text,
  p_prefixe text,
  p_annee integer,
  p_periode text,
  p_proprietaire uuid,
  p_prestataire uuid,
  p_contenu jsonb,
  p_total numeric
)
returns table (id uuid, numero text)
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_rang integer;
  v_numero text;
  v_id uuid;
begin
  v_rang := public.numero_facturation_suivant(p_prefixe, p_annee);
  v_numero := p_prefixe || '-' || p_annee::text || '-' || lpad(v_rang::text, 4, '0');
  insert into public.document_facturation (type, numero, periode, proprietaire_id, prestataire_id, contenu, total)
  values (p_type, v_numero, p_periode, p_proprietaire, p_prestataire, p_contenu, p_total)
  returning document_facturation.id into v_id;
  return query select v_id, v_numero;
end;
$$;

-- Conseil de Supabase : une fonction doit fixer son chemin de recherche.
alter function public.document_facturation_fige() set search_path = public;
