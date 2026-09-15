CREATE TABLE "dailyWords" (
	"userId" text NOT NULL,
	"date" date NOT NULL,
	"words" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "dailyWords_userId_date_pk" PRIMARY KEY("userId","date")
);
--> statement-breakpoint
ALTER TABLE "dailyWords" ADD CONSTRAINT "dailyWords_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;