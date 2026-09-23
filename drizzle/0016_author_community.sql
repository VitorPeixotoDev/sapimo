CREATE TABLE "authorCommunities" (
	"userId" text PRIMARY KEY NOT NULL,
	"name" varchar(80) NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "authorCommunities" ADD CONSTRAINT "authorCommunities_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;