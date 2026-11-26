CREATE OR REPLACE FUNCTION sapimo_username_base(raw_name text, raw_email text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
DECLARE
  base text;
BEGIN
  base := lower(coalesce(nullif(btrim(raw_name), ''), split_part(coalesce(raw_email, ''), '@', 1), 'leitor'));
  base := translate(base, 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn');
  base := regexp_replace(base, '[^a-z0-9_]+', '', 'g');
  base := regexp_replace(base, '^[^a-z]+', '');
  IF base IS NULL OR length(base) < 3 THEN
    base := 'leitor';
  END IF;
  IF base IN (
    'sapimo', 'admin', 'suporte', 'support', 'root', 'system',
    'oficial', 'null', 'undefined', 'api', 'www'
  ) THEN
    base := left(base, 23) || '1';
  END IF;
  RETURN left(base, 24);
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION sapimo_username_base(text, text) FROM PUBLIC;
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "username" varchar(30);
--> statement-breakpoint
DO $$
DECLARE
  rec record;
  base text;
  candidate text;
  n integer;
BEGIN
  FOR rec IN
    SELECT id, name, email
    FROM "users"
    WHERE "username" IS NULL
    ORDER BY id
  LOOP
    base := sapimo_username_base(rec.name, rec.email);
    n := 0;
    LOOP
      IF n = 0 THEN
        candidate := base;
      ELSE
        candidate := left(base, 30 - length(n::text)) || n::text;
      END IF;
      EXIT WHEN candidate ~ '^[a-z][a-z0-9_]{2,29}$'
        AND NOT EXISTS (SELECT 1 FROM "users" WHERE "username" = candidate);
      n := n + 1;
      IF n > 10000 THEN
        RAISE EXCEPTION 'não foi possível gerar username único para %', rec.id;
      END IF;
    END LOOP;
    UPDATE "users" SET "username" = candidate WHERE id = rec.id;
  END LOOP;
END;
$$;
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "username" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_username_unique" UNIQUE ("username");
--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_username_format" CHECK ("username" ~ '^[a-z][a-z0-9_]{2,29}$');
--> statement-breakpoint
CREATE OR REPLACE FUNCTION sapimo_assign_username()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  base text;
  candidate text;
  n integer := 0;
BEGIN
  IF NEW."username" IS NOT NULL AND btrim(NEW."username") <> '' THEN
    NEW."username" := lower(btrim(NEW."username"));
    RETURN NEW;
  END IF;

  base := sapimo_username_base(NEW.name, NEW.email);
  LOOP
    IF n = 0 THEN
      candidate := base;
    ELSE
      candidate := left(base, 30 - length(n::text)) || n::text;
    END IF;
    EXIT WHEN candidate ~ '^[a-z][a-z0-9_]{2,29}$'
      AND NOT EXISTS (SELECT 1 FROM "users" WHERE "username" = candidate);
    n := n + 1;
    IF n > 10000 THEN
      RAISE EXCEPTION 'não foi possível gerar username único';
    END IF;
  END LOOP;

  NEW."username" := candidate;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION sapimo_assign_username() FROM PUBLIC;
--> statement-breakpoint
DROP TRIGGER IF EXISTS "users_assign_username" ON "users";
--> statement-breakpoint
CREATE TRIGGER "users_assign_username"
BEFORE INSERT ON "users"
FOR EACH ROW
EXECUTE FUNCTION sapimo_assign_username();
