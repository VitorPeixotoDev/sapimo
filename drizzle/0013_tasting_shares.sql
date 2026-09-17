CREATE TABLE "tastingShares" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"chapterId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "tastingShares" ADD CONSTRAINT "tastingShares_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tastingShares" ADD CONSTRAINT "tastingShares_chapterId_tastingChapters_chapterId_fk" FOREIGN KEY ("chapterId") REFERENCES "public"."tastingChapters"("chapterId") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tastingShares_chapterId_idx" ON "tastingShares" USING btree ("chapterId");--> statement-breakpoint
CREATE INDEX "tastingShares_userId_idx" ON "tastingShares" USING btree ("userId");