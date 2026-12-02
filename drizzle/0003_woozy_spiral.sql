ALTER TABLE "analysis" ADD COLUMN "location" geography(Point,4326);--> statement-breakpoint
CREATE INDEX "analysis_location_idx" ON "analysis" USING gist ("location");