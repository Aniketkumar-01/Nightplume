# Design and data notes

Home links to the roster, event calendar, exploration tracker battle records and guides. Builds shows the tracked characters with the highest levels.

The player controls all personal data. Global events come from public notices. Personal demo dates, levels, builds, area names and scores are illustrative. Genshin-specific activities and rewards were left out.

- [NTE Meta character list](https://ntemeta.com/characters/) provided the reference for the 27 names, types and ranks. The local snapshot is editable in model.js and will not auto-update.
- [Official NTE site](https://nte.perfectworld.com/en/) provides public character and news links. The [Global character page](https://nte.perfectworld.com/en/main.html?nav=2&role=21) supplies the original Blackbird poster and 22 portrait sprites referenced in artwork.js. The sprite crop uses the publisher’s color frame. No character images are bundled or generated. The other five entries use original type symbols. Profile lets players turn off external artwork. The app uses the same symbols and city backdrop if an image cannot load.
- Nightplume uses original SVG navigation and stylized attribute symbols. The city backdrop is an existing AI-generated landscape with no character depiction. The bird meter adapts the user-supplied battle reference. Verify permission for distribution before publication.
- See THIRD_PARTY.txt for the bundled fonts and interface icons. See package-lock.json for software dependencies.

## Global calendar and reward amounts

The [scheduled workflow](../.github/workflows/rewards.yml) reads the [English Global notices](https://nte.perfectworld.com/en/article/news/gamenews/index.html) and the publisher’s [Steam announcements](https://store.steampowered.com/news/app/4508340). It extracts event periods and explicit quantities from supported update and maintenance notices. This is a best-effort parser. A format change or missing notice can leave gaps. The last event deadline approximates patch end. Server times stay in the game clock. Fixed timestamps appear in device time.

- **Official** marks the publisher’s amounts. The [1.6 notice](https://nte.perfectworld.com/en/article/news/gamenews/20261221/265734.html) includes 600 Annulith for eligible accounts plus 10 Solid Dice from seven login days.
- **Reported** fills gaps with matching per-event rewards from [NTE Build](https://www.ntebuild.com/pull-count) for the same patch. Two reports add 600 and 400 Annulith. The resulting 1,600 Annulith and 10 Solid Dice cover 20 limited pulls.
- **Estimate** uses individually reviewed assumptions from [GachaFans](https://gachafans.com/nte/news/version-1-6-events-free-annulith-and-rolls). The full 1.6 scenario uses the two smaller reported amounts above, 42 days of dailies, three challenge rotations and 15 shop dice. It totals 9,260 Annulith and 25 Solid Dice, or 82 pulls and 140 Annulith left over. The next patch initially uses a copy of these assumptions, not a published forecast.

For each new patch, review unsupported rows and estimates in [reviewed.json](../data/reviewed.json) and their matching source in [refresh.py](../scripts/refresh.py). Keep event IDs stable for local progress. Run `python3 tests/refresh.py` and `npm test`. New data goes to the game-data branch. Public data never includes game credentials, player IDs or personal progress. Checks stop publishing on invalid output. Verify scheduled runs after notice format changes.
