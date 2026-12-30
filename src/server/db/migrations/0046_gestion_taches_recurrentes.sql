CREATE TABLE "tache_recurrente" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"logement_id" uuid NOT NULL,
	"prestataire_id" uuid,
	"nom" text NOT NULL,
	"intervalle" integer NOT NULL,
	"unite" text NOT NULL,
	"prochaine_date" date NOT NULL,
	"montant" numeric(10, 2),
	"consignes" text,
	"actif" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "menage" ADD COLUMN "tache_recurrente_id" uuid;--> statement-breakpoint
ALTER TABLE "tache_recurrente" ADD CONSTRAINT "tache_recurrente_logement_id_logement_id_fk" FOREIGN KEY ("logement_id") REFERENCES "public"."logement"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tache_recurrente" ADD CONSTRAINT "tache_recurrente_prestataire_id_prestataire_id_fk" FOREIGN KEY ("prestataire_id") REFERENCES "public"."prestataire"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tache_recurrente_logement_idx" ON "tache_recurrente" USING btree ("logement_id");--> statement-breakpoint
ALTER TABLE "menage" ADD CONSTRAINT "menage_tache_recurrente_id_tache_recurrente_id_fk" FOREIGN KEY ("tache_recurrente_id") REFERENCES "public"."tache_recurrente"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "menage_tache_date_idx" ON "menage" USING btree ("tache_recurrente_id","date");