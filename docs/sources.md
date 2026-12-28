# Design and data notes

Home links to the roster, event calendar, exploration tracker battle records and guides. Builds shows the tracked characters with the highest levels.

The player controls all personal data. The calendar does not claim a live schedule. Demo dates, levels, builds, area names and scores are illustrative. Genshin-specific activities and rewards were left out.

- [NTE Meta character list](https://ntemeta.com/characters/) provided the reference for the 27 names, types and ranks. The local snapshot is editable in model.js and will not auto-update.
- [Official NTE site](https://nte.perfectworld.com/en/) provides public character and news links. The [Global character page](https://nte.perfectworld.com/en/main.html?nav=2&role=21) supplies the original Blackbird poster and 22 portrait sprites referenced in artwork.js. The sprite crop uses the publisher’s color frame. No character images are bundled or generated. The other five entries use original type symbols. Profile lets players turn off external artwork. The app uses the same symbols and city backdrop if an image cannot load.
- Nightplume uses original SVG navigation and stylized attribute symbols. The city backdrop is an existing AI-generated landscape with no character depiction. The bird meter adapts the user-supplied battle reference. Verify permission for distribution before publication.
- See THIRD_PARTY.txt for the bundled fonts and interface icons. See package-lock.json for software dependencies.
