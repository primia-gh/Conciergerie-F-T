ALTER TABLE "logement" ADD COLUMN "jeton_guide" text DEFAULT replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') NOT NULL;--> statement-breakpoint
ALTER TABLE "menage" ADD COLUMN "annulation_auto" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "proprietaire" ADD COLUMN "jeton_acces" text DEFAULT replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') NOT NULL;--> statement-breakpoint
ALTER TABLE "logement" ADD CONSTRAINT "logement_jeton_guide_unique" UNIQUE("jeton_guide");--> statement-breakpoint
ALTER TABLE "proprietaire" ADD CONSTRAINT "proprietaire_jeton_acces_unique" UNIQUE("jeton_acces");