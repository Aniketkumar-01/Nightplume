# Neverless features for Nightplume

Reviewed 29 December 2026 against the [interactive field reference](https://docs.neverless.moe/player) and [service overview](https://docs.neverless.moe/). Neverless is an independent fan project. The data below describes schema version 0.3.0. We have no developer key and have made no player requests. The schema lists observed fields. A particular player may show less.

## What works without approval

Nightplume’s Builds screen uses an offline English name index from the [game files](https://docs.neverless.moe/files). Players can keep multiple setups for a character, duplicate a build, compare stat changes and copy gear and stats without private notes. The Blackbird example uses illustrative stats. The live player API is disconnected.

The file service provides JSON tables, additional game assets, text references, English, German, Spanish, French, Japanese, Korean, Russian and both Chinese translations, WebP UI images, game versions, a file manifest and type definitions. Artwork and game text remain the owners’ property.

For a catalog refresh, cache the following files from the [game file service](https://files.neverless.moe/) in one directory with their original basenames. Use a single game version and respect cache headers.

- `version.json`
- `datatable/fork/dt_forkitemdata.json`
- `datatable/equipment/dt_equipmentsuitdata.json`
- `text/st_fork.json`
- `localization/en.json`

Run `python3 scripts/build-catalog.py DIRECTORY`, review the label changes and run `npm test`. The app ships only game IDs and short names. Players can still type a custom name when the index is stale.

Two public API routes provide [service status](https://api.neverless.moe/status) and the [machine-readable response schema](https://api.neverless.moe/schema). These provide service health, version, maintenance, currently served regions, access mode, cache lifetimes and field types. Neither route retrieves a player.

## What an approved key could add

[Player Lookup](https://docs.neverless.moe/player) accepts a 12-digit UID and an optional region. The service lists Asia, America, Europe and Southeast Asia. One response contains a player card and detail record. This is a grouped inventory of the documented fields, including optional fields. Game-specific IDs require lookups in the tables above.

| Group | Available data |
| --- | --- |
| Identity and display | UID, region, name, signature, avatar, frame, background, title, custom title settings and visible birthday month and day |
| Social and privacy | Platform, online status, last-time field, friend acceptance, visibility of profile statistics, player list, birthday, estate and vehicle. The schema includes platform-specific account fields that Nightplume should discard. |
| Progress | Player and world levels, play days, furniture level, character, figure, achievement and Arc counters, medal IDs, unlock records, styles, custom values and raw rank data |
| Showcased characters | Character and role IDs, translated name references, level, EXP, breakthrough, awakening, equipped and other state flags, outfit ID and affinity modifiers |
| Abilities | Skill IDs, tags and levels, passive skills, city ability levels, attribute identifiers, awakening effects and their unlock states |
| Equipped Arc | Item ID, enhancement, breakthrough and stars. The game schema calls this ForkInfo. |
| Cartridge and Modules | Equipment and core slots, grid positions, state, item IDs, upgrade levels, base modifiers, rolled property names and values. Map these to gear labels before display. |
| Property | Public estate ID list and furniture level. The schema does not promise a complete furniture inventory or layout. |
| Vehicles | Vehicle IDs, plates, skins, modules, owned module references, glass, roof, passenger IDs, health, part endurance and remaining uses. Tire status is listed with no documented subfields. |
| Fish displays | Fish item, weight, length and scale for vehicle displays. This is not a complete fishing log. |
| Racing | Current season ID, tier, score, commonly used vehicle, mileage and best time |
| Bidding | Bid count, wins, peak bid and income, total income and assets, frequent character and timestamped records including outcome, bid, value and income |
| Collections | Collection count, exhibition items, cabinet level, cabinet IDs, item IDs and display coordinates |
| Other scores | TetrisGameScore and raw rank maps with no guaranteed public rank interpretation |

The player response does not document automatic stamina, wallet balances, pull history, pity, daily tasks, event completion, quest logs, exploration percentages, battle logs or reward claims. Do not infer missing details from a hidden character list. The website's polished cards, text descriptions and calculated attributes may combine raw fields with game files. Rankings, DPS estimates and optimization would need separate logic and validation.

## Proposed access model

1. Have the player choose a region and request a single profile refresh. Never enumerate UIDs. Any backend must keep the [project key](https://docs.neverless.moe/keys) out of the apps and GitHub.
2. Apply the profile visibility settings before selecting a minimal set of fields. Ignore platform IDs, presence, birthday and other fields irrelevant to Builds. Clear hidden entries on refresh. Keep personal notes separate.
3. Follow [cache and limit rules](https://docs.neverless.moe/limits). Share requests by UID and region. Respect max-age, currently five minutes for hits and one minute for misses. Honor Retry-After for rate limits and temporary outages. Unknown regions can cost up to four searches.
4. Offer an explicit preview before saving a setup locally. Keep existing manually entered builds usable offline. Label stale data and support deletion.
5. In an application to Neverless, include the demo, planned features and a volume estimate with the assumed number of testers and refreshes. Do not present estimated traffic as observed use.
