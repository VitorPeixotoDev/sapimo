CREATE TABLE "authorSites" (
	"userId" text PRIMARY KEY NOT NULL,
	"slug" varchar(80) NOT NULL,
	"pageData" jsonb NOT NULL,
	"publishedAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "authorSites" ADD CONSTRAINT "authorSites_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "authorSites_slug_idx" ON "authorSites" USING btree ("slug");