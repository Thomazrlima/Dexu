# Unova Gen V — version-specific native campaign candidate audit

Sources: PokéAPI CSVs frozen at `acf7a9d3a061c6865648e8dc6ce970ae664962fc`; original Nintendo DS sprite data in PokéAPI/sprites tree `d7b009d97244ac1454f6ef44ed808ad5b9f8edab`. Stage gates, machine/tutor locations and special encounters cross-checked against version-specific Serebii Pokéarth / game guides and Bulbapedia game-mechanics references, URLs in the snapshots.

| Edition | Version / group | Scope | Native species / forms | Proven move-method records | Hidden ability choices |
|---|---|---|---:|---:|---:|
| Black | 17 / 11 | Before the first N/Ghetsis story ending | 141 / 142 | 6226 | 0 |
| White | 18 / 11 | Before the first N/Ghetsis story ending | 141 / 142 | 6222 | 0 |
| Black 2 | 21 / 14 | Before first Iris Champion victory | 229 / 230 | 11774 | 54 |
| White 2 | 22 / 14 | Before first Iris Champion victory | 229 / 230 | 11735 | 54 |

These are conservative candidate catalogs rather than a guarantee of all jointly legal combinations. A team may choose one starter family and, in original BW, one fossil family; the individual catalog displays alternatives. Native capture/evolution/gift/trade evidence stays separate from raw compatibility, and event distributions, external transfers, Dream World/Radar, postgame-only routes, postgame daycare in BW2, and unproved joint combinations are excluded. Blue-striped Basculin has a specifically documented ordinary ability exception in White (NPC trade Rock Head, versus wild Reckless/Adaptability); the third outcome is an alternate source, not a third ordinary ability. Hidden Grotto species use only proven hidden access. Same-version DS `generation-v/black-white` sprites cover all 649 National species, plus native Basculin form and two Kyurem mascots, with verified normal/shiny static and GIF file presence. Mascots' GIFs were decoded, 143/95/172/357 frames respectively; no animated fallback to later games. Kyurem fusions are only hero/identity sprites, not native pre-ending candidates.

Regional Pokédex membership (156/301) and postgame National reference (649) do not mean all species are native before the ending. Source limits and missing regional identifiers are explicit. The runtime adapter verifies provenance and rejects unsupported/ambiguous availability (including cross-specimen legality). A structural audit is not a complete human proof of every route and compound moveset; do not label these catalogs exhaustive.

## Reproduction
`scripts/build-gen5-catalogs.py` reads the pinned core CSVs, extra stats/forms CSVs, and local HTML source snapshots. Run with `--csv`, `--extra-csv`, `--sources`, `--out`, `--public` (version-dex destination). Original source URLs are in the generator. The source HTML is not redistributable as a full replica.

`scripts/audit-gen5-catalogs.py` independently checks raw learns by version group, exact source encounter rows, machine/tutor/egg gates, ability exceptions, National/reference scope, and sprite tree hashes plus decoded mascot files. Run with `--csv`, `--out`, `--public` (datasets root), `--sprites-tree` (recursive Git tree JSON for the pinned subtree), `--hero` (original eight fixture bytes). It writes `gen5-audit.json` and `sprites-audit-gen5.json`.

All four runtime adapters and independent offline source tests passed. Automated provenance/format checks do not supplant gameplay testing; no main branch merge is implied by this data-only bundle.
