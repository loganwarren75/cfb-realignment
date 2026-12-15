# CFB Realign

An editable college football conference board for the 2026 FBS field. The default Power 8 preset follows the conference names, membership and order of the original proposal. The other 58 programs start in the team pool.

## Run or publish

Open `index.html` in a browser for the board, schedule, map and impact views. The repository root is ready for GitHub Pages. Once the repository is on GitHub, use Settings → Pages → Deploy from a branch and select `main` and `/ (root)`. Keep `index.html`, the scripts, stylesheet, SVGs, fonts and logos together. All paths are relative, including when hosted at a repository subpath. The site uses no backend, remote scripts or live API calls.

A hosted copy supports share links and PNG downloads. To get a portable offline copy with PNG support, run `node standalone.cjs` from a directory where you want to create `CFB-Realign.html`. That command writes the file in the working directory. JSON export and import work in either version.

## Edit an alignment

- Choose the title to open Power 8, 2026 FBS, an empty two-conference board or a saved alignment.
- Drag teams between cards or back to the pool. On touch screens, drag by the logo. Click, tap or focus a team and press Enter for a destination list. Selecting Independents includes a school in the field without a conference.
- Use a conference’s three-dot menu to rename, recolor or remove it, or to add a program from the full roster. Removing a conference sends its members to the pool. At least two conferences must remain. A conference's size follows its membership.
- Search the pool by name, school, city, abbreviation or mascot. The filter uses 2026 affiliation. Matching teams already assigned are listed separately when searching.
- Use Undo and Redo for up to 100 changes. Reset restores Power 8. Save keeps named snapshots in this browser. Unstored edits are lost on reload. Export JSON for a backup or to move a scenario between devices. Share links encode the alignment in the URL fragment. Anyone with a copy can open their own editable version.
- Shared and imported data stores team IDs. The application checks every roster against its fixed FBS list, rejects duplicate placements, and loads university identities from the built-in data.

## Schedule

**Regular season** uses a shared twelve-week calendar. The default Power 8 has nine distinct conference opponents, one crossover per team and two additional opponents from the FBS pool. Alabama plays Auburn and Florida plays Florida State in Week 12. Florida hosts North Texas and Wyoming and plays Georgia at a neutral site.

- League rounds rotate through opponents. The calendar reserves rivalry games first and assigns other crossovers and FBS games to open dates. The conference game target can vary with conference size, parity and available opponents in custom boards.
- A site change updates both schools. Moving a game swaps the connected matchups in both weeks so the other schools remain available. Opponent lists only include compatible trades and moves. These manual changes can move a rivalry away from Week 12.
- New calendar rebuilds the whole season. Restore calendar brings back the original draw for this alignment. Changing membership, board order or the target also rebuilds the schedule. Older saves with independent team examples receive a new shared calendar.

**Playoffs** opens with 24 teams on the Power 8 board. Follow the two sides of the bracket toward the title game in the center. Scroll sideways on smaller screens. The Settings button jumps to the controls below the bracket.

- A fresh visit draws an example ranking. Each active program receives a random score from zero to one. Teams in the proposal's first 24-team example receive a 0.27 bonus. These weights are illustrative. Randomize teams draws a new ranking, resets champion overrides and clears results. Saved and shared scenarios preserve their rankings.
- Auto limits each conference to the average field share rounded up plus one, increasing the limit if needed to fill the field. The default Power 8 limit is four for 24 spots. Automatic bids take priority. Independents qualify separately. Open Rankings & champions to edit rankings or override a champion.

- Choose 2 through 32 teams. Set automatic bids for all champions, the highest-ranked champions, two or three per conference, or none. An optional rank rule can protect one school, with an independent-only restriction. A team that qualifies twice uses just one spot. The remaining spots go to the highest-ranked teams available.
- Seeding follows the rankings or puts selected champions first. Standard byes bring the bracket to a power of two. Custom opening byes can require extra byes in the next round. The highest seeds receive byes.
- Choose campus or neutral games by round. A random championship site stays fixed until you redraw it. The default is the Rose Bowl.
- Select winners or advance the higher seeds in all undecided contests. Reseeding pairs the highest remaining seed with the lowest after the specified round finishes. Changing an earlier pick removes results for matchups that change.
- Save, JSON export and hosted share links preserve schedule edits, rules, rankings, site draws and picks. For large scenarios prefer JSON to a long link.

## Reading the results

**Map** shows active programs, grouped by conference. Choose a conference to show its logos. Nearby markers may move slightly to avoid overlap. Hawaiʻi appears in an inset.

**Impact** compares the board with Power 8, 2026 FBS or a browser save. Each scenario uses its own field of schools. Adding or removing teams changes which pairs enter the calculation.

- Distance is the great-circle distance between main campus locations using the haversine formula and an Earth radius of 3,958.76 miles. Each possible pair of conference opponents counts once. The overall average weights every pair equally. It does not forecast road routes, flights, costs or scheduled travel.
- A league with n teams has n × (n − 1) / 2 possible pairings. A full round robin takes n − 1 games per team. The report checks whether those games fit within the chosen allowance. It does not generate a schedule or guarantee that every extra slot can be filled. Empty and one-team leagues cannot play a round robin.
- Choose a school to compare its possible conference opponents. Membership changes can add or remove a matchup even when two conferences have the same name.
- Rivalries use a selected list in `model.js`. Both teams must be in the field to count as an active matchup. A rivalry counts as together only if both schools belong to the same conference. Independents have no conference opponents.

## Data and credits

- [ESPN 2026 FBS standings feed](https://site.api.espn.com/apis/v2/sports/football/college-football/standings?season=2026&group=80) supplies the 138 program IDs, athletic names, mascots, affiliations and primary logo URLs. Each default ESPN mark was trimmed of transparent padding and converted to WebP with a 144-pixel maximum dimension. Logo filenames use ESPN team IDs. Team marks belong to their respective owners. This is an independent project.
- [NCES IPEDS 2024 Directory Information](https://nces.ed.gov/ipeds/datacenter/data/HD2024.zip) supplies campus names, cities, states and coordinates. Athletic labels are shortened on the board. The university and location appear in the team dialog.
- State outlines are derived from [US Atlas](https://github.com/topojson/us-atlas) 10m Census data with a custom Albers projection. The coordinates in `data.js` and outlines in `states.svg` use the same projection.
- Inter and Barlow Condensed are bundled with the SIL Open Font License texts under `fonts/`.

## Verification

Run `node test.cjs` with Node 22 or later to check the team list, WebP assets, presets, import rules, share encoding, opponent changes, shared calendars, reciprocal edits, conference caps, qualification rules, bracket formats and reseeding. Node is only needed for these checks and the optional standalone build.
