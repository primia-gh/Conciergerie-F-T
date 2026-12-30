ALTER TABLE "logement" ADD COLUMN "prestataire_menage_id" uuid;--> statement-breakpoint
ALTER TABLE "menage" ADD COLUMN "type" text DEFAULT 'menage' NOT NULL;--> statement-breakpoint
ALTER TABLE "menage" ADD COLUMN "note" text;--> statement-breakpoint
ALTER TABLE "menage" ADD COLUMN "montant" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "menage" ADD COLUMN "confirme_le" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "menage" ADD COLUMN "termine_le" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "menage" ADD COLUMN "paye_le" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "prestataire" ADD COLUMN "mode_tarif" text DEFAULT 'forfait' NOT NULL;--> statement-breakpoint
ALTER TABLE "prestataire" ADD COLUMN "telephone" text;--> statement-breakpoint
ALTER TABLE "prestataire" ADD COLUMN "email" text;--> statement-breakpoint
ALTER TABLE "prestataire" ADD COLUMN "actif" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "prestataire" ADD COLUMN "jeton" text;--> statement-breakpoint
CREATE UNIQUE INDEX "menage_reservation_idx" ON "menage" USING btree ("reservation_id");--> statement-breakpoint
CREATE INDEX "menage_date_idx" ON "menage" USING btree ("date");--> statement-breakpoint
ALTER TABLE "prestataire" ADD CONSTRAINT "prestataire_jeton_unique" UNIQUE("jeton");