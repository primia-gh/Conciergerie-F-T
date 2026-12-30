-- Écrite à la main. Le prestataire attitré d'un logement doit exister ; s'il
-- est supprimé, le logement n'a simplement plus de prestataire attitré.
-- (Absente de schema.ts pour éviter une référence circulaire entre
-- `logement` et `prestataire` dans ce fichier.)
alter table public.logement
  add constraint logement_prestataire_menage_id_prestataire_id_fk
  foreign key (prestataire_menage_id) references public.prestataire(id) on delete set null;

-- `prestataire` et `menage` ont déjà leurs règles d'accès (migration 0016 :
-- Gérant seul). La page du prestataire (/equipe/<jeton>) passe par la clé de
-- service côté serveur, après vérification du jeton : aucune règle à ajouter.
