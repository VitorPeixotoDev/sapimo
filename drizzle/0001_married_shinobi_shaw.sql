CREATE TABLE "userPreferences" (
	"userId" text PRIMARY KEY NOT NULL,
	"primaryRole" varchar(32) NOT NULL,
	"favoriteGenres" text[] DEFAULT '{}' NOT NULL,
	"proseStyle" varchar(64) NOT NULL,
	"favoriteAuthors" text[] DEFAULT '{}' NOT NULL,
	"onboardingCompleted" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "userPreferences" ADD CONSTRAINT "userPreferences_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;