ALTER TABLE "reservation" ADD COLUMN "jeton_sejour" text DEFAULT replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') NOT NULL;--> statement-breakpoint
ALTER TABLE "reservation" ADD COLUMN "caution_statut" text;--> statement-breakpoint
ALTER TABLE "reservation" ADD COLUMN "arrivee_prevue" text;--> statement-breakpoint
ALTER TABLE "reservation" ADD COLUMN "personnes_annoncees" integer;--> statement-breakpoint
ALTER TABLE "reservation" ADD COLUMN "message_voyageur" text;--> statement-breakpoint
ALTER TABLE "reservation" ADD COLUMN "precheckin_le" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "reservation" ADD CONSTRAINT "reservation_jeton_sejour_unique" UNIQUE("jeton_sejour");