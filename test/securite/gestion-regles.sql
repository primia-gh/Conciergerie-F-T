-- Règles de l'outil de gestion imposées par la base (migrations 0027 à 0039).
-- À rejouer sur la base de dev, puis sur la production, après ces migrations.
-- Le bloc se termine VOLONTAIREMENT par une erreur « RESULTAT : … » qui annule
-- toutes ses écritures (comme journal-immuable.sql) : chaque point doit dire (ok).

do $$
declare
  v_proprio uuid; v_logement uuid; v_presta uuid; v_resa uuid; v_menage uuid; v_incident uuid; v_doc uuid;
  r text := '';
begin
  insert into proprietaire (nom) values ('Essai') returning id into v_proprio;
  insert into logement (proprietaire_id, nom, adresse) values (v_proprio, 'Essai', 'Adresse') returning id into v_logement;
  insert into prestataire (nom, metier) values ('Essai', 'Ménage') returning id into v_presta;

  -- 1. Une réservation de plateforme n'existe qu'une fois ; les réservations directes ne sont pas concernées.
  insert into reservation (logement_id, canal, identifiant_externe, date_arrivee, date_depart) values (v_logement, 'airbnb', 'uid-1', '2026-06-01', '2026-06-05') returning id into v_resa;
  begin
    insert into reservation (logement_id, canal, identifiant_externe, date_arrivee, date_depart) values (v_logement, 'airbnb', 'uid-1', '2026-06-01', '2026-06-06');
    r := r || 'doublon de reservation=ACCEPTE(ERREUR); ';
  exception when unique_violation then r := r || 'doublon de reservation=refuse(ok); ';
  end;
  insert into reservation (logement_id, canal, date_arrivee, date_depart) values (v_logement, 'direct', '2026-07-01', '2026-07-05'), (v_logement, 'direct', '2026-08-01', '2026-08-05');
  r := r || 'deux reservations directes=acceptees(ok); ';

  -- 2. Un seul ménage par réservation.
  insert into menage (logement_id, reservation_id, date) values (v_logement, v_resa, '2026-06-05') returning id into v_menage;
  begin
    insert into menage (logement_id, reservation_id, date) values (v_logement, v_resa, '2026-06-05');
    r := r || 'deuxieme menage du sejour=ACCEPTE(ERREUR); ';
  exception when unique_violation then r := r || 'deuxieme menage du sejour=refuse(ok); ';
  end;
  begin
    update menage set note_qualite = 7 where id = v_menage;
    r := r || 'note de menage 7=ACCEPTEE(ERREUR); ';
  exception when check_violation then r := r || 'note de menage 7=refusee(ok); ';
  end;

  -- 3. Une photo a exactement un rattachement.
  insert into incident (logement_id, type, description) values (v_logement, 'panne', 'Essai') returning id into v_incident;
  insert into photo_gestion (logement_id, chemin, auteur) values (v_logement, 'logements/essai/1.jpg', 'gerant');
  begin
    insert into photo_gestion (chemin, auteur) values ('essai/2.jpg', 'gerant');
    r := r || 'photo sans rattachement=ACCEPTEE(ERREUR); ';
  exception when check_violation then r := r || 'photo sans rattachement=refusee(ok); ';
  end;
  begin
    insert into photo_gestion (logement_id, incident_id, chemin, auteur) values (v_logement, v_incident, 'essai/3.jpg', 'gerant');
    r := r || 'photo a deux rattachements=ACCEPTEE(ERREUR); ';
  exception when check_violation then r := r || 'photo a deux rattachements=refusee(ok); ';
  end;

  -- 4. Avis et stocks bornés.
  begin
    insert into avis (logement_id, source, note, date_avis) values (v_logement, 'airbnb', 6, '2026-06-06');
    r := r || 'avis note 6=ACCEPTE(ERREUR); ';
  exception when check_violation then r := r || 'avis note 6=refuse(ok); ';
  end;
  begin
    insert into stock_article (nom, categorie, quantite) values ('Essai', 'linge', -1);
    r := r || 'stock negatif=ACCEPTE(ERREUR); ';
  exception when check_violation then r := r || 'stock negatif=refuse(ok); ';
  end;

  -- 5. Une seule ligne de réglages de facturation.
  begin
    insert into parametre_facturation (id) values (2);
    r := r || 'deuxieme ligne de reglages=ACCEPTEE(ERREUR); ';
  exception when check_violation then r := r || 'deuxieme ligne de reglages=refusee(ok); ';
  end;

  -- 6. Numérotation : 1, 2, puis 1 pour un autre type.
  if numero_facturation_suivant('ZZ', 2099) = 1 and numero_facturation_suivant('ZZ', 2099) = 2 and numero_facturation_suivant('ZY', 2099) = 1 then
    r := r || 'numerotation 1,2 puis 1=ok(ok); ';
  else
    r := r || 'numerotation=FAUSSE(ERREUR); ';
  end if;

  -- 7. Un document émis : règlement modifiable, tout le reste figé, suppression interdite.
  insert into document_facturation (type, numero, periode, proprietaire_id, contenu, total) values ('releve_proprietaire', 'ZZ-2099-0001', '2099-01', v_proprio, '{}'::jsonb, 100) returning id into v_doc;
  update document_facturation set paye_le = now() where id = v_doc;
  r := r || 'reglement d''un document=accepte(ok); ';
  begin
    update document_facturation set total = 1 where id = v_doc;
    r := r || 'modification d''un document=ACCEPTEE(ERREUR); ';
  exception when others then r := r || 'modification d''un document=refusee(ok); ';
  end;
  begin
    delete from document_facturation where id = v_doc;
    r := r || 'suppression d''un document=ACCEPTEE(ERREUR); ';
  exception when others then r := r || 'suppression d''un document=refusee(ok); ';
  end;
  begin
    insert into document_facturation (type, numero, periode, proprietaire_id, contenu, total) values ('releve_proprietaire', 'ZZ-2099-0002', '2099-01', v_proprio, '{}'::jsonb, 100);
    r := r || 'deuxieme releve du mois=ACCEPTE(ERREUR); ';
  exception when unique_violation then r := r || 'deuxieme releve du mois=refuse(ok); ';
  end;
  begin
    insert into document_facturation (type, numero, periode, proprietaire_id, prestataire_id, contenu, total) values ('releve_prestataire', 'ZZ-2099-0003', '2099-02', v_proprio, v_presta, '{}'::jsonb, 100);
    r := r || 'document a deux tiers=ACCEPTE(ERREUR); ';
  exception when check_violation then r := r || 'document a deux tiers=refuse(ok); ';
  end;

  -- 8. Émission en une seule opération (migration 0039) : un second document pour le
  --    même mois est refusé ET ne consomme pas de numéro (numérotation sans trou).
  declare
    v_numero text; v_avant integer; v_apres integer;
  begin
    select numero into v_numero from emettre_document_facturation('releve_prestataire', 'ZX', 2099, '2099-03', null, v_presta, '{}'::jsonb, 10);
    select dernier into v_avant from compteur_facturation where prefixe = 'ZX' and annee = 2099;
    begin
      perform emettre_document_facturation('releve_prestataire', 'ZX', 2099, '2099-03', null, v_presta, '{}'::jsonb, 10);
      r := r || 'double emission=ACCEPTEE(ERREUR); ';
    exception when unique_violation then
      select dernier into v_apres from compteur_facturation where prefixe = 'ZX' and annee = 2099;
      if v_numero = 'ZX-2099-0001' and v_avant = 1 and v_apres = 1 then
        r := r || 'double emission=refusee, numero non consomme(ok); ';
      else
        r := r || 'double emission=NUMERO PERDU(ERREUR); ';
      end if;
    end;
  end;

  raise exception 'RESULTAT : %', r;
end $$;
