CREATE TABLE "avis" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"logement_id" uuid NOT NULL,
	"source" text NOT NULL,
	"note" numeric(2, 1) NOT NULL,
	"note_proprete" numeric(2, 1),
	"commentaire" text,
	"date_avis" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stock_article" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"logement_id" uuid,
	"nom" text NOT NULL,
	"categorie" text NOT NULL,
	"quantite" integer DEFAULT 0 NOT NULL,
	"seuil_alerte" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "menage" ADD COLUMN "note_qualite" integer;--> statement-breakpoint
ALTER TABLE "avis" ADD CONSTRAINT "avis_logement_id_logement_id_fk" FOREIGN KEY ("logement_id") REFERENCES "public"."logement"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_article" ADD CONSTRAINT "stock_article_logement_id_logement_id_fk" FOREIGN KEY ("logement_id") REFERENCES "public"."logement"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "avis_logement_date_idx" ON "avis" USING btree ("logement_id","date_avis");--> statement-breakpoint
CREATE INDEX "stock_article_logement_idx" ON "stock_article" USING btree ("logement_id");