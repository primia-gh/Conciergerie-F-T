CREATE TABLE "calendrier_source" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"logement_id" uuid NOT NULL,
	"plateforme" text NOT NULL,
	"url" text NOT NULL,
	"actif" boolean DEFAULT true NOT NULL,
	"derniere_synchronisation" timestamp with time zone,
	"derniere_erreur" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "reservation" ADD COLUMN "type" text DEFAULT 'reservation' NOT NULL;--> statement-breakpoint
ALTER TABLE "reservation" ADD COLUMN "nom_voyageur" text;--> statement-breakpoint
ALTER TABLE "reservation" ADD COLUMN "note" text;--> statement-breakpoint
ALTER TABLE "reservation" ADD COLUMN "source_id" uuid;--> statement-breakpoint
ALTER TABLE "calendrier_source" ADD CONSTRAINT "calendrier_source_logement_id_logement_id_fk" FOREIGN KEY ("logement_id") REFERENCES "public"."logement"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "calendrier_source_logement_url_idx" ON "calendrier_source" USING btree ("logement_id","url");--> statement-breakpoint
ALTER TABLE "reservation" ADD CONSTRAINT "reservation_source_id_calendrier_source_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."calendrier_source"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "reservation_externe_idx" ON "reservation" USING btree ("logement_id","canal","identifiant_externe");--> statement-breakpoint
CREATE INDEX "reservation_logement_dates_idx" ON "reservation" USING btree ("logement_id","date_arrivee");