CREATE TABLE "betaFeedbackDismissals" (
	"commentId" text PRIMARY KEY NOT NULL,
	"authorId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "betaFeedbackDismissals" ADD CONSTRAINT "betaFeedbackDismissals_commentId_tastingComments_id_fk" FOREIGN KEY ("commentId") REFERENCES "public"."tastingComments"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "betaFeedbackDismissals" ADD CONSTRAINT "betaFeedbackDismissals_authorId_users_id_fk" FOREIGN KEY ("authorId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "betaFeedbackDismissals_authorId_idx" ON "betaFeedbackDismissals" USING btree ("authorId");
