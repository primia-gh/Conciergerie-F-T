-- Ce qu'un compte autre que le Gérant peut faire en appelant l'API de Supabase
-- sans passer par le site (depuis la séparation d'avec Premium, 2026-09-27).
-- À rejouer sur la base de travail, puis sur la production, après chaque migration.
--
-- Le script crée un compte temporaire « en attente », puis joue ce compte et
-- un visiteur anonyme. Il se termine VOLONTAIREMENT par une erreur « RESULTAT :
-- … » qui annule TOUT ce qu'il a écrit (compte compris) : aucune donnée de test
-- ne reste. Résultat attendu : tous les contrôles à « refuse(ok) » ou « vide(ok) ».

do $$
declare
  r text := '';
  n integer;
  v_compte uuid := gen_random_uuid();
  t text;
begin
  -- Mise en place, en tant qu'administrateur de la base (appelant de confiance).
  insert into auth.users (id, aud, role, email)
    values (v_compte, 'authenticated', 'authenticated', 'test-droits-attente@example.invalid');
  select count(*) into n from public.profiles where id = v_compte and role = 'en_attente';
  r := r || case when n = 1 then 'nouveau compte en attente=ok; ' else 'nouveau compte en attente=ECHEC; ' end;
  -- De quoi vérifier qu'il ne voit rien : une ligne dans chaque table sensible.
  insert into public.proprietaire (nom) values ('Propriétaire de test');
  insert into public.action (type, decision, auteur) values ('test_droits', 'ligne de test', 'test');

  -- À partir d'ici : une requête d'API de ce compte, avec son jeton.
  perform set_config('request.jwt.claims', json_build_object('sub', v_compte, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', v_compte::text, true);
  execute 'set local role authenticated';

  -- Lecture : rien des données de F&T.
  foreach t in array array[
    'proprietaire', 'bien_prospect', 'logement', 'secret_logement', 'reservation', 'voyageur',
    'message_agent', 'action', 'regle', 'incident', 'prestataire', 'menage', 'fiche_connaissance',
    'rendez_vous', 'lien_acces', 'demande'
  ] loop
    execute format('select count(*) from public.%I', t) into n;
    r := r || format('lire %s=%s; ', t, case when n = 0 then 'vide(ok)' else n || ' ligne(s)(ECHEC)' end);
  end loop;

  -- Son propre profil : visible (le site en a besoin), jamais modifiable.
  select count(*) into n from public.profiles;
  r := r || case when n = 1 then 'lire son profil seulement=ok; ' else 'lire les profils=' || n || '(ECHEC); ' end;
  begin
    update public.profiles set role = 'admin' where id = v_compte;
    get diagnostics n = row_count;
    r := r || case when n = 0 then 'se donner admin=refuse(ok); ' else 'se donner admin=PASSE(ECHEC); ' end;
  exception when insufficient_privilege then r := r || 'se donner admin=refuse(ok); ';
  end;
  begin
    insert into public.profiles (id, role) values (gen_random_uuid(), 'admin');
    r := r || 'creer un profil admin=PASSE(ECHEC); ';
  exception when insufficient_privilege or foreign_key_violation then r := r || 'creer un profil admin=refuse(ok); ';
  end;

  -- Écriture : rien.
  begin
    insert into public.proprietaire (nom) values ('Intrus');
    r := r || 'ecrire un proprietaire=PASSE(ECHEC); ';
  exception when insufficient_privilege then r := r || 'ecrire un proprietaire=refuse(ok); ';
  end;
  begin
    insert into public.action (type, decision, auteur) values ('intrusion', 'x', 'intrus');
    r := r || 'ecrire au journal=PASSE(ECHEC); ';
  exception when insufficient_privilege then r := r || 'ecrire au journal=refuse(ok); ';
  end;
  begin
    update public.regle set niveau_autonomie = 'agit_seul';
    get diagnostics n = row_count;
    r := r || case when n = 0 then 'changer une autonomie=refuse(ok); ' else 'changer une autonomie=PASSE(ECHEC); ' end;
  exception when insufficient_privilege then r := r || 'changer une autonomie=refuse(ok); ';
  end;

  -- Visiteur anonyme (sans compte).
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  perform set_config('request.jwt.claim.sub', '', true);
  execute 'set local role anon';
  -- Les règles d'accès appellent current_app_role(), interdite aux anonymes :
  -- la lecture échoue (refus) au lieu de renvoyer une liste vide. Les deux vont.
  begin
    select count(*) into n from public.regle;
    r := r || case when n = 0 then 'anonyme lit les regles=vide(ok); ' else 'anonyme lit les regles=ECHEC; ' end;
  exception when insufficient_privilege then r := r || 'anonyme lit les regles=refuse(ok); ';
  end;
  begin
    perform public.current_app_role();
    r := r || 'anonyme appelle current_app_role=PASSE(ECHEC); ';
  exception when insufficient_privilege then r := r || 'anonyme appelle current_app_role=refuse(ok); ';
  end;

  raise exception 'RESULTAT : %', r;
end $$;
