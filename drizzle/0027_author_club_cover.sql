CREATE TABLE "authorClubCovers" (
	"userId" text PRIMARY KEY NOT NULL,
	"bytes" bytea NOT NULL,
	"mime" varchar(32) NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "authorClubs" ADD COLUMN "caption" varchar(160) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "authorClubs" ADD COLUMN "hasCover" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "authorClubCovers" ADD CONSTRAINT "authorClubCovers_userId_authorClubs_userId_fk" FOREIGN KEY ("userId") REFERENCES "public"."authorClubs"("userId") ON DELETE cascade ON UPDATE no action;