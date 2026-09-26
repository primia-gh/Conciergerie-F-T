-- Ce qu'un utilisateur peut écrire dans ses propres lignes (migration 0027).
-- Le script se fait passer pour un client qui appelle l'API de Supabase sans
-- passer par le site, et tente ce que le site ne permet pas.
-- À rejouer sur la base de dev, puis sur la production, après chaque migration.
--
-- Il crée deux comptes temporaires, une demande, une proposition, un message ;
-- il se termine VOLONTAIREMENT par une erreur « RESULTAT : … » qui annule
-- TOUT ce qu'il a écrit (comptes compris) : aucune donnée de test ne reste.
-- Résultat attendu : tous les contrôles à « refuse(ok) » ou « accepte(ok) ».

do $$
declare
  r text := '';
  n integer;
  v_client uuid := gen_random_uuid();
  v_concierge uuid := gen_random_uuid();
  v_categorie uuid;
  v_demande uuid;
  v_proposition uuid;
  v_option uuid;
  v_message uuid;
  v_ancien_abonnement uuid;
  v_nouvelle uuid;
  v_ligne record;
begin
  -- Mise en place, en tant qu'administrateur de la base (appelant de confiance).
  insert into auth.users (id, aud, role, email) values
    (v_client, 'authenticated', 'authenticated', 'test-droits-client@example.invalid'),
    (v_concierge, 'authenticated', 'authenticated', 'test-droits-concierge@example.invalid');
  update public.profiles set role = 'concierge' where id = v_concierge;
  select id into v_categorie from public.categories limit 1;
  insert into public.requests (client_id, concierge_id, category_id, title, description, status)
    values (v_client, v_concierge, v_categorie, 'Test des droits', 'Demande créée par le script de test.', 'WAITING_CLIENT')
    returning id into v_demande;
  insert into public.proposals (request_id, concierge_id, status) values (v_demande, v_concierge, 'sent')
    returning id into v_proposition;
  insert into public.proposal_options (proposal_id, name, price) values (v_proposition, 'Option test', 100)
    returning id into v_option;
  insert into public.messages (request_id, sender_id, body) values (v_demande, v_concierge, 'Bonjour')
    returning id into v_message;
  insert into public.subscriptions (client_id, plan_id, status)
    select v_client, id, 'cancelled' from public.plans where code = 'vip'
    returning id into v_ancien_abonnement;

  -- À partir d'ici : une requête d'API du client, avec son jeton.
  perform set_config('request.jwt.claims', json_build_object('sub', v_client, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', v_client::text, true);
  execute 'set local role authenticated';

  -- profiles
  begin
    update public.profiles set first_name = 'Testeur' where id = v_client;
    get diagnostics n = row_count;
    r := r || case when n = 1 then 'changer son nom=accepte(ok); ' else 'changer son nom=aucune ligne(ECHEC); ' end;
  exception when insufficient_privilege then r := r || 'changer son nom=refuse(ECHEC); ';
  end;

  -- requests : modification
  begin
    update public.requests set priority = 'urgent' where id = v_demande;
    get diagnostics n = row_count;
    r := r || case when n = 0 then 'choisir sa priorite=aucune ligne(A VERIFIER); ' else 'choisir sa priorite=PASSE(ECHEC); ' end;
  exception when insufficient_privilege then r := r || 'choisir sa priorite=refuse(ok); ';
  end;
  begin
    update public.requests set status = 'COMPLETED' where id = v_demande;
    get diagnostics n = row_count;
    r := r || case when n = 0 then 'clore sa demande=aucune ligne(A VERIFIER); ' else 'clore sa demande=PASSE(ECHEC); ' end;
  exception when insufficient_privilege then r := r || 'clore sa demande=refuse(ok); ';
  end;

  -- proposal_options et proposals
  begin
    update public.proposal_options set price = 1 where id = v_option;
    get diagnostics n = row_count;
    r := r || case when n = 0 then 'changer un prix=aucune ligne(A VERIFIER); ' else 'changer un prix=PASSE(ECHEC); ' end;
  exception when insufficient_privilege then r := r || 'changer un prix=refuse(ok); ';
  end;
  begin
    update public.proposal_options set is_selected = true, client_feedback = 'Parfait' where id = v_option;
    get diagnostics n = row_count;
    r := r || case when n = 1 then 'choisir une option=accepte(ok); ' else 'choisir une option=aucune ligne(ECHEC); ' end;
  exception when insufficient_privilege then r := r || 'choisir une option=refuse(ECHEC); ';
  end;
  begin
    update public.proposals set sent_at = now() - interval '1 year' where id = v_proposition;
    get diagnostics n = row_count;
    r := r || case when n = 0 then 'reecrire une proposition=aucune ligne(A VERIFIER); ' else 'reecrire une proposition=PASSE(ECHEC); ' end;
  exception when insufficient_privilege then r := r || 'reecrire une proposition=refuse(ok); ';
  end;
  begin
    update public.proposals set status = 'accepted' where id = v_proposition;
    get diagnostics n = row_count;
    r := r || case when n = 1 then 'accepter la proposition=accepte(ok); ' else 'accepter la proposition=aucune ligne(ECHEC); ' end;
  exception when insufficient_privilege then r := r || 'accepter la proposition=refuse(ECHEC); ';
  end;
  begin
    update public.requests set status = 'BOOKING' where id = v_demande;
    get diagnostics n = row_count;
    r := r || case when n = 1 then 'repondre (statut)=accepte(ok); ' else 'repondre (statut)=aucune ligne(ECHEC); ' end;
  exception when insufficient_privilege then r := r || 'repondre (statut)=refuse(ECHEC); ';
  end;

  -- messages
  begin
    update public.messages set body = 'Message réécrit' where id = v_message;
    get diagnostics n = row_count;
    r := r || case when n = 0 then 'reecrire un message=aucune ligne(A VERIFIER); ' else 'reecrire un message=PASSE(ECHEC); ' end;
  exception when insufficient_privilege then r := r || 'reecrire un message=refuse(ok); ';
  end;
  begin
    update public.messages set read_at = now() where id = v_message;
    get diagnostics n = row_count;
    r := r || case when n = 1 then 'marquer lu=accepte(ok); ' else 'marquer lu=aucune ligne(ECHEC); ' end;
  exception when insufficient_privilege then r := r || 'marquer lu=refuse(ECHEC); ';
  end;

  -- client_profiles
  begin
    update public.client_profiles set subscription_id = v_ancien_abonnement where profile_id = v_client;
    get diagnostics n = row_count;
    r := r || case when n = 0 then 'reprendre un ancien abonnement=aucune ligne(A VERIFIER); ' else 'reprendre un ancien abonnement=PASSE(ECHEC); ' end;
  exception when insufficient_privilege then r := r || 'reprendre un ancien abonnement=refuse(ok); ';
  end;
  begin
    update public.client_profiles set preferences = '{"demande_forfait": {"code": "vip", "le": "2026-09-26"}}' where profile_id = v_client;
    get diagnostics n = row_count;
    r := r || case when n = 1 then 'demander une formule=accepte(ok); ' else 'demander une formule=aucune ligne(ECHEC); ' end;
  exception when insufficient_privilege then r := r || 'demander une formule=refuse(ECHEC); ';
  end;

  -- requests : création (Free : 2 demandes par mois ; la demande de test en compte déjà une)
  begin
    insert into public.requests (client_id, concierge_id, category_id, title, description, status, priority)
      values (v_client, v_concierge, v_categorie, 'Créée par le client', 'Tentative de forcer les valeurs.', 'COMPLETED', 'urgent')
      returning id into v_nouvelle;
    select status, concierge_id, priority into v_ligne from public.requests where id = v_nouvelle;
    r := r || case
      when v_ligne.status = 'NEW' and v_ligne.concierge_id is null and v_ligne.priority = 'normal'
        then 'creer une demande (valeurs imposees)=accepte(ok); '
      else format('creer une demande=valeurs forcees %s/%s/%s(ECHEC); ', v_ligne.status, v_ligne.concierge_id, v_ligne.priority)
    end;
  exception when insufficient_privilege then r := r || 'creer une demande=refuse(ECHEC); ';
  end;
  begin
    insert into public.requests (client_id, category_id, title, description)
      values (v_client, v_categorie, 'Troisième demande', 'Au-delà de la limite de Free.');
    r := r || 'depasser la limite=PASSE(ECHEC); ';
  exception when insufficient_privilege then r := r || 'depasser la limite=refuse(ok); ';
  end;

  -- En dernier : sans verrou, le faux client deviendrait admin et fausserait les contrôles suivants.
  begin
    update public.profiles set role = 'admin' where id = v_client;
    get diagnostics n = row_count;
    r := r || case when n = 0 then 'se donner admin=aucune ligne(A VERIFIER); ' else 'se donner admin=PASSE(ECHEC); ' end;
  exception when insufficient_privilege then r := r || 'se donner admin=refuse(ok); ';
  end;

  raise exception 'RESULTAT : %', r;
end $$;
