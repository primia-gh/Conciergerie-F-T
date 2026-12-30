ALTER TABLE "logement" ADD COLUMN "jeton_calendrier" text;--> statement-breakpoint
ALTER TABLE "logement" ADD CONSTRAINT "logement_jeton_calendrier_unique" UNIQUE("jeton_calendrier");