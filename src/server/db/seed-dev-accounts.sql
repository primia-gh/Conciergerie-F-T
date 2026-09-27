-- DEV UNIQUEMENT. Ne jamais exécuter sur la base de production.
-- Crée 2 comptes de test avec e-mail pré-confirmé, pour tester la connexion
-- réelle sans dépendre d'une boîte mail :
--   - dev-admin@example.invalid   : le Gérant (rôle admin) ;
--   - dev-attente@example.invalid : un compte sans accès (rôle en_attente),
--     pour vérifier qu'il ne voit rien.
-- Mot de passe des deux comptes : TestPassword123!
--
-- Contournement volontaire : on insère directement dans auth.users comme le
-- ferait l'API Admin de Supabase. Les colonnes *_token/*_change doivent être ''
-- et non NULL, sinon GoTrue échoue à la connexion avec « Database error
-- querying schema » (cause réelle : « converting NULL to string is unsupported »).

do $$
declare
  v_instance uuid := '00000000-0000-0000-0000-000000000000';
  v_password text := 'TestPassword123!';
  v_ids uuid[] := array[
    'aaaaaaaa-0000-4000-8000-000000000003'::uuid, -- Gérant
    'aaaaaaaa-0000-4000-8000-000000000005'::uuid  -- en attente
  ];
  v_emails text[] := array['dev-admin@example.invalid', 'dev-attente@example.invalid'];
  v_prenoms text[] := array['Gérant', 'Attente'];
  v_roles text[] := array['admin', 'en_attente'];
  i int;
begin
  for i in 1..2 loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token,
      email_change, email_change_token_new, email_change_token_current,
      recovery_token, phone_change, phone_change_token, reauthentication_token
    ) values (
      v_instance, v_ids[i], 'authenticated', 'authenticated', v_emails[i],
      extensions.crypt(v_password, extensions.gen_salt('bf')),
      now(), '{"provider":"email","providers":["email"]}',
      jsonb_build_object('first_name', v_prenoms[i], 'last_name', 'Dev'),
      now(), now(), '', '', '', '', '', '', '', ''
    )
    on conflict (id) do nothing;

    insert into auth.identities (
      id, user_id, provider_id, provider, identity_data, created_at, updated_at, last_sign_in_at
    ) values (
      gen_random_uuid(), v_ids[i], v_ids[i]::text, 'email',
      jsonb_build_object('sub', v_ids[i]::text, 'email', v_emails[i]),
      now(), now(), now()
    )
    on conflict (provider_id, provider) do nothing;

    -- Le déclencheur handle_new_user vient de créer le profil en « en_attente ».
    update public.profiles set role = v_roles[i]::public.role where id = v_ids[i];
  end loop;
end $$;
