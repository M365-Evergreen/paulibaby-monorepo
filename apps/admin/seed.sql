-- Idempotent local development seed data (not a numbered migration)

-- Menus (3 rows)
INSERT OR IGNORE INTO menus (id, name, slug, created_by, updated_by) VALUES
  (1, 'Main Navigation', 'main-navigation', 'seed', 'seed'),
  (2, 'Footer Links', 'footer-links', 'seed', 'seed'),
  (3, 'Admin Sidebar', 'admin-sidebar', 'seed', 'seed');

-- Menu items (5 rows, including parent/child nesting)
INSERT OR IGNORE INTO menu_items (id, menu_id, parent_id, label, href, requires_auth, sort_order, created_by, updated_by) VALUES
  (1, 1, NULL, 'Home', '/', 0, 10, 'seed', 'seed'),
  (2, 1, NULL, 'Resources', '/resources', 0, 20, 'seed', 'seed'),
  (3, 1, 2, 'Documentation', '/resources/docs', 0, 10, 'seed', 'seed'),
  (4, 2, NULL, 'Privacy Policy', '/privacy', 0, 10, 'seed', 'seed'),
  (5, 3, NULL, 'D1 Tables', '/admin/tables', 1, 10, 'seed', 'seed');

-- Forms (4 rows)
INSERT OR IGNORE INTO forms (id, name, slug, definition, version, status, created_by, updated_by) VALUES
  (1, 'Contact Us', 'contact-us', '{"fields":[{"name":"email","type":"email","required":true},{"name":"message","type":"textarea","required":true}]}', 2, 'published', 'seed', 'seed'),
  (2, 'Newsletter Signup', 'newsletter-signup', '{"fields":[{"name":"email","type":"email","required":true}]}', 1, 'published', 'seed', 'seed'),
  (3, 'Beta Access Request', 'beta-access-request', '{"fields":[{"name":"name","type":"text","required":true},{"name":"company","type":"text","required":false}]}', 1, 'draft', 'seed', 'seed'),
  (4, 'Legacy Feedback', 'legacy-feedback', '{"fields":[{"name":"rating","type":"number","min":1,"max":5}]}', 3, 'archived', 'seed', 'seed');

-- Documents (3 rows; current_revision_id populated after document_revisions insert)
INSERT OR IGNORE INTO documents (id, title, slug, current_revision_id, created_by, updated_by) VALUES
  (1, 'Onboarding Guide', 'onboarding-guide', NULL, 'seed', 'seed'),
  (2, 'Security Policy', 'security-policy', NULL, 'seed', 'seed'),
  (3, 'Release Checklist', 'release-checklist', NULL, 'seed', 'seed');

-- Document revisions (5 rows)
INSERT OR IGNORE INTO document_revisions (id, document_id, r2_key, content_type, size, etag, created_by) VALUES
  (1, 1, 'documents/onboarding-guide/v1.pdf', 'application/pdf', 245120, '"etag-onboard-v1"', 'seed'),
  (2, 1, 'documents/onboarding-guide/v2.pdf', 'application/pdf', 268400, '"etag-onboard-v2"', 'seed'),
  (3, 2, 'documents/security-policy/v1.md', 'text/markdown', 14320, '"etag-security-v1"', 'seed'),
  (4, 3, 'documents/release-checklist/v1.md', 'text/markdown', 8192, '"etag-release-v1"', 'seed'),
  (5, 3, 'documents/release-checklist/v2.md', 'text/markdown', 9410, '"etag-release-v2"', 'seed');

-- Link documents to their latest revision
UPDATE documents SET current_revision_id = 2 WHERE id = 1 AND current_revision_id IS NULL;
UPDATE documents SET current_revision_id = 3 WHERE id = 2 AND current_revision_id IS NULL;
UPDATE documents SET current_revision_id = 5 WHERE id = 3 AND current_revision_id IS NULL;

-- Packages (4 rows)
INSERT OR IGNORE INTO packages (id, name, version, path, description, private, dependencies, created_by, updated_by) VALUES
  (1, '@paulibaby/admin', '0.1.0', 'apps/admin', 'Admin dashboard and Cloudflare Worker API', 1, '{"react":"^19.0.0","@paulibaby/ui":"workspace:*"}', 'seed', 'seed'),
  (2, '@paulibaby/ui', '0.1.0', 'packages/ui', 'Shared React UI component library', 1, '{"react":"^19.0.0"}', 'seed', 'seed'),
  (3, '@paulibaby/config', '0.1.0', 'packages/config', 'Shared TypeScript and lint configuration', 1, '{}', 'seed', 'seed'),
  (4, '@paulibaby/utils', '0.2.0', 'packages/utils', 'Common utility helpers shared across apps', 0, '{}', 'seed', 'seed');
