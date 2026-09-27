import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgSchema,
  pgTable,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// =====================================================================
// Conciergerie F&T — conciergerie de location courte durée.
//
// Source du schéma : les migrations de `migrations/` en sont générées
// (drizzle-kit generate), complétées à la main pour les règles d'accès,
// les déclencheurs et les données de départ (voir docs/exploitation-agent.md).
//
// Depuis la séparation d'avec Conciergerie Premium (2026-09-27, DECISIONS.md),
// ce schéma ne contient plus que F&T : Premium garde sa propre base.
//
// Noms de table en français, à l'identique du cahier des charges, pour que le
// Gérant (non développeur) puisse toujours faire le lien avec son document.
// =====================================================================

/**
 * `auth.users` est géré par Supabase Auth, pas par nos migrations.
 * Cette déclaration sert uniquement à établir la contrainte de clé étrangère.
 */
const authSchema = pgSchema("auth");
export const authUsers = authSchema.table("users", {
  id: uuid("id").primaryKey(),
});

// --- Identité ---

/**
 * `admin` : le Gérant. `en_attente` : tout autre compte (créé sans passer par
 * lui), sans aucun accès. L'équipe, les propriétaires et les voyageurs passent
 * par des liens personnels, pas par des comptes (DECISIONS.md, 2026-09-27).
 */
export const roleEnum = pgEnum("role", ["admin", "en_attente"]);

export const profiles = pgTable("profiles", {
  id: uuid("id")
    .primaryKey()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  role: roleEnum("role").notNull().default("en_attente"),
  // Recopié depuis auth.users par le déclencheur handle_new_user : le site n'a
  // pas besoin de lire auth.users pour afficher l'adresse du compte.
  email: text("email"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  avatarUrl: text("avatar_url"),
  locale: text("locale").notNull().default("fr"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// --- Agent et gestion locative ---

export const ownerStatusEnum = pgEnum("owner_status", [
  "prospect",
  "en_discussion",
  "client",
  "perdu",
]);

// "auteur (voyageur, agent, gérant)" — cahier des charges, table `message`.
// "proprietaire" ajouté en L1 : le cahier des charges ne prévoyait que
// voyageur/agent/gérant pour la table `message`, mais le chat de prospection
// (L1) fait parler un propriétaire (prospect), pas un voyageur en séjour.
export const messageAgentAuthorEnum = pgEnum("message_agent_author", [
  "voyageur",
  "agent",
  "gerant",
  "proprietaire",
]);

// "statut (proposé, validé, envoyé, corrigé)" — cahier des charges, table `message`.
export const messageAgentStatusEnum = pgEnum("message_agent_status", [
  "propose",
  "valide",
  "envoye",
  "corrige",
]);

// Cycle de vie d'une demande de la boîte de réception du Gérant.
export const demandeStatusEnum = pgEnum("demande_status", [
  "nouveau",
  "brouillon_pret",
  "valide",
  "corrige",
  "escalade",
]);

// Les 3 niveaux d'autonomie du cahier des charges (§ Comportement de l'agent).
export const autonomyLevelEnum = pgEnum("autonomy_level", [
  "propose",
  "agit_apres_validation",
  "agit_seul",
]);

export const proprietaire = pgTable("proprietaire", {
  id: uuid("id").primaryKey().defaultRandom(),
  nom: text("nom").notNull(),
  email: text("email"),
  telephone: text("telephone"),
  statut: ownerStatusEnum("statut").notNull().default("prospect"),
  source: text("source"),
  ville: text("ville"),
  dateSignature: date("date_signature"),
  tauxCommission: numeric("taux_commission", { precision: 5, scale: 2 }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Qualification avant signature — "le bien devient logement à la signature".
export const bienProspect = pgTable("bien_prospect", {
  id: uuid("id").primaryKey().defaultRandom(),
  proprietaireId: uuid("proprietaire_id")
    .notNull()
    .references(() => proprietaire.id, { onDelete: "cascade" }),
  type: text("type"),
  adresse: text("adresse"),
  residencePrincipale: boolean("residence_principale"),
  capacite: integer("capacite"),
  equipements: text("equipements").array().notNull().default([]),
  disponibiliteSouhaitee: text("disponibilite_souhaitee"),
  estimationPreparee: text("estimation_preparee"),
  estimationEnvoyeeLe: timestamp("estimation_envoyee_le", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const logement = pgTable("logement", {
  id: uuid("id").primaryKey().defaultRandom(),
  proprietaireId: uuid("proprietaire_id")
    .notNull()
    .references(() => proprietaire.id, { onDelete: "restrict" }),
  nom: text("nom").notNull(),
  adresse: text("adresse").notNull(),
  capacite: integer("capacite"),
  equipements: text("equipements").array().notNull().default([]),
  reglesMaison: text("regles_maison"),
  heureArrivee: time("heure_arrivee"),
  heureDepart: time("heure_depart"),
  dureeMenageMinutes: integer("duree_menage_minutes"),
  // "activé pour l'agent seulement si sa fiche est complète" (§ Base de connaissances).
  statut: text("statut").notNull().default("inactif"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Table séparée et chiffrée — "jamais injectée telle quelle dans un message du modèle".
// Le chiffrement applicatif (colonne `valeur`) arrive avec l'outil `lire_logement`
// au lot L2 ; L0 pose seulement la structure, sans données réelles dedans encore.
export const secretLogement = pgTable("secret_logement", {
  id: uuid("id").primaryKey().defaultRandom(),
  logementId: uuid("logement_id")
    .notNull()
    .references(() => logement.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  valeurChiffree: text("valeur_chiffree").notNull(),
  fenetreEnvoiDebut: text("fenetre_envoi_debut"),
  fenetreEnvoiFin: text("fenetre_envoi_fin"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// "Alimentée par l'adaptateur PMS" (lot L2) — vide tant qu'aucun PMS n'est choisi.
export const reservation = pgTable("reservation", {
  id: uuid("id").primaryKey().defaultRandom(),
  logementId: uuid("logement_id")
    .notNull()
    .references(() => logement.id, { onDelete: "restrict" }),
  canal: text("canal"),
  identifiantExterne: text("identifiant_externe"),
  voyageurId: uuid("voyageur_id").references(() => voyageur.id, { onDelete: "set null" }),
  dateArrivee: date("date_arrivee"),
  dateDepart: date("date_depart"),
  nombrePersonnes: integer("nombre_personnes"),
  montant: numeric("montant", { precision: 10, scale: 2 }),
  statut: text("statut").notNull().default("en_attente"),
  derniereSynchronisation: timestamp("derniere_synchronisation", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const voyageur = pgTable("voyageur", {
  id: uuid("id").primaryKey().defaultRandom(),
  nom: text("nom"),
  langue: text("langue").notNull().default("fr"),
  telephone: text("telephone"),
  email: text("email"),
  preferences: jsonb("preferences").notNull().default({}),
  consentementMemoire: boolean("consentement_memoire").notNull().default(false),
  datePurgePrevue: date("date_purge_prevue"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// "Base du tableau de fiabilité" — voir cahier des charges, table `message`.
// Nommée `message_agent` depuis le lot L0 (le nom `messages` était pris par Premium).
export const messageAgent = pgTable("message_agent", {
  id: uuid("id").primaryKey().defaultRandom(),
  reservationId: uuid("reservation_id").references(() => reservation.id, { onDelete: "cascade" }),
  bienProspectId: uuid("bien_prospect_id").references(() => bienProspect.id, {
    onDelete: "cascade",
  }),
  canal: text("canal").notNull(),
  sens: text("sens").notNull(),
  contenu: text("contenu").notNull(),
  langue: text("langue").notNull().default("fr"),
  auteur: messageAgentAuthorEnum("auteur").notNull(),
  statut: messageAgentStatusEnum("statut").notNull().default("propose"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Le journal — "jamais modifiable après écriture". Aucune politique RLS
// d'update n'est créée pour cette table (voir migration L0).
export const action = pgTable("action", {
  id: uuid("id").primaryKey().defaultRandom(),
  type: text("type").notNull(),
  entiteType: text("entite_type"),
  entiteId: uuid("entite_id"),
  decision: text("decision").notNull(),
  regleAppliquee: text("regle_appliquee"),
  autonomieAuMoment: autonomyLevelEnum("autonomie_au_moment"),
  auteur: text("auteur").notNull(),
  justification: text("justification"),
  resultat: text("resultat"),
  coutTraitement: numeric("cout_traitement", { precision: 10, scale: 4 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// "Le cadre de décision, modifiable sans toucher au code" — une ligne par
// tâche réglable (réponse factuelle, envoi infos d'arrivée, etc.).
export const regle = pgTable(
  "regle",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    domaine: text("domaine").notNull(),
    tache: text("tache").notNull(),
    condition: text("condition"),
    actionAutorisee: text("action_autorisee"),
    plafond: numeric("plafond", { precision: 10, scale: 2 }),
    niveauAutonomie: autonomyLevelEnum("niveau_autonomie").notNull().default("propose"),
    version: integer("version").notNull().default(1),
    actif: boolean("actif").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  // Une ligne par tâche : les changements de niveau incrémentent `version`.
  (table) => [uniqueIndex("regle_domaine_tache_idx").on(table.domaine, table.tache)],
);

export const incident = pgTable("incident", {
  id: uuid("id").primaryKey().defaultRandom(),
  logementId: uuid("logement_id")
    .notNull()
    .references(() => logement.id, { onDelete: "restrict" }),
  reservationId: uuid("reservation_id").references(() => reservation.id, { onDelete: "set null" }),
  type: text("type").notNull(),
  description: text("description").notNull(),
  photos: jsonb("photos").notNull().default([]),
  gravite: text("gravite"),
  statut: text("statut").notNull().default("ouvert"),
  prestataireId: uuid("prestataire_id").references(() => prestataire.id, { onDelete: "set null" }),
  coutEstime: numeric("cout_estime", { precision: 10, scale: 2 }),
  validationProprietaire: boolean("validation_proprietaire"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const prestataire = pgTable("prestataire", {
  id: uuid("id").primaryKey().defaultRandom(),
  nom: text("nom").notNull(),
  metier: text("metier").notNull(),
  zone: text("zone"),
  disponibilites: jsonb("disponibilites").notNull().default({}),
  contact: text("contact"),
  tarif: numeric("tarif", { precision: 10, scale: 2 }),
  note: numeric("note", { precision: 3, scale: 2 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Phase 4 — table posée en L0 (toutes les tables du modèle de données le
// sont), mais sans utilisation réelle avant le lot L4.
export const menage = pgTable("menage", {
  id: uuid("id").primaryKey().defaultRandom(),
  logementId: uuid("logement_id")
    .notNull()
    .references(() => logement.id, { onDelete: "restrict" }),
  reservationId: uuid("reservation_id").references(() => reservation.id, { onDelete: "set null" }),
  prestataireId: uuid("prestataire_id").references(() => prestataire.id, { onDelete: "set null" }),
  date: date("date").notNull(),
  statut: text("statut").notNull().default("planifie"),
  checklist: jsonb("checklist").notNull().default([]),
  photosAvant: jsonb("photos_avant").notNull().default([]),
  photosApres: jsonb("photos_apres").notNull().default([]),
  anomaliesDetectees: text("anomalies_detectees"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// "Ce que l'agent a le droit de dire" — fiche offre F&T (portée globale) et
// fiches par logement (portée = logementId), versionnées.
export const ficheConnaissance = pgTable(
  "fiche_connaissance",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    logementId: uuid("logement_id").references(() => logement.id, { onDelete: "cascade" }),
    section: text("section").notNull(),
    contenu: text("contenu").notNull(),
    version: integer("version").notNull().default(1),
    auteur: text("auteur"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  // Deux enregistrements simultanés ne peuvent pas créer deux fois la même
  // version d'une section : le second échoue au lieu de dupliquer. Deux index
  // partiels, car un logement_id NULL (fiche globale) ne conflit pas avec
  // lui-même dans un index unique classique.
  (table) => [
    uniqueIndex("fiche_globale_version_idx")
      .on(table.section, table.version)
      .where(sql`${table.logementId} is null`),
    uniqueIndex("fiche_logement_version_idx")
      .on(table.logementId, table.section, table.version)
      .where(sql`${table.logementId} is not null`),
  ],
);

export const rendezVous = pgTable("rendez_vous", {
  id: uuid("id").primaryKey().defaultRandom(),
  bienProspectId: uuid("bien_prospect_id").references(() => bienProspect.id, {
    onDelete: "cascade",
  }),
  creneau: timestamp("creneau", { withTimezone: true }).notNull(),
  canal: text("canal"),
  statut: text("statut").notNull().default("propose"),
  compteRendu: text("compte_rendu"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Infrastructure d'authentification légère pour propriétaire/prestataire
// ("compte avec lien de connexion à usage unique" / "lien de mission
// personnel") — pas des comptes Supabase Auth complets, juste un jeton à
// usage unique qui expire. Le Gérant a un vrai compte (table `profiles`),
// pas un lien. À compléter au lot G2 (jeton haché, révocation, séjour).
export const lienAcces = pgTable("lien_acces", {
  id: uuid("id").primaryKey().defaultRandom(),
  proprietaireId: uuid("proprietaire_id").references(() => proprietaire.id, {
    onDelete: "cascade",
  }),
  prestataireId: uuid("prestataire_id").references(() => prestataire.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// V2 — boîte de réception du Gérant : un message reçu (collé à la main pour
// l'instant), le brouillon préparé par l'agent, et ce que le Gérant en a fait.
// L'agent n'envoie rien : `reponse_finale` est le texte que le Gérant copie.
export const demande = pgTable(
  "demande",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    canalOrigine: text("canal_origine").notNull().default("colle_par_gerant"),
    expediteur: text("expediteur"),
    logementId: uuid("logement_id").references(() => logement.id, { onDelete: "set null" }),
    contenuRecu: text("contenu_recu").notNull(),
    langue: text("langue"),
    statut: demandeStatusEnum("statut").notNull().default("nouveau"),
    brouillon: text("brouillon"),
    reponseFinale: text("reponse_finale"),
    motifEscalade: text("motif_escalade"),
    // Catégorie du motif (voir CATEGORIES_ESCALADE) : permet de compter les
    // transmissions par motif (indicateurs de fiabilité). Null quand l'escalade
    // ne vient pas d'un choix du modèle (mode démonstration, erreur technique).
    categorieEscalade: text("categorie_escalade"),
    escaladeUrgente: boolean("escalade_urgente").notNull().default(false),
    // Fiches lues pour préparer le brouillon : [{ id, section, version }].
    fichesUtilisees: jsonb("fiches_utilisees").notNull().default([]),
    coutTraitement: numeric("cout_traitement", { precision: 10, scale: 4 }),
    traiteLe: timestamp("traite_le", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("demande_statut_created_idx").on(table.statut, table.createdAt),
  ],
);
