CREATE TABLE "photo_gestion" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"logement_id" uuid,
	"incident_id" uuid,
	"menage_id" uuid,
	"chemin" text NOT NULL,
	"legende" text,
	"auteur" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "photo_gestion_chemin_unique" UNIQUE("chemin")
);
--> statement-breakpoint
ALTER TABLE "incident" ADD COLUMN "cout_reel" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "incident" ADD COLUMN "resolu_le" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "incident" ADD COLUMN "declare_par" text DEFAULT 'gerant' NOT NULL;--> statement-breakpoint
ALTER TABLE "incident" ADD COLUMN "menage_id" uuid;--> statement-breakpoint
ALTER TABLE "logement" ADD COLUMN "prix_nuit_base" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "logement" ADD COLUMN "prix_nuit_haute_saison" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "logement" ADD COLUMN "frais_menage" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "logement" ADD COLUMN "caution" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "logement" ADD COLUMN "sejour_minimum" integer;--> statement-breakpoint
ALTER TABLE "logement" ADD COLUMN "annonce_airbnb_url" text;--> statement-breakpoint
ALTER TABLE "logement" ADD COLUMN "annonce_booking_url" text;--> statement-breakpoint
ALTER TABLE "photo_gestion" ADD CONSTRAINT "photo_gestion_logement_id_logement_id_fk" FOREIGN KEY ("logement_id") REFERENCES "public"."logement"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photo_gestion" ADD CONSTRAINT "photo_gestion_incident_id_incident_id_fk" FOREIGN KEY ("incident_id") REFERENCES "public"."incident"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photo_gestion" ADD CONSTRAINT "photo_gestion_menage_id_menage_id_fk" FOREIGN KEY ("menage_id") REFERENCES "public"."menage"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "photo_gestion_logement_idx" ON "photo_gestion" USING btree ("logement_id");--> statement-breakpoint
CREATE INDEX "photo_gestion_incident_idx" ON "photo_gestion" USING btree ("incident_id");--> statement-breakpoint
CREATE INDEX "photo_gestion_menage_idx" ON "photo_gestion" USING btree ("menage_id");