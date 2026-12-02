-- BEAM Club Management — Login Gallery Post Details (CR-15)
-- Pure additive, re-runnable DDL adding optional post_url and expanding caption <= 2000 chars.

BEGIN;

ALTER TABLE login_gallery_items
  ADD COLUMN IF NOT EXISTS post_url text NULL;

ALTER TABLE login_gallery_items
  DROP CONSTRAINT IF EXISTS login_gallery_items_caption_chk;

ALTER TABLE login_gallery_items
  ADD CONSTRAINT login_gallery_items_caption_chk
  CHECK (caption IS NULL OR char_length(caption) <= 2000);

ALTER TABLE login_gallery_items
  DROP CONSTRAINT IF EXISTS login_gallery_items_post_url_chk;

ALTER TABLE login_gallery_items
  ADD CONSTRAINT login_gallery_items_post_url_chk
  CHECK (
    post_url IS NULL OR (
      char_length(post_url) BETWEEN 8 AND 2048
      AND post_url ~ '^https?://[^[:space:][:cntrl:]]+$'
    )
  );

INSERT INTO schema_migrations (version)
VALUES ('0010_login_gallery_post_details')
ON CONFLICT (version) DO NOTHING;

COMMIT;
