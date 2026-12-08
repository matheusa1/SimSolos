CREATE TYPE "public"."sampling_sample_origin" AS ENUM('csv', 'manual');--> statement-breakpoint
-- Existing samplings came from a CSV: name them after the file (fallback when it is missing).
ALTER TABLE "sampling" ADD COLUMN "name" text;--> statement-breakpoint
UPDATE "sampling" SET "name" = coalesce(nullif("file_name", ''), 'Amostragem') WHERE "name" IS NULL;--> statement-breakpoint
ALTER TABLE "sampling" ALTER COLUMN "name" SET NOT NULL;--> statement-breakpoint
-- Existing samples get their row id as client id (unique within the sampling) and the CSV origin.
ALTER TABLE "sampling_sample" ADD COLUMN "client_id" text;--> statement-breakpoint
UPDATE "sampling_sample" SET "client_id" = "id"::text WHERE "client_id" IS NULL;--> statement-breakpoint
ALTER TABLE "sampling_sample" ALTER COLUMN "client_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "sampling_sample" ADD COLUMN "origin" "sampling_sample_origin" DEFAULT 'csv' NOT NULL;--> statement-breakpoint
ALTER TABLE "sampling_sample" ALTER COLUMN "origin" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "sampling_sample" ADD CONSTRAINT "sampling_sample_client_id_unique" UNIQUE("sampling_id","client_id");
