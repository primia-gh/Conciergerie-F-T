CREATE TABLE "compteur_facturation" (
	"prefixe" text NOT NULL,
	"annee" integer NOT NULL,
	"dernier" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "compteur_facturation_prefixe_annee_pk" PRIMARY KEY("prefixe","annee")
);
--> statement-breakpoint
CREATE TABLE "document_facturation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" text NOT NULL,
	"numero" text NOT NULL,
	"periode" text NOT NULL,
	"proprietaire_id" uuid,
	"prestataire_id" uuid,
	"contenu" jsonb NOT NULL,
	"total" numeric(12, 2) NOT NULL,
	"emis_le" timestamp with time zone DEFAULT now() NOT NULL,
	"paye_le" timestamp with time zone,
	CONSTRAINT "document_facturation_numero_unique" UNIQUE("numero")
);
--> statement-breakpoint
CREATE TABLE "parametre_facturation" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"raison_sociale" text,
	"adresse" text,
	"siret" text,
	"email" text,
	"telephone" text,
	"regime_tva" text,
	"taux_tva" numeric(5, 2) DEFAULT '20' NOT NULL,
	"refacturer_menages" boolean DEFAULT false NOT NULL,
	"refacturer_incidents" boolean DEFAULT false NOT NULL,
	"conditions_paiement" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "document_facturation" ADD CONSTRAINT "document_facturation_proprietaire_id_proprietaire_id_fk" FOREIGN KEY ("proprietaire_id") REFERENCES "public"."proprietaire"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_facturation" ADD CONSTRAINT "document_facturation_prestataire_id_prestataire_id_fk" FOREIGN KEY ("prestataire_id") REFERENCES "public"."prestataire"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "document_facturation_proprietaire_idx" ON "document_facturation" USING btree ("type","periode","proprietaire_id");--> statement-breakpoint
CREATE UNIQUE INDEX "document_facturation_prestataire_idx" ON "document_facturation" USING btree ("type","periode","prestataire_id");--> statement-breakpoint
CREATE INDEX "document_facturation_periode_idx" ON "document_facturation" USING btree ("periode");