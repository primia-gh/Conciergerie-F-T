CREATE TABLE "message_envoye" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reservation_id" uuid NOT NULL,
	"modele_id" uuid NOT NULL,
	"envoye_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "modele_message" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nom" text NOT NULL,
	"contenu" text DEFAULT '' NOT NULL,
	"declencheur" text DEFAULT 'aucun' NOT NULL,
	"decalage_jours" integer DEFAULT 0 NOT NULL,
	"heure" integer DEFAULT 9 NOT NULL,
	"actif" boolean DEFAULT true NOT NULL,
	"ordre" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "message_envoye" ADD CONSTRAINT "message_envoye_reservation_id_reservation_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_envoye" ADD CONSTRAINT "message_envoye_modele_id_modele_message_id_fk" FOREIGN KEY ("modele_id") REFERENCES "public"."modele_message"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "message_envoye_sejour_modele_idx" ON "message_envoye" USING btree ("reservation_id","modele_id");