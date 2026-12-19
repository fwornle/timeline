# Dolt / Knowledge-Base History Source

The timeline can visualize the coding knowledge base's Dolt commit history
as a second event source, next to the existing git and spec sources. It is
opt-in: the default experience (a git repository URL) is unchanged.

## Enabling the mode

- Click **"View coding KB history (Dolt)"** on the welcome screen, or
- Open the app with the `?source=dolt` query parameter:
  `http://localhost:3001/?source=dolt`.

In Dolt mode the app treats the knowledge base as the "repository"
(`dolt://knowledge`) and loads commits from the observations API instead of
from a git server. A stale `dolt://` value in the saved preferences is
ignored, so it can never hide the welcome screen.

## Data flow

```mermaid
graph TD
    A[dolt sql-server :3850] --> B[km-core DoltPersistence]
    B --> C[obs-api :12436 /history/*]
    C --> D[Vite dev proxy /history]
    D --> E[DoltRepositoryService]
    E --> F[Timeline (3D cards + sidebar)]
```

The timeline never opens the Dolt database directly — it is a thin client to
`obs-api`, which owns the connection and the sanitization rules.

## API contract

Both endpoints live on `obs-api` (the coding repo, `lib/kb/history-routes.mjs`)
and are backed by `DoltPersistence.commitLog` / `commitDetail`.

### `GET /history/events?from=&to=&limit=&includeEmpty=`

Newest-first commit rows with per-commit entity diff counts.

- `limit` clamps to 1–500 (default 100).
- `from` / `to` bound `dolt_log.date` inclusively (ISO-8601).
- `includeEmpty` defaults to filtering out commits that touched no entities
  (schema DDL, `km-core: pending writes` housekeeping); `includeEmpty=1`
  returns them too. The filter applies before `limit`.

```json
{
  "success": true,
  "data": [{
    "commit": "6tp1kukn9g9qcfgt57ds38v0id3l7j5c",
    "committer": "consolidation",
    "date": "2026-12-19T12:04:45.243Z",
    "message": "add: insight \"Dashboard Token Usage Page\" […]",
    "entitiesAdded": 1, "entitiesModified": 0, "entitiesRemoved": 0
  }],
  "meta": { "returned": 1, "limit": 100, "includeEmpty": false }
}
```

### `GET /history/commit/:hash`

One commit's full entity diff. Each entity carries its state at that commit
(name, ontology class, description) plus a whitelisted metadata subset
(agent, project, theme, quality, files touched, source observation ids).

Sanitization rules (enforced server-side):

- Descriptions are capped at 2000 characters.
- Raw conversation `messages` are never returned.
- Removed entities return their name only; their description is not fetched.
- Embeddings are never returned.

## What the UI shows

- **3D cards**: emerald "KB COMMIT" cards with the commit message, entity
  counts and committer.
- **Sidebar** (`DoltDetailsView`): a readable headline (the full Intent
  sentence for observations, the entity name otherwise), formatted
  descriptions — observation `Intent/Approach/Artifacts/Result` fields,
  insight markdown headings and bullets, digest prose — plus agent/project/
  quality metadata and files touched. The commit hash is demoted to a
  footer line.
- **Metrics plot**: in Dolt mode the series show entity changes instead of
  lines/files — cumulative changes, per-interval changes and commit count,
  with labels switched accordingly.

## Known limitations

- The metrics bucketing attributes a day's events to the following day's
  point (behavior shared with the git series), so the most recent day may
  not be visible until the next commit lands.
- The sidebar lists at most 50 entities per commit.
- The dev proxy points at a local `obs-api` on port 12436; a production
  deployment of the timeline needs that endpoint configured.

## Related

- [Architecture](./architecture.md)
- [API documentation](./api.md)
- [Metrics visualization API](./metrics-visualization-api.md)
