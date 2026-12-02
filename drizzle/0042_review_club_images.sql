ALTER TABLE "reviewClubs" ADD COLUMN "coverImage" text;--> statement-breakpoint
ALTER TABLE "reviewClubs" ADD COLUMN "avatarImage" text;--> statement-breakpoint
CREATE TABLE "reviewClubCovers" (
	"clubId" text PRIMARY KEY NOT NULL,
	"bytes" "bytea" NOT NULL,
	"mime" varchar(32) NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviewClubAvatars" (
	"clubId" text PRIMARY KEY NOT NULL,
	"bytes" "bytea" NOT NULL,
	"mime" varchar(32) NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "reviewClubCovers" ADD CONSTRAINT "reviewClubCovers_clubId_reviewClubs_id_fk" FOREIGN KEY ("clubId") REFERENCES "public"."reviewClubs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviewClubAvatars" ADD CONSTRAINT "reviewClubAvatars_clubId_reviewClubs_id_fk" FOREIGN KEY ("clubId") REFERENCES "public"."reviewClubs"("id") ON DELETE cascade ON UPDATE no action;
