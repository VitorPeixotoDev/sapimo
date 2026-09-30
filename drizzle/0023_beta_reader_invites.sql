CREATE TABLE "betaReaderInvites" (
	"id" text PRIMARY KEY NOT NULL,
	"authorId" text NOT NULL,
	"readerId" text NOT NULL,
	"status" varchar(16) DEFAULT 'pending' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"respondedAt" timestamp
);
--> statement-breakpoint
ALTER TABLE "betaReaderInvites" ADD CONSTRAINT "betaReaderInvites_authorId_users_id_fk" FOREIGN KEY ("authorId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "betaReaderInvites" ADD CONSTRAINT "betaReaderInvites_readerId_users_id_fk" FOREIGN KEY ("readerId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "betaReaderInvites_author_reader_idx" ON "betaReaderInvites" USING btree ("authorId","readerId");--> statement-breakpoint
CREATE INDEX "betaReaderInvites_readerId_idx" ON "betaReaderInvites" USING btree ("readerId");