-- Écrite à la main (comme 0030). Le remplaçant d'un logement doit exister ; s'il
-- est supprimé, le logement n'a simplement plus de remplaçant.
alter table public.logement
  add constraint logement_prestataire_remplacant_id_prestataire_id_fk
  foreign key (prestataire_remplacant_id) references public.prestataire(id) on delete set null;

-- Bornes vérifiées par la base elle-même, en plus du site.
alter table public.logement add constraint logement_photos_menage_min check (photos_menage_min between 0 and 8);
alter table public.logement add constraint logement_checklist_menage check (checklist_menage is null or char_length(checklist_menage) <= 3000);
