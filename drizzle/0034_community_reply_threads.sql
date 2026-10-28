CREATE TABLE "communityReplyLikes" (
	"replyId" text NOT NULL,
	"userId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "communityReplyLikes_replyId_userId_pk" PRIMARY KEY("replyId","userId")
);
--> statement-breakpoint
ALTER TABLE "communityReplies" ADD COLUMN "parentId" text;--> statement-breakpoint
ALTER TABLE "communityReplyLikes" ADD CONSTRAINT "communityReplyLikes_replyId_communityReplies_id_fk" FOREIGN KEY ("replyId") REFERENCES "public"."communityReplies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "communityReplyLikes" ADD CONSTRAINT "communityReplyLikes_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "communityReplyLikes_userId_idx" ON "communityReplyLikes" USING btree ("userId");--> statement-breakpoint
ALTER TABLE "communityReplies" ADD CONSTRAINT "communityReplies_parentId_communityReplies_id_fk" FOREIGN KEY ("parentId") REFERENCES "public"."communityReplies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "communityReplies_parentId_idx" ON "communityReplies" USING btree ("parentId");