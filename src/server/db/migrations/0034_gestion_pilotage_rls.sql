-- Écrite à la main (comme 0016, 0028 et 0032) : avis et stocks, Gérant seul.
alter table public.avis enable row level security;
create policy "avis_admin_all" on public.avis for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

alter table public.stock_article enable row level security;
create policy "stock_article_admin_all" on public.stock_article for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

-- Bornes vérifiées par la base elle-même, en plus du site.
alter table public.avis add constraint avis_note_bornes check (note between 1 and 5 and (note_proprete is null or note_proprete between 1 and 5));
alter table public.menage add constraint menage_note_qualite_bornes check (note_qualite is null or note_qualite between 1 and 5);
alter table public.stock_article add constraint stock_article_quantites_positives check (quantite >= 0 and seuil_alerte >= 0);
