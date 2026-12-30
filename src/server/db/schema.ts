import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgSchema,
  pgTable,
  primaryKey,
  smallint,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * `auth.users` est géré par Supabase Auth, pas par nos migrations.
 * Cette déclaration sert uniquement à établir la contrainte de clé étrangère.
 */
const authSchema = pgSchema("auth");
export const authUsers = authSchema.table("users", {
  id: uuid("id").primaryKey(),
});

// --- Enums ---

export const roleEnum = pgEnum("role", ["client", "concierge", "admin", "partner"]);

export const priorityEnum = pgEnum("priority", ["low", "normal", "high", "urgent"]);

export const requestStatusEnum = pgEnum("request_status", [
  "NEW",
  "ASSIGNED",
  "IN_PROGRESS",
  "RESEARCHING",
  "PROPOSAL_DRAFT",
  "PROPOSAL_SENT",
  "WAITING_CLIENT",
  "ACCEPTED",
  "REJECTED",
  "BOOKING",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
]);

export const proposalStatusEnum = pgEnum("proposal_status", [
  "draft",
  "sent",
  "accepted",
  "rejected",
]);

export const bookingStatusEnum = pgEnum("booking_status", [
  "pending",
  "confirmed",
  "cancelled",
  "completed",
]);

export const paymentTypeEnum = pgEnum("payment_type", ["deposit", "full", "refund"]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "pending",
  "succeeded",
  "failed",
  "refunded",
]);

export const partnerStatusEnum = pgEnum("partner_status", ["active", "inactive", "pending"]);

export const planCodeEnum = pgEnum("plan_code", ["free", "premium", "vip", "private"]);

export const notificationTypeEnum = pgEnum("notification_type", [
  "REQUEST_CREATED",
  "REQUEST_ASSIGNED",
  "MESSAGE_RECEIVED",
  "PROPOSAL_CREATED",
  "PROPOSAL_ACCEPTED",
  "PROPOSAL_REJECTED",
  "PAYMENT_SUCCESS",
  "BOOKING_CONFIRMED",
  "BOOKING_CANCELLED",
  "REQUEST_COMPLETED",
]);

export const notificationChannelEnum = pgEnum("notification_channel", [
  "email",
  "sms",
  "push",
  "in_app",
]);

// --- Identité ---

export const profiles = pgTable("profiles", {
  id: uuid("id")
    .primaryKey()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  role: roleEnum("role").notNull(),
  // Dupliqué depuis auth.users (synchronisé par le trigger handle_new_user) :
  // notre client applicatif n'a pas accès à auth.users (pas de clé service
  // role configurée) et a besoin de l'email pour les notifications (M11).
  email: text("email"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  phone: text("phone"),
  avatarUrl: text("avatar_url"),
  locale: text("locale").notNull().default("fr"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const conciergeProfiles = pgTable("concierge_profiles", {
  profileId: uuid("profile_id")
    .primaryKey()
    .references(() => profiles.id, { onDelete: "cascade" }),
  bio: text("bio"),
  specialties: text("specialties").array().notNull().default([]),
  active: boolean("active").notNull().default(true),
  maxActiveRequests: integer("max_active_requests").notNull().default(20),
});

// --- Catalogue ---

export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  icon: text("icon"),
  active: boolean("active").notNull().default(true),
});

export const plans = pgTable("plans", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: planCodeEnum("code").notNull().unique(),
  name: text("name").notNull(),
  priceMonthly: numeric("price_monthly", { precision: 10, scale: 2 }).notNull(),
  requestLimit: integer("request_limit"),
  dedicatedConcierge: boolean("dedicated_concierge").notNull().default(false),
  features: jsonb("features").notNull().default({}),
});

// --- Abonnements (référence profiles, doit précéder client_profiles) ---

export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: uuid("client_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  planId: uuid("plan_id")
    .notNull()
    .references(() => plans.id, { onDelete: "restrict" }),
  stripeSubscriptionId: text("stripe_subscription_id"),
  status: text("status").notNull().default("active"),
  currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const clientProfiles = pgTable("client_profiles", {
  profileId: uuid("profile_id")
    .primaryKey()
    .references(() => profiles.id, { onDelete: "cascade" }),
  preferences: jsonb("preferences").notNull().default({}),
  loyaltyPoints: integer("loyalty_points").notNull().default(0),
  subscriptionId: uuid("subscription_id").references(() => subscriptions.id, {
    onDelete: "set null",
  }),
});

// --- Partenaires ---

export const partners = pgTable("partners", {
  id: uuid("id").primaryKey().defaultRandom(),
  // Lie un partenaire à un compte (rôle "partner") pour l'auto-service en Phase M13.
  // Nullable : un partenaire peut exister dans le CRM avant d'avoir un accès direct.
  profileId: uuid("profile_id")
    .unique()
    .references(() => profiles.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "set null" }),
  contactName: text("contact_name"),
  email: text("email"),
  phone: text("phone"),
  address: text("address"),
  website: text("website"),
  commissionRate: numeric("commission_rate", { precision: 5, scale: 2 }),
  status: partnerStatusEnum("status").notNull().default("pending"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// --- Cœur métier : Requests ---

export const requests = pgTable(
  "requests",
  {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: uuid("client_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  conciergeId: uuid("concierge_id").references(() => profiles.id, { onDelete: "set null" }),
  categoryId: uuid("category_id")
    .notNull()
    .references(() => categories.id, { onDelete: "restrict" }),
  title: text("title").notNull(),
  description: text("description").notNull(),
  locationText: text("location_text"),
  locationLat: doublePrecision("location_lat"),
  locationLng: doublePrecision("location_lng"),
  requestedDate: date("requested_date"),
  requestedTime: time("requested_time"),
  budgetMin: numeric("budget_min", { precision: 10, scale: 2 }),
  budgetMax: numeric("budget_max", { precision: 10, scale: 2 }),
  preferences: text("preferences"),
  priority: priorityEnum("priority").notNull().default("normal"),
  status: requestStatusEnum("status").notNull().default("NEW"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("requests_status_idx").on(table.status),
    index("requests_concierge_id_idx").on(table.conciergeId),
    index("requests_client_id_idx").on(table.clientId),
    index("requests_category_status_idx").on(table.categoryId, table.status),
  ],
);

export const requestStatusHistory = pgTable("request_status_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  requestId: uuid("request_id")
    .notNull()
    .references(() => requests.id, { onDelete: "cascade" }),
  fromStatus: requestStatusEnum("from_status"),
  toStatus: requestStatusEnum("to_status").notNull(),
  changedBy: uuid("changed_by")
    .notNull()
    .references(() => profiles.id, { onDelete: "set null" }),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const requestAttachments = pgTable("request_attachments", {
  id: uuid("id").primaryKey().defaultRandom(),
  requestId: uuid("request_id")
    .notNull()
    .references(() => requests.id, { onDelete: "cascade" }),
  uploadedBy: uuid("uploaded_by")
    .notNull()
    .references(() => profiles.id, { onDelete: "set null" }),
  storagePath: text("storage_path").notNull(),
  fileName: text("file_name").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    requestId: uuid("request_id")
      .notNull()
      .references(() => requests.id, { onDelete: "cascade" }),
    senderId: uuid("sender_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "set null" }),
    body: text("body").notNull(),
    attachments: jsonb("attachments").notNull().default([]),
    isInternalNote: boolean("is_internal_note").notNull().default(false),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("messages_request_created_idx").on(table.requestId, table.createdAt)],
);

// --- Propositions ---

export const proposals = pgTable("proposals", {
  id: uuid("id").primaryKey().defaultRandom(),
  requestId: uuid("request_id")
    .notNull()
    .references(() => requests.id, { onDelete: "cascade" }),
  conciergeId: uuid("concierge_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "set null" }),
  status: proposalStatusEnum("status").notNull().default("draft"),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const proposalOptions = pgTable("proposal_options", {
  id: uuid("id").primaryKey().defaultRandom(),
  proposalId: uuid("proposal_id")
    .notNull()
    .references(() => proposals.id, { onDelete: "cascade" }),
  partnerId: uuid("partner_id").references(() => partners.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  description: text("description"),
  photos: jsonb("photos").notNull().default([]),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("EUR"),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  address: text("address"),
  conditions: text("conditions"),
  advantages: text("advantages"),
  isSelected: boolean("is_selected").notNull().default(false),
  clientFeedback: text("client_feedback"),
});

// --- Réservations & paiements ---

export const bookings = pgTable("bookings", {
  id: uuid("id").primaryKey().defaultRandom(),
  requestId: uuid("request_id")
    .notNull()
    .references(() => requests.id, { onDelete: "cascade" }),
  proposalOptionId: uuid("proposal_option_id")
    .notNull()
    .references(() => proposalOptions.id, { onDelete: "restrict" }),
  clientId: uuid("client_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  partnerId: uuid("partner_id").references(() => partners.id, { onDelete: "set null" }),
  status: bookingStatusEnum("status").notNull().default("pending"),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id")
    .notNull()
    .references(() => bookings.id, { onDelete: "cascade" }),
  clientId: uuid("client_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  type: paymentTypeEnum("type").notNull(),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("EUR"),
  commissionAmount: numeric("commission_amount", { precision: 10, scale: 2 }),
  status: paymentStatusEnum("status").notNull().default("pending"),
  invoiceUrl: text("invoice_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// --- Notifications, avis, audit ---

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    type: notificationTypeEnum("type").notNull(),
    channel: notificationChannelEnum("channel").notNull(),
    payload: jsonb("payload").notNull().default({}),
    readAt: timestamp("read_at", { withTimezone: true }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("notifications_user_read_idx").on(table.userId, table.readAt)],
);

export const reviews = pgTable("reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id")
    .notNull()
    .references(() => bookings.id, { onDelete: "cascade" }),
  clientId: uuid("client_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  rating: smallint("rating").notNull(),
  comment: text("comment"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  actorId: uuid("actor_id").references(() => profiles.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: uuid("entity_id"),
  metadata: jsonb("metadata").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// =====================================================================
// Agent IA Conciergerie F&T — conciergerie de location courte durée.
// Produit séparé de Conciergerie Premium ci-dessus (voir CLAUDE.md et
// docs/cahier-des-charges.md) : personnes, données et permissions
// distinctes, coexistant dans la même base. Lot L0 (socle) — 2026-09-17.
//
// Noms de table en français, à l'identique du cahier des charges, pour
// que l'utilisateur (non développeur) puisse toujours faire le lien avec
// son document de référence. Seule exception : `message` du cahier des
// charges devient `message_agent` ici, car `messages` (Conciergerie
// Premium, ligne 262) existe déjà avec un sens différent.
// =====================================================================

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

// V2 (assistant du Gérant) : l'activité à laquelle une règle, une fiche, un
// message ou une ligne de journal appartient. "commun" = valable pour les deux.
// Distinct de `regle.domaine` (thème : communication, finance…). Les lignes
// créées avant la V2 sont toutes des lignes F&T (migration 0022 les a
// étiquetées "ft"). Aucun défaut : chaque écrivain doit indiquer l'activité.
export const activiteEnum = pgEnum("activite", ["ft", "premium", "commun"]);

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
  /** Clé du lien de la page du propriétaire (/proprietaire/<jeton>) : aléatoire, renouvelable. */
  jetonAcces: text("jeton_acces").notNull().unique().default(sql`replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')`),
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
  // Prestataire de ménage attitré : proposé d'office pour chaque ménage du logement.
  // (Sans contrainte de clé étrangère ici pour éviter une référence circulaire dans
  // ce fichier ; elle est posée par la migration 0030, écrite à la main.)
  prestataireMenageId: uuid("prestataire_menage_id"),
  /** Prestataire remplaçant : proposé au Gérant quand l'attitré ne confirme pas à temps. Clé étrangère écrite à la main (0045). */
  prestataireRemplacantId: uuid("prestataire_remplacant_id"),
  /** Check-list de fin de ménage, une ligne par point : le prestataire doit tout cocher pour terminer. */
  checklistMenage: text("checklist_menage"),
  /** Nombre de photos exigées en fin de ménage (0 : aucune). */
  photosMenageMin: integer("photos_menage_min").notNull().default(0),
  // Tarifs de référence (lot 3) : repères du Gérant. Les prix réellement affichés
  // se règlent sur Airbnb et Booking, que le site ne peut pas modifier.
  prixNuitBase: numeric("prix_nuit_base", { precision: 10, scale: 2 }),
  prixNuitHauteSaison: numeric("prix_nuit_haute_saison", { precision: 10, scale: 2 }),
  fraisMenage: numeric("frais_menage", { precision: 10, scale: 2 }),
  caution: numeric("caution", { precision: 10, scale: 2 }),
  sejourMinimum: integer("sejour_minimum"),
  // Adresses des annonces, pour les ouvrir d'un clic.
  annonceAirbnbUrl: text("annonce_airbnb_url"),
  annonceBookingUrl: text("annonce_booking_url"),
  // Clé du lien de calendrier que le site PUBLIE pour ce logement (/api/calendrier/<jeton>.ics) :
  // Airbnb et Booking le relisent et ferment les dates des réservations directes.
  jetonCalendrier: text("jeton_calendrier").unique(),
  /** Clé du lien du guide voyageur (/guide/<jeton>) : aléatoire, renouvelable, jamais l'identifiant du logement. */
  jetonGuide: text("jeton_guide").notNull().unique().default(sql`replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')`),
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

// Liens de calendrier iCal d'Airbnb et de Booking, un ou plusieurs par logement
// (« voie A », 2026-12-30). Le lien donne accès au calendrier de l'annonce :
// réservé au Gérant (RLS), jamais affiché en entier une fois enregistré.
export const calendrierSource = pgTable(
  "calendrier_source",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    logementId: uuid("logement_id")
      .notNull()
      .references(() => logement.id, { onDelete: "cascade" }),
    plateforme: text("plateforme").notNull(),
    url: text("url").notNull(),
    actif: boolean("actif").notNull().default(true),
    derniereSynchronisation: timestamp("derniere_synchronisation", { withTimezone: true }),
    derniereErreur: text("derniere_erreur"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("calendrier_source_logement_url_idx").on(table.logementId, table.url)],
);

// Alimentée par l'adaptateur des sources de réservations (lib/adapters/pms) et
// par la saisie des réservations directes. `canal` : airbnb, booking, direct.
// `type` : reservation (des voyageurs) ou blocage (dates fermées).
// `statut` : confirmee, annulee (en_attente : valeur d'origine, plus utilisée).
export const reservation = pgTable(
  "reservation",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    logementId: uuid("logement_id")
      .notNull()
      .references(() => logement.id, { onDelete: "cascade" }),
    canal: text("canal"),
    identifiantExterne: text("identifiant_externe"),
    voyageurId: uuid("voyageur_id").references(() => voyageur.id, { onDelete: "set null" }),
    dateArrivee: date("date_arrivee"),
    dateDepart: date("date_depart"),
    nombrePersonnes: integer("nombre_personnes"),
    montant: numeric("montant", { precision: 10, scale: 2 }),
    statut: text("statut").notNull().default("en_attente"),
    derniereSynchronisation: timestamp("derniere_synchronisation", { withTimezone: true }),
    type: text("type").notNull().default("reservation"),
    // Nom saisi par le Gérant pour une réservation directe (les liens de calendrier n'en donnent pas).
    nomVoyageur: text("nom_voyageur"),
    note: text("note"),
    sourceId: uuid("source_id").references(() => calendrierSource.id, { onDelete: "set null" }),
    /** Clé du lien de la page de séjour (/sejour/<jeton>) envoyée au voyageur : aléatoire, renouvelable. */
    jetonSejour: text("jeton_sejour").notNull().unique().default(sql`replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')`),
    /** Suivi de la caution, noté à la main par le Gérant : demandee, recue, rendue, retenue (vide : pas de caution suivie). */
    cautionStatut: text("caution_statut"),
    // Réponses du voyageur au formulaire d'arrivée de sa page de séjour.
    arriveePrevue: text("arrivee_prevue"),
    personnesAnnoncees: integer("personnes_annoncees"),
    messageVoyageur: text("message_voyageur"),
    precheckinLe: timestamp("precheckin_le", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    // Une même réservation de plateforme n'existe qu'une fois : sert à la mettre à jour
    // à chaque lecture. Les réservations directes (identifiant vide) ne sont pas concernées.
    uniqueIndex("reservation_externe_idx").on(table.logementId, table.canal, table.identifiantExterne),
    index("reservation_logement_dates_idx").on(table.logementId, table.dateArrivee),
  ],
);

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
// Renommée `message_agent` pour éviter la collision avec `messages` (ligne 262).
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
  activite: activiteEnum("activite").notNull(),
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
  activite: activiteEnum("activite").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// "Le cadre de décision, modifiable sans toucher au code" — une ligne par
// tâche réglable (réponse factuelle, envoi infos d'arrivée, etc.).
export const regle = pgTable(
  "regle",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    activite: activiteEnum("activite").notNull(),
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
  // Une tâche est unique par activité : F&T et Premium peuvent avoir chacune
  // leur "reponse_factuelle" sans que l'une masque l'autre.
  (table) => [uniqueIndex("regle_activite_domaine_tache_idx").on(table.activite, table.domaine, table.tache)],
);

export const incident = pgTable("incident", {
  id: uuid("id").primaryKey().defaultRandom(),
  logementId: uuid("logement_id")
    .notNull()
    .references(() => logement.id, { onDelete: "cascade" }),
  reservationId: uuid("reservation_id").references(() => reservation.id, { onDelete: "set null" }),
  type: text("type").notNull(),
  description: text("description").notNull(),
  photos: jsonb("photos").notNull().default([]),
  gravite: text("gravite"),
  statut: text("statut").notNull().default("ouvert"),
  prestataireId: uuid("prestataire_id").references(() => prestataire.id, { onDelete: "set null" }),
  coutEstime: numeric("cout_estime", { precision: 10, scale: 2 }),
  validationProprietaire: boolean("validation_proprietaire"),
  // Lot 3. `statut` : ouvert, en_cours, resolu. `gravite` : faible, moyenne, haute.
  // `declare_par` : "gerant" ou "prestataire:<id>" (signalement en fin de ménage).
  coutReel: numeric("cout_reel", { precision: 10, scale: 2 }),
  resoluLe: timestamp("resolu_le", { withTimezone: true }),
  declarePar: text("declare_par").notNull().default("gerant"),
  // Mission pendant laquelle le problème a été signalé (sans contrainte ici : `menage`
  // est déclaré plus bas dans ce fichier ; clé étrangère posée par la migration 0032).
  menageId: uuid("menage_id"),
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
  // « forfait » : `tarif` par mission. « horaire » : `tarif` par heure, multiplié
  // par la durée de ménage du logement.
  modeTarif: text("mode_tarif").notNull().default("forfait"),
  telephone: text("telephone"),
  email: text("email"),
  actif: boolean("actif").notNull().default(true),
  // Clé de son lien personnel (/equipe/<jeton>) : longue, aléatoire, renouvelable.
  jeton: text("jeton").unique(),
  note: numeric("note", { precision: 3, scale: 2 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Tâches récurrentes (2026-12-30) : une inspection ou un entretien à refaire à
// intervalle régulier dans un logement. Le site en tire des missions de type
// « intervention », créées trente jours à l'avance (src/lib/recurrence.ts).
export const tacheRecurrente = pgTable(
  "tache_recurrente",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    logementId: uuid("logement_id")
      .notNull()
      .references(() => logement.id, { onDelete: "cascade" }),
    prestataireId: uuid("prestataire_id").references(() => prestataire.id, { onDelete: "set null" }),
    nom: text("nom").notNull(),
    /** Tous les `intervalle` jours, semaines ou mois. */
    intervalle: integer("intervalle").notNull(),
    unite: text("unite").notNull(),
    /** Date de la prochaine mission à créer. */
    prochaineDate: date("prochaine_date").notNull(),
    montant: numeric("montant", { precision: 10, scale: 2 }),
    consignes: text("consignes"),
    actif: boolean("actif").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("tache_recurrente_logement_idx").on(table.logementId)],
);

// Missions de ménage et d'intervention (lot 2 de l'outil de gestion, 2026-12-30).
// `type` : menage ou intervention. `statut` : planifie, confirme (par le
// prestataire), termine, annule. Un ménage est créé d'office à chaque départ
// (une seule mission par réservation, voir l'index unique).
export const menage = pgTable(
  "menage",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    logementId: uuid("logement_id")
      .notNull()
      .references(() => logement.id, { onDelete: "cascade" }),
    reservationId: uuid("reservation_id").references(() => reservation.id, { onDelete: "set null" }),
    prestataireId: uuid("prestataire_id").references(() => prestataire.id, { onDelete: "set null" }),
    date: date("date").notNull(),
    statut: text("statut").notNull().default("planifie"),
    checklist: jsonb("checklist").notNull().default([]),
    photosAvant: jsonb("photos_avant").notNull().default([]),
    photosApres: jsonb("photos_apres").notNull().default([]),
    anomaliesDetectees: text("anomalies_detectees"),
    type: text("type").notNull().default("menage"),
    // Consignes du Gérant, lues par le prestataire.
    note: text("note"),
    montant: numeric("montant", { precision: 10, scale: 2 }),
    confirmeLe: timestamp("confirme_le", { withTimezone: true }),
    termineLe: timestamp("termine_le", { withTimezone: true }),
    payeLe: timestamp("paye_le", { withTimezone: true }),
    // Avis du Gérant sur la qualité du ménage, de 1 à 5 (lot 4).
    noteQualite: integer("note_qualite"),
    /** Vrai si la mission a été annulée par le site parce que son séjour l'était : elle est rétablie si le séjour revient. Faux si le Gérant l'a annulée lui-même. */
    annulationAuto: boolean("annulation_auto").notNull().default(false),
    /** Tâche récurrente dont la mission est issue (vide pour un ménage ou une intervention ponctuelle). */
    tacheRecurrenteId: uuid("tache_recurrente_id").references(() => tacheRecurrente.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("menage_reservation_idx").on(table.reservationId),
    index("menage_date_idx").on(table.date),
    // Une seule mission par tâche récurrente et par date : deux passages qui se croisent ne doublent rien.
    uniqueIndex("menage_tache_date_idx").on(table.tacheRecurrenteId, table.date),
  ],
);

// Photos de l'outil de gestion (lot 3) : celles d'un logement (annonce, livret),
// d'un incident ou d'une fin de ménage. Une ligne par fichier du dépôt privé
// « gestion » (Supabase Storage) ; exactement un des trois rattachements est rempli.
export const photoGestion = pgTable(
  "photo_gestion",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    logementId: uuid("logement_id").references(() => logement.id, { onDelete: "cascade" }),
    incidentId: uuid("incident_id").references(() => incident.id, { onDelete: "cascade" }),
    menageId: uuid("menage_id").references(() => menage.id, { onDelete: "cascade" }),
    chemin: text("chemin").notNull().unique(),
    legende: text("legende"),
    // "gerant" ou "prestataire:<id>".
    auteur: text("auteur").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("photo_gestion_logement_idx").on(table.logementId),
    index("photo_gestion_incident_idx").on(table.incidentId),
    index("photo_gestion_menage_idx").on(table.menageId),
  ],
);

// Avis des voyageurs (lot 4), saisis par le Gérant : Airbnb et Booking ne les
// transmettent pas. `note` et `note_proprete` sur 5. `source` : airbnb, booking,
// direct, autre.
export const avis = pgTable(
  "avis",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    logementId: uuid("logement_id")
      .notNull()
      .references(() => logement.id, { onDelete: "cascade" }),
    source: text("source").notNull(),
    note: numeric("note", { precision: 2, scale: 1 }).notNull(),
    noteProprete: numeric("note_proprete", { precision: 2, scale: 1 }),
    commentaire: text("commentaire"),
    dateAvis: date("date_avis").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("avis_logement_date_idx").on(table.logementId, table.dateAvis)],
);

// Stocks (lot 4) : linge, produits d'accueil, produits d'entretien. `logement_id`
// vide = réserve commune. Une alerte s'affiche quand la quantité atteint le seuil.
export const stockArticle = pgTable(
  "stock_article",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    logementId: uuid("logement_id").references(() => logement.id, { onDelete: "cascade" }),
    nom: text("nom").notNull(),
    categorie: text("categorie").notNull(),
    quantite: integer("quantite").notNull().default(0),
    seuilAlerte: integer("seuil_alerte").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("stock_article_logement_idx").on(table.logementId)],
);

// ─── Facturation (lot 5) ───
// Réglages de l'émetteur : une seule ligne (id = 1). Les mentions légales sont
// saisies par le Gérant ; tant qu'elles manquent, aucune facture ne peut être émise.
export const parametreFacturation = pgTable("parametre_facturation", {
  id: integer("id").primaryKey().default(1),
  raisonSociale: text("raison_sociale"),
  adresse: text("adresse"),
  siret: text("siret"),
  email: text("email"),
  telephone: text("telephone"),
  // « franchise » (TVA non applicable) ou « assujetti » ; vide tant que non choisi.
  regimeTva: text("regime_tva"),
  tauxTva: numeric("taux_tva", { precision: 5, scale: 2 }).notNull().default("20"),
  refacturerMenages: boolean("refacturer_menages").notNull().default(false),
  refacturerIncidents: boolean("refacturer_incidents").notNull().default(false),
  conditionsPaiement: text("conditions_paiement"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Dernier rang attribué par type de document et par année : sert à numéroter
// sans trou ni doublon (fonction SQL `numero_facturation_suivant`, migration 0036).
export const compteurFacturation = pgTable(
  "compteur_facturation",
  {
    prefixe: text("prefixe").notNull(),
    annee: integer("annee").notNull(),
    dernier: integer("dernier").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.prefixe, table.annee] })],
);

// Documents émis : relevé de gestion du propriétaire, facture de commission,
// relevé de missions du prestataire. Le contenu est FIGÉ à l'émission (colonne
// `contenu`) : un déclencheur (migration 0036) interdit toute modification hors
// la date de paiement, et toute suppression.
export const documentFacturation = pgTable(
  "document_facturation",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: text("type").notNull(),
    numero: text("numero").notNull().unique(),
    // « 2026-12 »
    periode: text("periode").notNull(),
    proprietaireId: uuid("proprietaire_id").references(() => proprietaire.id, { onDelete: "restrict" }),
    prestataireId: uuid("prestataire_id").references(() => prestataire.id, { onDelete: "restrict" }),
    contenu: jsonb("contenu").notNull(),
    // Montant principal du document : net à reverser, total de la facture, ou total dû au prestataire.
    total: numeric("total", { precision: 12, scale: 2 }).notNull(),
    emisLe: timestamp("emis_le", { withTimezone: true }).notNull().defaultNow(),
    payeLe: timestamp("paye_le", { withTimezone: true }),
  },
  (table) => [
    // Un seul document de chaque type par tiers et par mois.
    uniqueIndex("document_facturation_proprietaire_idx").on(table.type, table.periode, table.proprietaireId),
    uniqueIndex("document_facturation_prestataire_idx").on(table.type, table.periode, table.prestataireId),
    index("document_facturation_periode_idx").on(table.periode),
  ],
);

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
    activite: activiteEnum("activite").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  // Deux enregistrements simultanés ne peuvent pas créer deux fois la même
  // version d'une section : le second échoue au lieu de dupliquer. Deux index
  // partiels, car un logement_id NULL (fiche globale) ne conflit pas avec
  // lui-même dans un index unique classique.
  (table) => [
    uniqueIndex("fiche_globale_version_idx")
      .on(table.activite, table.section, table.version)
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
// usage unique qui expire. Le "Gérant" utilise le compte admin existant
// de Conciergerie Premium, pas cette table.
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
    // Choisie par le Gérant, jamais devinée par l'agent. "commun" interdit ici.
    activite: activiteEnum("activite").notNull(),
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
    check("demande_activite_metier", sql`${table.activite} <> 'commun'`),
    index("demande_statut_created_idx").on(table.statut, table.createdAt),
  ],
);

// ─── Messages aux voyageurs (2026-12-30) ───
// Modèles rédigés par le Gérant, remplis d'office avec les informations du séjour
// et présentés au bon moment. Rien ne part tout seul : le Gérant copie le message
// dans Airbnb ou Booking, puis le marque envoyé.
export const modeleMessage = pgTable("modele_message", {
  id: uuid("id").primaryKey().defaultRandom(),
  nom: text("nom").notNull(),
  /** Texte avec variables entre accolades ({prenom_voyageur}, {lien_sejour}…). Vide : le modèle n'est jamais proposé. */
  contenu: text("contenu").notNull().default(""),
  /** Événement de référence : reservation (séjour enregistré), arrivee, depart, ou aucun (à la demande seulement). */
  declencheur: text("declencheur").notNull().default("aucun"),
  /** Jours par rapport à l'événement : -1 = la veille. */
  decalageJours: integer("decalage_jours").notNull().default(0),
  /** Heure (0 à 23, heure de Paris) à partir de laquelle le message est proposé. */
  heure: integer("heure").notNull().default(9),
  actif: boolean("actif").notNull().default(true),
  ordre: integer("ordre").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Un message marqué « envoyé » pour un séjour : il n'est plus proposé.
export const messageEnvoye = pgTable(
  "message_envoye",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reservationId: uuid("reservation_id")
      .notNull()
      .references(() => reservation.id, { onDelete: "cascade" }),
    modeleId: uuid("modele_id")
      .notNull()
      .references(() => modeleMessage.id, { onDelete: "cascade" }),
    envoyeLe: timestamp("envoye_le", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("message_envoye_sejour_modele_idx").on(table.reservationId, table.modeleId)],
);
