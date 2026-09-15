CREATE TABLE "chapters" (
	"id" text PRIMARY KEY NOT NULL,
	"manuscriptId" text NOT NULL,
	"content" jsonb NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "chapters" ADD CONSTRAINT "chapters_manuscriptId_documents_id_fk" FOREIGN KEY ("manuscriptId") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "chapters_manuscriptId_idx" ON "chapters" USING btree ("manuscriptId");
--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "structure" jsonb;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION sapimo_split_nodes(nodes jsonb)
RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  result_nodes jsonb := '[]'::jsonb;
  result_chapters jsonb := '[]'::jsonb;
  node jsonb;
  node_id text;
  split jsonb;
BEGIN
  IF nodes IS NULL OR jsonb_typeof(nodes) <> 'array' THEN
    RETURN jsonb_build_object('nodes', '[]'::jsonb, 'chapters', '[]'::jsonb);
  END IF;

  FOR node IN SELECT value FROM jsonb_array_elements(nodes)
  LOOP
    node_id := node->>'id';
    IF node_id IS NULL OR node_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
      node_id := gen_random_uuid()::text;
    END IF;

    IF node->>'type' = 'folder' THEN
      split := sapimo_split_nodes(COALESCE(node->'children', '[]'::jsonb));
      result_nodes := result_nodes || jsonb_build_array(
        jsonb_build_object(
          'id', node_id,
          'type', 'folder',
          'title', COALESCE(NULLIF(BTRIM(node->>'title'), ''), 'Sem título'),
          'children', split->'nodes'
        )
      );
      result_chapters := result_chapters || COALESCE(split->'chapters', '[]'::jsonb);
    ELSE
      result_nodes := result_nodes || jsonb_build_array(
        jsonb_build_object(
          'id', node_id,
          'type', 'document',
          'title', COALESCE(NULLIF(BTRIM(node->>'title'), ''), 'Sem título')
        )
      );
      result_chapters := result_chapters || jsonb_build_array(
        jsonb_build_object(
          'id', node_id,
          'content', CASE
            WHEN jsonb_typeof(node->'content') = 'object' THEN node->'content'
            ELSE '{"type":"doc","content":[{"type":"paragraph"}]}'::jsonb
          END
        )
      );
    END IF;
  END LOOP;

  RETURN jsonb_build_object('nodes', result_nodes, 'chapters', result_chapters);
END;
$$;
--> statement-breakpoint
DO $$
DECLARE
  doc RECORD;
  payload jsonb;
  split jsonb;
  first_id text;
  active_id text;
  fallback_id text;
BEGIN
  FOR doc IN SELECT id, content FROM documents LOOP
    payload := CASE
      WHEN jsonb_typeof(doc.content) = 'object' THEN doc.content
      ELSE '{"type":"doc","content":[{"type":"paragraph"}]}'::jsonb
    END;

    IF payload->>'kind' = 'manuscript' THEN
      split := sapimo_split_nodes(COALESCE(payload->'nodes', '[]'::jsonb));
      first_id := split->'chapters'->0->>'id';
      active_id := COALESCE(payload->>'activeNodeId', '');

      IF active_id = '' OR NOT EXISTS (
        SELECT 1
        FROM jsonb_array_elements(split->'chapters') AS chapter
        WHERE chapter->>'id' = active_id
      ) THEN
        active_id := COALESCE(first_id, '');
      END IF;

      INSERT INTO chapters (id, "manuscriptId", content, "updatedAt")
      SELECT chapter->>'id', doc.id, chapter->'content', NOW()
      FROM jsonb_array_elements(split->'chapters') AS chapter
      ON CONFLICT (id) DO NOTHING;

      UPDATE documents
      SET structure = jsonb_build_object(
        'kind', 'manuscript',
        'templateId', COALESCE(NULLIF(payload->>'templateId', ''), 'freeform'),
        'activeNodeId', active_id,
        'nodes', COALESCE(split->'nodes', '[]'::jsonb)
      )
      WHERE id = doc.id;
    ELSE
      fallback_id := gen_random_uuid()::text;

      INSERT INTO chapters (id, "manuscriptId", content, "updatedAt")
      VALUES (fallback_id, doc.id, payload, NOW())
      ON CONFLICT (id) DO NOTHING;

      UPDATE documents
      SET structure = jsonb_build_object(
        'kind', 'manuscript',
        'templateId', 'freeform',
        'activeNodeId', fallback_id,
        'nodes', jsonb_build_array(
          jsonb_build_object(
            'id', fallback_id,
            'type', 'document',
            'title', 'Texto'
          )
        )
      )
      WHERE id = doc.id;
    END IF;
  END LOOP;
END;
$$;
--> statement-breakpoint
UPDATE documents
SET structure = jsonb_build_object(
  'kind', 'manuscript',
  'templateId', 'freeform',
  'activeNodeId', '',
  'nodes', '[]'::jsonb
)
WHERE structure IS NULL;
--> statement-breakpoint
ALTER TABLE "documents" ALTER COLUMN "structure" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "documents" DROP COLUMN "content";
--> statement-breakpoint
DROP FUNCTION IF EXISTS sapimo_split_nodes(jsonb);
