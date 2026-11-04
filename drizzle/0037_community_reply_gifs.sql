CREATE TABLE "communityReplyGifs" (
	"replyId" text PRIMARY KEY NOT NULL,
	"bytes" bytea NOT NULL,
	"mime" varchar(32) NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "communityReplyGifs" ADD CONSTRAINT "communityReplyGifs_replyId_communityReplies_id_fk" FOREIGN KEY ("replyId") REFERENCES "public"."communityReplies"("id") ON DELETE cascade ON UPDATE no action;
