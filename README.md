# CM Database Tool 7.8

A tool for the Championship Manager 01/02 database (Windows, Electron + TypeScript).

- **Home**: "What Do You Want To Do?", a card for each job. Every page has a line about what it is for and numbered steps; the guide (F1) opens at the page you are on.
- **Edit**: players, staff (with career history), clubs, nations, competitions, stadiums, cities, awards, officials, colours, loans and future transfers (player_setup.cfg).
- **Delete** clubs, stadiums and cities: you first see what uses the record and what changes with it, and every link of the database follows.
- **Excel**: export and import (XLSX / CSV) of players, staff, clubs, nations, competitions, referees, cities, stadiums and histories (competitions, awards, careers), with preview, automatic repairs and templates. Export also reads the databases of CM3 98/99, CM 99/00 and CM 00/01.
- **Maintenance**: check database (with a "ready to play" verdict from the game's own rules, a check of every link between the files, and a report as XLSX / CSV), **ways out for every problem with one marked Recommended, one button for all of them and one Undo**, duplicates and similar names, compare two databases, repair, index check, quality report, backups and change log, blank database.
- **A whole older game**: the original database of CM3 98/99, CM 99/00 or CM 00/01 becomes a full Data folder for CM 01/02 in one go (Maintenance > Adapt To CM0102).
- **Adapt To CM0102**: a database that was made for another exe (Saturn, the retro patches) or an older game gets the names that cm0102.exe looks for, and every problem that stops the game is repaired. For an update of a later season the page names the start year that fits it. Your database is not changed.
- **Winners up to 2001**: hundreds of winners and top scorers that the original database lacks come with the program (Import History).
- Every write: checks first, a backup of the files it changes, atomic replace, verification from disk, and an entry in the change log; "Undo last change" goes back step by step.

Licence: our code is MIT (LICENSE). Parts of others keep their own licence: see NOTICE.md.

Build: `npm ci`, `npm test`, `npm start`. Windows portable exe (one file, no install): `npm run dist` -> `release/CM Database Tool <version> x64.exe`, `npm run dist32` -> `... ia32.exe` (electron-builder; builds on Linux too; scripts/afterPack.js puts the icon and version into the exe with resedit).

## 3.0.20
- **Check: euro.cfg.** A warning when the database folder has no `euro.cfg` (the set-up of the European competitions; every database ships its own, and a missing or wrong one can stop a new game at "Initialising game data", seen on the 1984/85 database). Not shown for Bosman Edition games. 118 tests.

## 3.0.19
- **Fixers** in "Check database" (each is a ticked repair, one backup for all). They cover the problems that stop a game with "match_eng..cpp 612 / 652" (a side with fewer than 11 who can play), "virtual_staff..cpp 195" and "match_man..cpp 1225". The rules come from the CM0102-Rust rewrite of cm0102.exe (docs DEFEITOS_DO_ORIGINAL, CAMPOS, CORRECOES_NICKPATCHER) and the fault register of Bosman Edition (F005, F009, F010, F016, F084, F085):
  - *Nations whose under-21 side lacks players*: the game tops a side up with made-up players to 15, but not the under-21 side of a nation with more than 500 people (0x90dd5d). The side picks players born 21 years before the game year (1980) or later. The check lists such nations with their count (the SI database has 13; a start year moved without moving the dates makes it every big nation). The fix adds young players (born 1981-1985, ability 40-60, names of the nation, a contract to 2004) to clubs of the nation with room, up to 15.
  - *Clubs with a reserve side and fewer than 11 players*: lists of 1 to 10 players (112 in the SI database); the fix fills them to 15 with young players of the club's nation. Empty lists are left alone (the game makes up all their players).
  - *Clubs in a division that have no nation*: the game empties them at the load and cannot top them up; the fix gives the club the nation of its division.
  - *Players twice in one club's squad* now has a real repair: the first place of each player stays and the list is closed up (before, "Recount" did not remove the second copy). National teams are looked at too.
- **Check: "Game" choice** (Automatic / Original / Bosman Edition). Inside a CM 01/02 Bosman Edition game folder (a schema.json above the database) the loan lines of player_setup.cfg that stop the original game are shown as information, because Bosman Edition skips them itself.
- **Check: 17 "code" names** of Bosman Edition (needed_names "code": Godoy Cruz, Elgin City, Peterhead, C.P. Mérida, the Northern Irish Groups A-D, the Turkish writers' cup, two Belgian awards, five colours): listed as information when missing; renaming or taking over such a record is refused like the 1,263 load names.
- **Officials**: bytes 38, 39 and 42 are now Important matches, Pressure and Time keeping (the TOfficials record of the Rust rewrite: +0x24..+0x2a = allowing flow, discipline, important matches, pressure, refereeing, running the line, time keeping; no code of the game reads 38, 39 or 42, so they only show on the editor's screen). Old field names (unknown_38...) still work in scripts.
- **Compare and merge tables** (Compare databases, second card): clubs, nations, club and national competitions, stadiums, cities, officials and colours of another database against the current one, row by row by name, links shown by the name they point to. Merge brings the values of the rows you tick (or all changed) into the current database with one backup. A club whose new division would leave the old one below the game's fixed club count keeps its division and is listed. Rows that exist only in the other database are listed but not added.
- 117 tests.

## 3.0.18
- Databases whose preferences table (in staff.dat) has more or fewer rows than there are people now open. "CM 70-71 v3" (10,653 preference rows for 10,555 people) was refused as damaged; every person links to his own row, so the count does not have to match.
- Check reads the game exe that comes with a database (a game exe in the database folder or the folder above it, such as cm77.exe of CM 77-78 or the cm0102.exe of a Saturn patch). At each place where the original cm0102.exe 3.9.68 points at a name it looks for at its start, the tool reads the name that this exe points at now. A name the exe no longer looks for, or a name it looks for under another name that the database has, is no longer a "stop". The retro databases CM 65-66, 70-71, 77-78 and 84-85 went from 400-460 such stops to none. Such names show as info ("Names of the original cm0102.exe that this database's own exe does not look for"). Divisions below the original's fixed club counts are only a warning with such an exe, as it can have other league sizes. A missing name that the original exe also looks for stays a stop. With the original exe or Bosman Edition (whose game folder holds the original exe) nothing changes.
- The 1,263 names that Check looks for are the same as the "load" names of CM 01/02 Bosman Edition 0.8.10 (schema.json needed_names): checked one by one.
- Tested on 70 databases (SI 3.9.60-3.9.68, Bosman season databases 2002-2026, Data Updates 2004-2026, Saturn patches v1-v9, retro databases 1965-2001): all open.

## 3.0.17
- Officials: the attribute bytes now carry the names the game's code gives them (CM 01/02 Bosman Edition 0.8.9, schema.json official_names_1). Byte 40 is Refereeing (how rarely he misses a foul) and byte 41 Running line (how rarely he misses an offside); up to 3.0.16 the tool called them "Important matches" and "Pressure", and called byte 42 "Refereeing", so a change to Refereeing did not reach the value the game uses. Bytes 38, 39 and 42 hold 0-20 values too but no known code gives them a meaning: they show as "Unknown (byte 38/39/42)". Discipline is shown as "Discipline (Harshness)", as on the Official Stats screen.
- Nations: new fields from the same schema: EU / EEA member (non-EU rules and work permits), state of development (player values, wages), game importance (tours), region and sub-region, FIFA ranking points, the six UEFA coefficients (the ranking counts the first five), capital city, national stadium and three rival nations. "None" keeps the database's own value (-2).
- Stadiums: nearby stadium (two clubs whose stadiums point at each other do not play at home on the same day), retractable roof and under-soil heating.
- Cities: new tab next to Stadiums: name, nation, latitude, longitude, attraction (how much staff want a job there, 0-20) and weather region (a row of Data/weather.cfg, listed by name).
- Menu bar (File, Edit, Excel, Maintenance, View, Help) like CM Scout, CM Tactic Ranks and CM Start Year: Ctrl+O open database, F5 reload, Ctrl+S save changes, Ctrl+1..6 the edit screens, F1 guide; theme and language in View. The menu follows the chosen language.
- The questions on closing ("Files are being written…", "There are unsaved changes") are now the app's own boxes instead of Windows message boxes.
- New icon.

## 3.0.16
- Check database, "Dates of birth the game will change": now the game's own rule, by age on the first day of the game (cm0102.exe 0x535a80): a player younger than 14 or older than 50, other staff younger than 29 or older than 75, get a new random date of birth. Before, the tool used fixed dates (1950-1987, 1925-1972), which missed or added people near the edges. Each line shows the age. The same holds for the later seasons of CM 01/02 Bosman Edition, which moves the whole database and keeps every age; its rule option players_of_any_age widens the ages to 10-60 and 16-90. October 2026: 1,125 people (mostly staff under 29 or over 75).

## 3.0.15
- Loans & transfers: when the chosen player has the same names as someone earlier at his club (Armando Cistaro, coach and player of Crotone in October 2017), the form now offers "Give him a common name and save". The player gets his full name as Common name, so the game shows him exactly as before, and the line then finds only him: nobody else at the club has that common name (people without one have the empty common name, which the game compares too).

## 3.0.14
- Loans & transfers: changing the player of a line could say "Saved" while the line still found the old person. The game takes the FIRST person of the club whose names fit the line, so when someone earlier in the table has the same names at the same club (e.g. Armando Cistaro, a coach of Crotone, and Armando Cistaro, a player of Crotone, in October 2017), the line went to him again. The tool now fills a name that only the chosen player fits, when there is one, and otherwise refuses with "the game would take ... instead" and writes nothing. In that case change a name of one of them, or delete the line.
- Loans & transfers: new filter "only those that stop the game", next to "only with a problem".
- Text is read and written as Windows-1252, the encoding of the game's files. Up to 3.0.13 the tool read 17 bytes as Czech letters, which no database uses: Šuput showed as "ʥuput", Paweł (written Pawe³ in the data) as "PaweŘ", a no-break space as "č". Checked on all 53 test databases: 13 million texts read and write back byte for byte. Letters the game cannot show (Č, Ł, ć...) are refused when you type them.
- Check database: new warning "Names saved as UTF-8" with a repair. Some databases hold names that another program saved as UTF-8, which the game shows as "JoÃ£o", "GonÃ§alo" (October 2017: 38 names; April 2024 and October 2024 a few). The repair writes them as the game reads them (João), in player_setup.cfg too.

## 3.0.13
- The settings and the log file ("CM Database Tool.log") are kept in %APPDATA%\CM Database Tool (Roaming) again, also by the portable exe, instead of a "CM Database Tool Data" folder next to it. The first start copies the settings and the log from that folder (3.0.6 to 3.0.12) or from %APPDATA%\cm-database-tool (3.0.5 and before); the old folder can then be deleted.

## 3.0.12
- Check database, "Loans that stop the game": only LOAN lines that the game signs at the start of a new game. What stops the game is known from the CM 01/02 Bosman Edition fault register (F117, F118): a loan to the player's own club (he sits twice in its squad, match_man.cpp 1225), a loan of someone who is not a player, or a loan to a club with no nation (a contract with no club, Database.cpp 17353 later). Lines the game skips anyway (dates, years, nobody found) and FUTURE_TRANSFER lines (no stop known, except an unknown club) are now warnings. In the 25 databases tested: 196 such loan lines (75 to a club with no nation, 83 of a non-player, 38 to the own club); 3 skipped loans and 8 future transfers moved to warnings.
- The explanation says that Bosman Edition 0.8.x skips these lines itself, while the original cm0102.exe and its patched versions do not.

## 3.0.11
Checked on 25 databases (2004 to 2026 updates).
- "Some names are not seen by the game" no longer shows when the rows past the index.dat count are used by nobody. April 2024 (common names) and March 2018 (first names) end their name file with one such row; the game simply never reads it. The warning (and Check database) now appears only when people use those names, and says how many.
- Import of players: a row with a staff job (e.g. a Coach who also has player data, as in the SI databases: 2 to 10 per database) stopped the import with "a player needs a player job (11..15)" when it created the person. It now creates him with player data and staff data and keeps his job. Changing an existing player to a staff job in a players file is allowed when he already has staff data; otherwise the message points to "Change role".
- Database screen: starts with no database. The last folder is no longer opened at start; the folder dialog still starts there.
- Database screen: the note about player / staff records that belong to nobody is gone (nearly every community database has 9-18 of them, and they do no harm). Check database still lists them as information.

## 3.0.10
- Fix: a write that changed player_setup.cfg (Check database "Remove those lines", Loans & transfers) could leave the program at "Fixing and checking again… Saving database files: 100%" for many minutes on Windows. It built the file from one small buffer per character (900,000 for the March 2018 database), and the next large read (staff.dat) waited until Windows had taken back the memory of all of them. The file is now built in one piece: the same bytes, 10 times faster.

## 3.0.9
- Log file: the background part writes its lines to the file itself, with the time of reading each database file, and the window part adds a "still running" line every 15 seconds while an action runs. So the log shows whether an action that seems stuck is waiting on a file or is still working.

## 3.0.8
- Log file "CM Database Tool.log" in the settings folder ("CM Database Tool Data" next to the portable exe): every action with its time, and for each write the time of the backup, of writing, flushing and replacing each file, and of each step of the check that follows. For finding where a write is slow on a PC.
- Check database (and "Fixing and checking again") shows its steps instead of staying at "Saving database files: 100%" while it checks again after the fixes.

## 3.0.7
- Check database: a database with the new names of CM0102Patcher "Update names" (Netherlands instead of Holland, German Bundesliga instead of German First Division...; e.g. the March 2018 update) was "Not ready" with hundreds of "Names the game looks for but cannot find". Those are the names of the original cm0102.exe 3.9.68, and such a database is made for a cm0102.exe patched with "Update names", which looks for the new ones. It is now one warning, "Names of the original cm0102.exe that this database renamed", which says which exe it needs. The sign is the nation: Netherlands and no Holland (the patcher always renames it). Databases with the old names are checked as before.
- Faster: Check database, its fixes and the Loans & transfers screen looked up every person for each line of player_setup.cfg. On a database with 10,000 lines (March 2018) the check takes 1.3 s instead of 4.8 s, and all fixes together 3 s instead of 10 s (measured on Linux). Same results, checked line by line on five databases.

## 3.0.6
- Portable: the tool now comes as one .exe that needs no install and no unzipping (electron-builder portable). Put it in any folder you can write to (e.g. next to the game, or on a USB stick) and run it.
- The settings (language, theme, last database folder, options) are kept in the folder "CM Database Tool Data" next to the .exe instead of %APPDATA%. The first time it copies over the settings of an earlier version. If the folder of the .exe cannot be written (e.g. Program Files), it falls back to %APPDATA% as before.
- Backups and the change log are unchanged: they live with the database (cm0102db_backup in the Data folder), so they travel with the database, not with the tool.
- The package no longer carries the build tools' node_modules (the app code is already bundled): smaller and faster to start.

## 3.0.5
- Fix: the last byte of a first / second / common name row is not a count of the people who use the name. It is the weight the game uses when it makes up the name of a new (regen) player: cm0102.exe (0x539b90, 0x539c60) draws 3 or 20 names of the nation and keeps the one with the highest weight. The SI databases hold weights ("Adrian" has 1 although more than 127 people use it), so Check database showed tens of thousands of "name usage counters" in an untouched database, and Recount overwrote them. The tool no longer counts, checks or changes these weights; a new name row gets weight 1. A blank database keeps the weights.
- Fix: a reserve team manager (job 7) now takes the assistant manager place when it is free, as in the SI databases (3.9.60: 211 of 212 reserve managers). Before, the tool gave him the manager place or none, so Check database showed some 200 clubs of an untouched database as different and Recount took the reserve manager out of the club's list. With an assistant (job 6 or 13) at the club he still has no place of his own.

## 3.0.4
- Players / Staff: next to the nation filter you choose whether it looks at the 1st or 2nd nationality (as before), only the 1st, or only the 2nd. Greece in the SI database: 2,052 players with either, 1,624 with Greece as 1st, 428 as 2nd.

## 3.0.3
- Fix: the Clubs screen kept showing what it had read before a change made elsewhere (a role change, a save, an import, an undo...), so a person whose role changed still appeared in his old place until the club was opened again. Every write now makes the Clubs screen re-read the club list and the open club.

## 3.0.2
- Fix: changing a person's job at the same club (player to coach, to player/coach...) left him in the places of his old job in the club's list (e.g. still in the squad, not among the coaches). He now moves to the places of the new job; the free-place check of "Change role" also uses the new job. Databases saved with the old version are put right by Check database -> "Recount" (clubs whose list of people differs), which now also sees people in the places of another job.
- Duplicates & similar: the columns line up in every group; first, second and common name are shown; similar names have the same "Keep this one" per person and the same bulk selection with "Keep the 1st / 2nd" (career history can move to the one kept). Groups of many people scroll sideways.

## 3.0.1
- Fix: scrolling the side menu to the bottom (on a small window or screen) cut off its colours and text, and pushed the page with it. The menu and the page now scroll each on their own, at any window size, in both themes.

## 3.0.0
- CM Database Tool and CM Database Editor are one program. One menu in four groups (Edit, Excel, Maintenance, plus Database / Guide / About); every screen exists once.
- Check database has tabs for the checks of both programs: check and fixes, indexes, quality report, repair.
- "Duplicates & similar": same name and birth (bulk keep the 1st / 2nd, with history moved) and similar names.
- Backups & log: the restore list and the change log, plus deleting older backups.
- The Search screen is gone: the Players and Staff lists search as you type, with advanced conditions.
- Imports from Excel, bringing changes from another database, repairs and deletions are written to the change log, so "Undo last change" covers them too.
- About no longer names other programs.

## Earlier (CM Database Editor 1.x)
### 1.0.1
- Fix: a new first/second/common name was not counted in index.dat, so the game did not show that player. Every save now writes the right name counts; the Database screen offers to repair databases saved with 1.0.0.
- More compact layout.

### 1.0.2
- Bulk selection: select the whole page (header box), every result of a search ("all results"), or a range with Shift+click.
- The selection / delete bar sits above the list in one line, so it is never cut off.

### 1.0.3
- New "Change role": turns staff into a player and back (also Player/Coach etc.). It adds the player or staff data the new job needs and removes what is no longer needed; CA, PA and reputations are carried over. Backup and verification as always.
- A job change that needs other data is no longer possible through the normal Job field (1.0.2 allowed "Player" for staff without player data; the game then makes up player data, e.g. a random date of birth). Such people show a warning with the fix.

### 1.0.4
- Warning on players born before 02/01/1950: the game changes their date of birth on its own (found by testing in the game). Shown on the date of birth field, in the new player form and before turning someone into a player.

### 1.0.5
- The date of birth warning covers the whole range the game keeps for players: 02/01/1950 to 01/01/1987 (tested in the game).

### 1.1.0
- Search as you type (no Search button); clear buttons (✕) on the search box, nation and club.
- Position profiles (GK, SW, DL, DC, DR, WBL, WBR, DML, DMC, DMR, ML, MC, MR, AML, AMC, AMR, ST): pick one or more and positions and sides are filled in.
- Min / 10 / Max buttons for all attributes and all hidden attributes.
- New players and staff start with every attribute and hidden attribute at 10; the new-person form has Abilities and Hidden tabs.
- "New with same abilities": a new person with the same positions, attributes, hidden attributes, CA and PA.
- Names for the job codes the SI database uses but the tools did not name: 0 No job, 2 Director, 3 Managing Director, 4 Director of Football, 7 Reserve Manager, 17 Journalist / media (worked out from who holds them).

### 1.1.1
- Date of birth warning for staff too: the game keeps 02/01/1925 to 01/01/1972 (players: 02/01/1950 to 01/01/1987). A player/coach is checked against both.

### 1.1.2
- Position profiles: a click chooses or un-chooses (also the last one), with a None button. Positions that only follow from the combination (DC + AML also gives DL and AMC) are shown dashed instead of chosen.

### 1.1.3
- Fix: "Change role" failed its check ("a player or non-player record has no owner") on databases that already contain player/staff records nobody points at. The check now only makes sure the change does not add any; such records are shown as information on the Database screen.
- "Change role" with nothing to change no longer writes anything.

### 1.1.4
- Fix: emptying the Club (free agent) or the 2nd nationality was ignored on save (the import reads an empty value as "no change"); it is now sent as "none".
- Fix: text boxes could stop taking clicks on Windows after a yes/no question or a folder dialog until the window was minimised and restored. Questions are now shown inside the page, and the focus is given back after native dialogs.

### 1.1.5
- Club places: a club has a fixed number of places per job (5 coaches, 7 scouts, 3 physios, 3 directors, 1 manager, 1 assistant, 50 players). "Change role" and every save now refuse a change that would leave someone without a place (the game stops with an error at start), and say who holds the places. Nothing is written in that case.
- "Change role" with the same role puts a person back into the club list if they were left out (e.g. after freeing a place).

### 1.1.6
- The "no free place" box (who holds the places) now also comes up on Save and when creating someone, e.g. a free agent coach into a club whose 5 coach places are taken, instead of a short message in the corner.

### 1.2.0
- Bulk change: for everybody selected, set one field (club, nationality, contract dates, value, wage, caps, goals, CA, PA, reputations, positions, attributes, hidden attributes) or raise / lower a number. Values stay inside their range; every check (club places...) applies; one backup for the whole change.

### 1.3.0
- Clubs: list with live search and nation / division filters; edit name, short name, nation, divisions, reputation, cash, training, status, attendances; see who has which place (chairman, directors, manager, assistant, 5 coaches, 7 scouts, 3 physios, 50 players) and open them with a click; titles from the history.
- Nations & Competitions: nations (name, short name, code, nationality, reputation, league standard); club and international competitions (name, short name, code, reputation) with their history of winners, runners-up and thirds, which can be changed, added and removed.
- Check database: like the official editor's Validate, grouped with examples; choose what to fix (career history lines of nobody, with bad years or without a club; missing player / staff data; name counts; club lists and counters). One backup, then everything is checked again.

### 1.4.0
- Backups & change log: every backup with what changed, restore with one click (a copy of the current files is kept first); a log of every change made with the editor.
- Advanced search: any number of conditions on attributes, hidden attributes, positions, CA/PA, reputations, value, wage (e.g. Finishing >= 15 and Pace >= 14).
- Stadiums (name, city, capacity, seating, expansion) and the stadium of each club.
- Award history (Ballon d'Or, player of the year, top scorers...): name and winners per year with votes / goals; titles show on the person.
- Clubs: kit colours with preview, favourite / disliked people, rivals.
- Officials: name, date of birth, nation, city, CA, PA, reputation and the 7 refereeing attributes.
- Colours: name and RGB.
- Duplicate people: side by side, differences highlighted; keep one, delete the others, optionally moving their career history.
- Fix: inline styles were blocked by the page security policy (some heights / colours had no effect).

### 1.4.1
- Competition names (name, short name, code) are locked: renaming a competition makes the game stop with an error. Reputation and history can still be changed.

### 1.5.0
- Game rules read from cm0102.exe 3.9.68 (with the CM 01/02 Bosman Edition source): at every start the game looks up some nations, competitions, clubs, awards and colours by their long name, and stops with "Unable to find the ... index" when one is missing. Only those names are now locked (🔒); other competitions can be renamed again, and the short name and three-letter code of every competition can be changed.
- A name the game uses for one of its own records cannot be given to another record.
- Leagues with a fixed number of clubs (Premier 20, Greek A 14, ...): a club cannot leave one that would then be short. New "Swap division" on the club screen exchanges the divisions of two clubs.
- Clubs cannot be put in the American Major League (the game knows only its own 12 clubs there).
- Database check: two new checks, "Names the game looks for but cannot find" and "Divisions with fewer clubs than the game needs".

### 1.6.0
- Duplicate people: tick groups (Shift+click for a range, or "all") and press "Keep the 1st" or "Keep the 2nd" (by staff_id, as the columns show): all selected groups are merged in one go, with one backup, moving the career history if that box is ticked.
- Career history: tick lines (Shift+click for a range, "all", or "with ⚠") and delete them together; written with "Save" as before.
- Players / Staff lists: "Delete history" for everybody selected, either all their lines or only the lines with a year before 1950 or from 2002.

### 1.7.0
- Check database: every check has a level (⛔ stops the game / ⚠ attention / ℹ tidy-up), the ones that matter come first, and a verdict says whether a new game can start. New checks from the game's code (CM 01/02 Bosman Edition fault register): players twice in one squad (match_man.cpp 1225, fix: recount), people at clubs without a nation, clubs with the same name, and the loans / future transfers of player_setup.cfg. National teams with more staff than places are now a separate tidy-up check (the SI database has 40).
- Database screen: "Check before playing" runs everything and shows the verdict.
- New screen "Loans & transfers": the LOAN and FUTURE_TRANSFER lines of player_setup.cfg, each checked the way the game reads it (whom the game finds, lines it skips, a loan to the player's own club or to a club without a nation). Add, edit, delete (one or many). Lines written by the editor always carry the player's club, so the game finds the right person. Also "Transfer now": a new club and contract in the database, with the free-place check.
- Undo last change: restores the backups of the newest change (step by step, back through the change log). The state before the undo is kept in a backup too. Merges now make a single backup.


## Adapt To CM0102 (3.2)
Maintenance > Adapt To CM0102 finds the names the CM0102 exe looks for that an older database (CM 98/99, 99/00, 00/01) does not have, and writes ready replacement files for the Data folder into a new folder (changed files only, or the whole Data folder). Your database is not changed. Choose the Data folder of CM0102 to also copy the text files the exe needs and to place missing clubs in the right nation. Missing nations are added (3.3) when the CM0102 Data folder is chosen.

Step 3 (3.4) switches off in a copy of the exe the leagues of nations that the database does not play. The switch addresses come from John Locke's Big On-Off Switch (JLCollection, GPL-3.0).
