CREATE TABLE "userAvatars" (
	"userId" text PRIMARY KEY NOT NULL,
	"bytes" bytea NOT NULL,
	"mime" varchar(16) NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "userAvatars" ADD CONSTRAINT "userAvatars_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;