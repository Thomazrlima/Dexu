# Dexu — Geração VII, catálogo auditável (proposta, não publicar automaticamente)

Seis versões distintas: Sun (27, grupo 17), Moon (28, grupo 17), Ultra Sun (29, grupo 18), Ultra Moon (30, grupo 18), Let's Go Pikachu (31, grupo 19), Let's Go Eevee (32, grupo 19). Recorte **antes da primeira vitória sobre o Champion**, inclusive acessos comprovados em campanha, excluindo Pokémon de fora do próprio cartucho, distribuição externa, transferências Pokémon Bank/GO/Poké Ball Plus, pós-jogo, formas apenas de batalha e condições não auditadas. Troca-evolução devolvendo o mesmo exemplar nativo é admitida; não confundir com receber espécie externa. Escolhas exclusivas continuam alternativas, não simultâneas.

O Pokédex de cada versão é separado da lista de candidatos. SM tem 302 espécies no Alola Dex, USUM 403 e LGPE 153 (inclui Meltan/Melmetal como referência no Pokédex, não nativos). A referência nacional/global não implica disponibilidade nem existência de National Dex no jogo. Não misturar LGPE com as mecânicas 3DS: sem habilidades, sem breeding, sem held items/EV; parceiros distintos e não evoluem, Secret Techniques fora dos quatro golpes, Mega Evolution usa pedras no inventário sem item equipado, 59 de 60 TMs antes do Champion (TM60 pós).

| Versão | variantes nativas auditadas | espécies | dex regional | TMs | tutores | provas de egg move |
|---|---:|---:|---:|---:|---:|---:|
| Sun |333|329|302|94|8|923|
| Moon |333|329|302|94|8|922|
| Ultra Sun |478|475|403|94|58|1640|
| Ultra Moon |478|475|403|94|58|1628|
| Let's Go Pikachu |152|137|153|59|3|0|
| Let's Go Eevee |152|137|153|59|8|0|

The compact data's raw compatibility is NOT a proof; only `eligibleMoveRelations`, documented native acquisition rows, and explicit machine/tutor/egg-access witnesses are review candidates. Direct egg proofs are single-generation witness chains; unverified chains, retained moves, resource simultaneous legality, hidden ability access outside explicit SOS witnesses, battle-only forms and item availability beyond enumerated scope remain excluded. Hidden abilities not active; individual SOS witnesses are in audits for a future explicit adapter. Native acquisition list is **partial audited**, not a claim of exhaustive availability. All missing/unverified raw records and the regional species absent from native list are auditable in matching sidecars; not all latter are unavailable, many require follow-up.

## Sources and reproducibility

PokéAPI pinned CSV revision acf7a9d3a061c6865648e8dc6ce970ae664962fc, including historical stats/type/ability/evolution/encounter/learnset tables. `source-pins.json` records raw CSV hashes. `build_gen7.py` uses shared pinned core directory plus supplementary CSV files; `tm-locations.json` fact rows from version-specific Serebii lists below. Repoint the C directory to a downloaded pinned copy when running elsewhere.
- Official mechanics: https://press.pokemon.com/en/Z-MOVES-AND-ALOLAN-POKEMON-VARIANTS-ANNOUNCED-FOR-POKEMON-SUN-AND-POKE ; https://pokemonletsgo.pokemon.com/en-us/story/ ; https://press.pokemon.com/en-AU/Secret-Techniques-Exclusive-Moves-and-More-Revealed-in-Latest-Pokemon-
- Version-stage crosscheck: https://bulbapedia.bulbagarden.net/wiki/Poni_Grove ; https://bulbapedia.bulbagarden.net/wiki/Isle_Abeens ; https://bulbapedia.bulbagarden.net/wiki/Ultra_Warp_Ride ; https://bulbapedia.bulbagarden.net/wiki/Hidden_Ability ; https://bulbapedia.bulbagarden.net/wiki/Mega_Stone
- SM/USUM TM/tutors/items/gifts pages: https://www.serebii.net/sunmoon/tm.shtml ; https://www.serebii.net/ultrasunultramoon/tm.shtml ; https://www.serebii.net/sunmoon/movetutors.shtml ; https://www.serebii.net/ultrasunultramoon/movetutors.shtml ; https://www.serebii.net/sunmoon/items.shtml ; https://www.serebii.net/ultrasunultramoon/items.shtml
- LGPE: https://www.serebii.net/letsgopikachueevee/tms.shtml ; https://www.serebii.net/letsgopikachueevee/movetutors.shtml ; https://www.serebii.net/letsgopikachueevee/trade.shtml ; https://www.serebii.net/letsgopikachueevee/gift.shtml
- Sprite metadata pinned d7b009d97244ac1454f6ef44ed808ad5b9f8edab. Actual group GIFs, no generated art. SM has no separate source folder in this pin; any USUM GIF shown for SM must be labeled cross-edition visual reference, never exact original. USUM Poipole/Naganadel missing GIF, verified Gen VII icon fallback. LGPE has verified group icons/GIF for all 152 candidates; 10158/10159 GIFs (partner) 384×384, sample decoded 68/52 frames. Partner shiny locked; library asset existence does NOT authorize shiny choice. No claim all GIFs individually decoded; directory tree and git blob hashes checked, four sampled GIFs decoded.

Run `python build_gen7.py`, `python audit_sprites.py`, `python test_gen7.py`. Six regression tests passed. Review adapter before release. No main or website modifications.
