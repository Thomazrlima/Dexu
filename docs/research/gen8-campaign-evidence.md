# Gen VIII — campaign evidence review (inactive)

Five edition-specific research snapshots; do not register/activate as complete catalogs until integration review. The national or regional Pokédex is **not** the list of native campaign candidates.

| Edition | Regional dex | Candidate species | Variants | Source-gated move relations | Direct egg proofs |
|---|---:|---:|---:|---:|---:|
| Sword | 400 | 369 | 381 | 14,731 | 621 |
| Shield | 400 | 369 | 382 | 14,765 | 618 |
| Brilliant Diamond | 151 | 173 | 173 | 4,751 | 370 |
| Shining Pearl | 151 | 175 | 175 | 4,807 | 396 |
| Legends: Arceus | 242 | 228 | 234 | 4,775 | not applicable |

The campaign counts include pre-Champion native species outside the regional index (BDSP), and mutually exclusive starter choices as alternatives, not simultaneously available by default. Versions are separate. PokeAPI compatibility is not evidence of access. The curated snapshots avoid external-save rewards, transfers, extinct events, and postgame paths. They are deliberately **partial**, not declarations that every possible acquisition or move has been proven.

## Sources and scope

- PokeAPI frozen commit [acf7a9d](https://github.com/PokeAPI/pokeapi/tree/acf7a9d3a061c6865648e8dc6ce970ae664962fc/data/v2/csv): exact version groups 20 (SwSh), 23 (BDSP), 24 (PLA). Native encounter rows exist for Sword (version 33) and Shield (34); raw BDSP/PLA encounter coverage is absent and must not be silently extrapolated.
- SwSh: base Galar before first Champion Leon, no DLC (version IDs 35/36/50/51 kept separate), no Hall of Fame records, fog, promotional raids or external-save gifts; exclude battle-only Gigantamax rows. Water-only locations Lake of Outrage and Axew's Eye cannot provide one-/two-star raids after the required Route 9 water bike upgrade. Fossils use native Digging Duo evidence; Shelmet/Karrablast return trades require both native parents. [Official starter tips](https://www.pokemon.com/us/features/top-tips-to-begin-your-pokemon-sword-or-pokemon-shield-adventure), [weather](https://www.serebii.net/swordshield/weather.shtml), [Watt Trader stock](https://bulbapedia.bulbagarden.net/wiki/Watt_Trader), [TMs](https://www.serebii.net/swordshield/tm.shtml), [TRs](https://www.serebii.net/swordshield/tr.shtml), [Digging Duo](https://www.serebii.net/swordshield/diggingduo.shtml).
- BDSP: before Cynthia under ordinary progression, excluding National Dex-required encounters even where an unusual pre-Champion path might be possible. Skull/Armor fossils edition-specific; Grand Underground native catches outside Sinnoh index are independent of dex listing. Evidence combines [official Grand Underground guide](https://diamondpearl.pokemon.com/en-us/trainersguide/grandunderground/), [official raising guide](https://diamondpearl.pokemon.com/en-us/trainersguide/fundamentals/raising/), [TMs](https://www.serebii.net/brilliantdiamondshiningpearl/tms.shtml), and independently researched game progression tables in [Altissimo1 pinned source](https://github.com/Altissimo1/altissimo1.github.io/tree/f6cfe6dd9ab1508a03fbd4ec4325f66f0daccd2d/Main-Series/BDSP/Pokedex). Pokétch field moves do not occupy team move slots.
- PLA: first story finale and credits (Mission 18), not Champion, no standard battle turn assumption, held items, egg breeding or abilities. Both story mascots available before credits; other starter alternatives mutually exclusive. Request 66 Manaphy/Phione uses native Pokémon and story conditions, no external software. Rank 1/3/6 Zisu moves are separately evidenced; mastery requires further conditions, not assumed. [Official gameplay](https://legends.arceus.pokemon.com/en-us/gameplay/), [Nintendo gameplay tips](https://www.nintendo.com/au/news-and-articles/prepare-for-your-pokemon-legends-arceus-adventure-with-these-newcomer-tips/), [Altissimo1 pinned game location, request and progression tables](https://github.com/Altissimo1/altissimo1.github.io/tree/f6cfe6dd9ab1508a03fbd4ec4325f66f0daccd2d/Supplementary-Series/Legends/Legends-Arceus).
- Egg proofs are limited to an exact-version native female target species, a native male donor with same egg group and an actual level-up relation. No blanket egg, incense, regional inheritance, multi-stage chains or hidden abilities. [SwSh nursery mechanics](https://www.serebii.net/swordshield/breedingmechanics.shtml), [BDSP official raising guide](https://diamondpearl.pokemon.com/en-us/trainersguide/fundamentals/raising/).

## Media

[PokeAPI sprites pinned d7b009d](https://github.com/PokeAPI/sprites/tree/d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/pokemon/versions/generation-viii): exact edition-group directories `sword-shield`, `brilliant-diamond-shining-pearl`, `legends-arceus` have sampled animated WebP normal/shiny and static PNG icons. Verified bytes for Grookey (810), Turtwig (387), Hisuian Decidueye (10244) show actual WebP animation header on normal+shiny, PNG IHDR for icons. These are community-derived game asset renders, not official published artwork. Full per-variant coverage has **not** been verified; missing media should be explicitly unavailable, never silently borrowed from another edition.

## Validation

The isolated Python check verified exact version-group move tuples, eligibility subset, evidence for each candidate, form mapping, regional dex list size, ability rules, parent links, direct egg donor groups/level relations and explicit exclusions. A separate domain adapter preflight passed all five (Sword 381 variants / 13,292 accepted pairs, Shield 382 / 13,334, BD 173 / 4,494, SP 175 / 4,547, PLA 234 / 4,232 only with explicit special adapter approval; without approval PLA remains ineligible). Deduplication and method gates mean adapter accepted pairs are fewer than raw method relations. No UI activation or production deployment in this branch.

Outstanding: machine/tutor subsets not yet individually verified, indirect egg chains, remaining native evolution/conditional-form edges, hidden abilities, DLC/postgame datasets, and full asset audits. Keep `contentScope.partial` true until a separate completeness audit. 
