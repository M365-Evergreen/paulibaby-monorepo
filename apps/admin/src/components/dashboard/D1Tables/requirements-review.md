# Review: D1Tables requirements.md

Source: [requirements.md](file:///c:/Users/paul/repos/paulibaby-monorepo/apps/admin/src/components/D1Tables/requirements.md)

## 1. Checked against the repo

| # | Finding | Severity | Where |
| --- | --- | --- | --- |
| V1 | `migrations_dir: "admin/migrations"` is resolved relative to wrangler.jsonc, so it points at `apps/admin/admin/migrations`. It should be `"migrations"`. | 🔴 Blocks migrations | [wrangler.jsonc#L29](file:///c:/Users/paul/repos/paulibaby-monorepo/apps/admin/wrangler.jsonc#L29) |
| V2 | The `durable_objects` binding for `CfAiPaulibaby` and the `migrations` `new_sqlite_classes` entry look copied from agent. Admin doesn't export that class, so **deploy will fail**. Remove both, or reference agent's DO with `script_name`. | 🔴 Blocks deploy | [wrangler.jsonc#L17-L43](file:///c:/Users/paul/repos/paulibaby-monorepo/apps/admin/wrangler.jsonc#L17-L43) |
| V3 | The `ai` binding isn't used by anything in the requirements. | 🟡 Cleanup | L14 |
| V4 | The R2 binding points at `paulibaby-agent`. Decide whether Documents share agent's bucket or get their own (e.g. `paulibaby-documents`). | 🟡 Decision | L35 |
| V5 | `assets.run_worker_first: ["/api/*"]` is missing, so API calls can fall through to the SPA. | 🟡 | L6-L9 |
| V6 | `D1Tables.tsx` and `D1Tables.types.ts` don't typecheck: `TableProps<T>` / `TableColumn<T>` need a type argument (TS2314 ×3). `D1TablesProps.align` doesn't exist on `TableProps`, and `columns` is re-declared. | 🔴 Build | [D1Tables.tsx](file:///c:/Users/paul/repos/paulibaby-monorepo/apps/admin/src/components/D1Tables/D1Tables.tsx), [D1Tables.types.ts](file:///c:/Users/paul/repos/paulibaby-monorepo/apps/admin/src/components/D1Tables/D1Tables.types.ts) |
| V7 | `D1Tables/index.ts` is empty, so nothing is exported. | 🟡 | index.ts |
| V8 | The shared `Table` has no sorting (no clickable headers, no `aria-sort`), no loading or error state, and its row click only works with a mouse (`<tr onClick>` with no keyboard access). "Open a record" needs a keyboard path. | 🟡 Needed for FRs | [Table.tsx](file:///c:/Users/paul/repos/paulibaby-monorepo/packages/ui/src/components/primitives/Table/Table.tsx) |
| V9 | `0001_menus.sql` **already exists**, and it models menu items as a JSON column (`columns`) on `menus`. That conflicts with the requirement for a "Menus → Menu items" child table. Also, `updated_at` never changes after insert unless a trigger or the UPDATE statement sets it. | 🟠 Conflict | [0001_menus.sql](file:///c:/Users/paul/repos/paulibaby-monorepo/apps/admin/migrations/0001_menus.sql) |
| V10 | `tsc -b` in admin also fails on many existing errors in `packages/ui` (unused `props`, `verbatimModuleSyntax` type imports). These aren't caused by this work, but they'll block `pnpm build`. | 🟡 Pre-existing | packages/ui |

## 2. Gaps and ambiguities in the requirements

**Summary**
- It says "view and update **existing** tables in the bound D1 database(s)", but the Tables section says "the admin database is **new**". Say it's the admin D1 (`DB`) only, and whether "(s)" means more than one database is planned.

**Functional**
- FR "search the selected table by…" is unfinished. Name the columns per table (e.g. title, slug), or say "all text columns".
- **Delete** is missing. Add it (soft or hard delete?) or mark it out of scope on purpose.
- Filter vs search: say what "filter" means (per-column values? enum dropdowns? date ranges?).
- **Server-side vs client-side** sort, filter, and search isn't decided. Batched results combined with client-side sort only sorts the loaded page. See decision D1.
- Child tables: how do Form fields, Menu items, and Document revisions appear? (In the parent's modal? A drill-down? Their own entry in the dropdown?) The dropdown currently lists parent tables only.
- Validation: where do required fields and formats come from? Validate on both client and server.
- Unsaved changes: what happens when someone closes the modal mid-edit?

**Non-functional (missing)**
- **Auth/authorization**: who can view vs edit? `/api/*` must be protected, not just hidden in the UI.
- **Concurrency**: two admins editing the same row. Use optimistic locking with an `updated_at` or `version` check, and return 409 on conflict.
- **Audit**: `created_by` / `updated_by`, and maybe a change log.
- **"Small refresh"** needs a precise definition, e.g. "a write endpoint returns the saved row (`RETURNING *`) and the client updates its cache from it, so no list refetch". Same for create and delete.
- **Cache scope**: in memory only, or kept across reloads (localStorage/IndexedDB)? Show "last updated" next to Refresh?
- Measurable cost target, e.g. "page size 50; no query without `LIMIT`; no `COUNT(*)` per page load; refreshing an unchanged table reads ≤ 1 row".
- Accessibility: keyboard row open, focus trap in the modal, `aria-sort` on headers.
- Sizes: expected row count per table. This drives decision D1.

**Tables**
- Numbering error: item 5 ("Stores details of packages…") describes item 4 and isn't a separate table.
- **Forms / Form fields?** You have to choose between a normalised `form_fields` table and a JSON `definition` column on `forms`. Fields as a table are easier to query and edit one at a time. JSON matches a designer-style builder better and is versioned as one unit. Also: are form **submissions** in scope?
- **Menus / Menu items**: reconcile with the existing `0001_menus.sql` (V9). Items need `menu_id`, `parent_id` (for nesting), `sort_order`, `label`, `href`, `requires_auth`. Will this replace the static `treeNav.json` sidebars?
- **Documents (R2)**: D1 should hold metadata only (`r2_key`, `content_type`, `size`, `etag`, `current_revision_id`). Each revision gets its own R2 key. Define upload size limits, whether the upload goes through the Worker or a presigned URL, and how D1 and R2 stay in step on delete (delete R2 after the D1 commit, or have a cleanup job).
- **Packages from the repo**: pull at **build/CI time**. A script reads the `package.json` files in the pnpm workspace and writes a JSON asset, or upserts into D1 with `wrangler d1 execute`. Fetching from GitHub at runtime needs a token and is rate-limited. Since the repo is the source of truth, this table should probably be **read-only** in the UI, and it may not need D1 at all (a static JSON file would do).
- Shared columns for every table: `id`, `created_at`, `updated_at`, (`deleted_at`), plus indexes on the sort and search columns.

**Tasks**
- Missing: fix wrangler config (V1–V5), apply migrations locally and remotely, `wrangler types`, Worker API routes, client data layer (cache + refresh), auth, seed data, tests.
- "Wire up component to the D1 source" and "Update the component's table to use the D1" overlap. Split them into an **API** task and a **client data** task.
- "Add action button to launch modal / Do not apply functionality": make it clear the modal opens read-only now and editing is a later phase.
- Use forward slashes in paths (the `\\` shows up literally in Markdown), and remove the stray `1. 1.` at the end of the file.

## 3. Decisions needed

| ID | Decision | Recommendation |
| --- | --- | --- |
| D1 | Server-side or client-side sort/filter/search | Admin tables are probably < 1–2k rows. **Load each table once, cache it, and sort/filter/search in the browser.** That's the cheapest option (1 query per refresh) and the simplest. Switch a table to server-side keyset paging only if it grows past a set limit |
| D2 | Form fields: table or JSON | JSON `definition` + `version` on `forms` if it's a designer/builder; a table if fields are edited one by one |
| D3 | Menus: keep the `columns` JSON or add a `menu_items` table | A `menu_items` table with `parent_id`; replace 0001 while it's still unapplied |
| D4 | Packages source | Generated at build time, read-only |
| D5 | Documents bucket | Dedicated bucket |
| D6 | Generic or per-table UI | One generic `D1Tables` component driven by a **table registry** (`{ key, label, endpoint, columns, searchFields, formSchema, children }`) with a typed endpoint per table. That fits both "typed endpoint per table" and "dropdown of tables" |

---

## 4. Proposed rewrite

```markdown
# D1 tables component

## Summary
A generic admin component to browse, view, create and edit records in the admin D1
database (`DB`). Each table is described by an entry in a client-side table registry
and backed by a typed Worker endpoint.

## Scope
- In: Forms, Menus, Documents (+ child tables); Packages (read-only)
- Out (this phase): delete, bulk edit, import/export, form submissions

## Functional requirements
- FR1 Select a parent table from a dropdown in the header
- FR2 Search the selected table across its registered search fields
- FR3 Sort by clicking a column header (asc/desc/none)
- FR4 Filter by column (enum/boolean dropdowns; text contains)
- FR5 Open a record (click or Enter) in a read-only modal, including child records
- FR6 Switch the modal to edit mode via an Edit button; save or cancel (warn on unsaved changes)
- FR7 Add a new record from the header
- FR8 Refresh the table manually; show "Last updated <time>"

## Non-functional requirements
- NFR1 Cost: one typed endpoint per table; every query has a LIMIT; no COUNT(*) per load
- NFR2 Cache: results cached client-side (persisted across reloads); no automatic refetch
- NFR3 Small refresh: create/update return the saved row (RETURNING *) and the
  client patches its cache; no list refetch
- NFR4 Tables ≤ 2,000 rows are loaded once and sorted/filtered/searched client-side;
  larger tables use server-side keyset pagination (page size 50)
- NFR5 Security: /api/* requires an authenticated admin; inputs validated server-side;
  identifiers never interpolated from user input
- NFR6 Concurrency: updates send `updated_at`; server returns 409 if it changed
- NFR7 Accessibility: keyboard row activation, aria-sort, modal focus trap
- NFR8 Audit: created_at/updated_at (+ created_by/updated_by) on every table

## Tables
| Table | Children | Notes |
| --- | --- | --- |
| forms | form_fields *or* `definition` JSON (decide) | |
| menus | menu_items (`parent_id` for nesting, `sort_order`) | replaces 0001 `columns` JSON |
| documents | document_revisions | metadata in D1, files in R2 (`r2_key` per revision) |
| packages | – | read-only; generated from workspace package.json at build time |

## Current state
- Shared `Table` in `packages/ui/src/components/primitives/Table`, used by
  `apps/admin/src/components/D1Tables` (needs generic typing fix)
- `apps/admin/migrations/0001_menus.sql` exists (to be revised per Tables)

## Tasks
### Phase 1 – data
- [ ] Fix wrangler.jsonc (migrations_dir, remove DO/AI, run_worker_first, R2 bucket)
- [ ] Write migrations 0001–000N; apply locally (`wrangler d1 migrations apply DB --local`)
- [ ] `wrangler types`; Worker routes `GET/POST /api/<table>`, `GET/PATCH /api/<table>/:id`
- [ ] Packages sync script (build-time)
### Phase 2 – UI (read)
- [ ] Fix D1Tables generic types; export from index.ts
- [ ] Table registry + client cache with manual refresh
- [ ] Header: table dropdown, search, refresh, "Add" button
- [ ] Sortable headers in shared Table (aria-sort, keyboard)
- [ ] Row action opens read-only modal (no edit functionality yet)
### Phase 3 – UI (write)
- [ ] Edit/create forms with validation; cache patch on save; 409 handling

## Acceptance criteria
- Switching tables or reloading the page makes no API call unless Refresh is clicked
- Saving a record updates the row in place without refetching the list
- Every endpoint rejects unauthenticated requests
```
