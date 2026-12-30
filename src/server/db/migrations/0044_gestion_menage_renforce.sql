ALTER TABLE "logement" ADD COLUMN "prestataire_remplacant_id" uuid;--> statement-breakpoint
ALTER TABLE "logement" ADD COLUMN "checklist_menage" text;--> statement-breakpoint
ALTER TABLE "logement" ADD COLUMN "photos_menage_min" integer DEFAULT 0 NOT NULL;