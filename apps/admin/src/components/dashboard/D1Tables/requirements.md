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
- NFR3 Small refresh: create/update return the saved row (`RETURNING *`) and the
  client patches its cache; no list refetch
- NFR4 Tables ≤ 2,000 rows are loaded once and sorted/filtered/searched client-side;
  larger tables use server-side keyset pagination (page size 50)
- NFR5 Security: inputs validated server-side; identifiers never interpolated from user input; Worker auth middleware deferred (access restricted in Cloudflare dashboard for now)
- NFR6 Concurrency: updates send `updated_at`; server returns 409 if it changed
- NFR7 Accessibility: keyboard row activation, `aria-sort`, modal focus trap
- NFR8 Audit: `created_at`/`updated_at` (+ `created_by`/`updated_by`) on every table

## Tables

| Table | Children | Notes |
| --- | --- | --- |
| forms | form_fields *or* `definition` JSON (decide) | |
| menus | menu_items (`parent_id` for nesting, `sort_order`) | replaces 0001 `columns` JSON |
| documents | document_revisions | metadata in D1, files in R2 (`r2_key` per revision) |
| packages | – | read-only; generated from workspace package.json at build time |

## Open decisions

| ID | Decision | Recommendation |
| --- | --- | --- |
| D1 | Server-side vs client-side sort/filter/search | Client-side for tables ≤ 2,000 rows (NFR4) |
| D2 | Form fields: table vs JSON `definition` | JSON `definition` + `version` if builder-style; table if fields are edited individually |
| D3 | Menus: `columns` JSON vs `menu_items` table | `menu_items` table; revise 0001 while unapplied |
| D4 | Packages source | Build-time generation, read-only |
| D5 | Documents R2 bucket | Dedicated bucket (currently bound to `paulibaby-agent`) |
| D6 | Generic vs per-table UI | Generic `D1Tables` driven by a table registry |

## Current state

- Shared `Table` in `packages/ui/src/components/primitives/Table`, used by
  `apps/admin/src/components/D1Tables` (generic typing fixed)
- `apps/admin/migrations/0001_menus.sql` exists (to be revised per Tables)
- `apps/admin/wrangler.jsonc` binds `DB` (D1, `migrations_dir: "migrations"`) and `R2`;
  `/api/*` runs the Worker first

## Tasks

### Phase 1 – data

- [x] Fix wrangler.jsonc (migrations_dir, remove DO/AI, run_worker_first)
- [ ] Decide R2 bucket (D5)
- [x] Write migrations 0001–000N; apply locally (`wrangler d1 migrations apply DB --local`)
- [ ] `wrangler types`; Worker routes `GET/POST /api/<table>`, `GET/PATCH /api/<table>/:id`
- [ ] Packages sync script (build-time)

### Phase 2 – UI (read)

- [x] Fix D1Tables generic types; export from index.ts
- [ ] Table registry + client cache with manual refresh
- [ ] Header: table dropdown, search, refresh, "Add" button
- [x] Sortable headers in shared Table (`aria-sort`, keyboard)
- [ ] Row action opens read-only modal (no edit functionality yet)

### Phase 3 – UI (write)

- [ ] Edit/create forms with validation; cache patch on save; 409 handling

## Acceptance criteria

- Switching tables or reloading the page makes no API call unless Refresh is clicked
- Saving a record updates the row in place without refetching the list
- Invalid payloads and stale `updated_at` writes (409) are rejected server-side
