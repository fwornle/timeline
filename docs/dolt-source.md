# Dolt / Knowledge-Base Source

With `?source=dolt` the timeline shows the coding knowledge base instead of a git
repository: every observation, digest and insight is a card at its own date, and
curved arrows link each digest to the observations it was built from and each
insight to its digests. The user guide, with all controls, is on the coding docs
site: [Knowledge Timeline](https://fwornle.github.io/coding/knowledge-bases/timeline/).

![A digest opened in the sidebar, with its source observations and the insight that used it](images/kb-digest.png)

## Enabling the mode

- Open `http://localhost:3001/?source=dolt`, or
- click the card-stack icon (or **Open in timeline**) in the coding dashboard, or
- click **"View coding KB history (Dolt)"** on the welcome screen.

The knowledge base is the "repository" (`dolt://knowledge`); the settings dialog
shows it read-only and needs no URL. A `dolt://` value in the saved preferences of a
plain git session is ignored, so it can never hide the welcome screen.

URL parameters:

| Parameter | Effect |
|---|---|
| `focus=<id>` | open at that card: jump, pause playback, open its details (legacy digest ids are resolved through obs-api) |
| `theme=light\|dark\|system` | adopt that theme as the saved setting |

Both are removed from the URL once applied.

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

The routes live on `obs-api` (the coding repo, `lib/kb/history-routes.mjs`).

### `GET /history/knowledge?from=&to=&kinds=&limit=`

Every observation, digest and insight at its own date, each with the ids it was
built from (`derivedFrom` / `synthesizedFrom` edges). The default is everything:
~20k rows, a few MB.

### `GET /history/entity/:id`

One item in full plus what was built from it. Also resolves a legacy id to the
item's id (used by `?focus=`).


### `GET /history/events?from=&to=&limit=&offset=&includeEmpty=`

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

![The same view in dark mode, sidebar closed](images/kb-overview-dark.png)

- **Cards**: observations (green) in the outer lane on one side of the axis,
  digests (violet) on the other, insights (amber) beyond the digests
  (`utils/doltLayout.ts`). A digest sits at its latest source observation, the end
  of the work it summarises. KB commits that add none of these are cards in the
  inner lanes.
- **Arrows** (`TimelineEvents.tsx`): violet observation → digest, amber
  digest → insight, for every pair whose two cards are rendered. They fade towards
  both ends of the rendered stretch; the selected or hovered card's arrows are
  stronger. In play mode a digest or insight the now plane passes lights up its
  arrows, which fade back within 3 s.
- **Sidebar** (`DoltDetailsView`): observation fields (Intent, Approach,
  Artifacts, Result), digest prose, insight markdown, metadata, and the lineage
  lists (*Built from*, *Digested into*, *Used by*) whose entries jump to that card.
- **View**: the projection is shifted right by a quarter of the sidebar width
  (`SidebarViewShift.tsx`), open or not, so the cards clear the sidebar;
  selecting a card does not move the camera, so the card stays under the pointer.
  In the default view time runs from the top left towards the bottom right.
- **Theme**: the top-bar button steps System → Dark → Light; panels, scene and
  accent colours follow it.
- **Metrics strip**: *Knowledge* (cumulative observations, digests and
  insights), *Per interval* and *Other commits* instead of lines/files.

![An insight with the digests it was built from](images/kb-insight.png)

## Loading

`DoltRepositoryService.getHistory` fetches `/history/knowledge` (all items, ~4 s)
and calls `onItems` with them, so cards appear at once; the commit pages
(`/history/events`, 500 each) load in parallel behind them and are merged in
after 20-30 s. A new load (reload button) aborts one still running, and a caller
waiting on the aborted load receives the new load's result.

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
