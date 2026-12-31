# Changelog — CM Database Tool

Older versions are listed down to CM Database Editor 1.0.1.

## 7.8
- **Adapt To CM0102 says the real season of an update.** The updates of Nick, Saturn and Tapani hold the players of 2008 to 2026 with births moved back to 2001. The page and the report name the start year that fits them, for example 2018 for Saturn v7. CM Start Year puts it into the exe.
- **Loans and future transfers after 2001 stay.** For a game that starts later than 2001, Check Database and the page Loans count from the start year of the game: its exe, CM Start Year or CM Database Builder say which one it is. Before, thousands of good lines of `player_setup.cfg` were shown as wrong, and the repair removed them.
- **Import History: Ready Winners Up To 2001.** One button brings hundreds of winners and top scorers that the original database lacks. No file is needed, you see the list first, and one Undo takes them back.
- **Check Database finds people that the game shows with a ? in their name** ("Davlakos, ?") and repairs them, so only the known name is shown. Start a new game after it: a saved game keeps its names.
- **October 2026 with France, started in 2026:** Adapt gives the French League Cup its clubs at every start year. The game stopped at `fra_lge_cup..cpp 73`.
- Built on cm0102-core 3.7.

## 7.7
- **Adapt To CM0102, Saturn v4 to v9:** the Confederations Cup is played by national teams again. The exe of these patches looks for "Northern Irish Group C" in its place, and Adapt gave the name to that club competition: the game stopped at `fifa_confed..cpp 881`, or Competitions, International showed the groups of a club league. **Databases made from Saturn v4 to v9 with 7.6 or before have to be adapted again.**
- **Adapt To CM0102 repairs what stops the game,** in the recommended way: headers of euro.cfg, the MLS clubs, the size of the Conference, loans and the rest that Check Database finds. Before, the files could hang the game at "Initialising Game Data". The page says what was repaired and what is left. Choose the Data folder of CM 01/02 in step 2: what is missing comes from there.
- **The whole Data folder** is written unless you choose otherwise. Put it in the place of the Data folder in a copy of the game. Do not mix the files of two databases.
- **Cancel** works in this too, and the result folder stays as it was.
- More databases adapt correctly:
  - Saturn v1 to v9: the Netherlands stay one nation, called Holland, with their clubs. The winners go to the dates of the people (2001), not to the real years. Saturn v5 to v9: the Asian Games have their own winners, not those of the CONCACAF Gold Cup.
  - Saturn v1: its NIFL Championship 1 is the First Division of Northern Ireland.
  - Saturn v3 and v4: the winners that Adapt adds were written one byte too late.
  - CM 77-78: the American league has more clubs than the game takes. The rest go to the American A-League.
  - CM 65-66, 70-71, 77-78 and 84-85: the Confederations Cup and the French League Cup have what the game needs.
  - CM 65-66, 70-71 and 94-95: the clubs of the American league get made-up players, because the game needs them for the All-Stars.
  - Older seasons: winners later than the season are taken out, and made-up young players are 16 to 20 years old in the season of the game. The page tells you when the exe needs another start year.
- **Excel:** nations, club competitions, international competitions, cities and stadiums go out with every field and come in again, as referees do. New cities and stadiums can be added.
- Built on cm0102-core 3.4.

## 7.6
- **Check Database shows the ways out of every problem, one of them marked Recommended.** Repair, Complete From CM 01/02, Small Change, Leave As It Is, or By Hand.
  - **Do All Recommended** does them in one go, checks again and also repairs what came up after the first round. **Do What Is Chosen** does your own choices.
  - All of it is **one step for Undo**. When something fails or you press Cancel, the database goes back to how it was.
  - **Complete From CM 01/02** brings what the game needs and the database lacks (competitions, states, names, clubs of a league) from the Data folder of CM 01/02 that you choose. It is not offered for databases that are played with an exe of their own, nor for Bosman Edition.
  - **Small Change** is new for five problems that had no repair: reputation of a nation that the game reads as 0, more than 60 nations in Europe, more than 22 clubs in the Conference, a national team without enough players, common names longer than the game shows.
- **The whole game of CM3 98/99, CM 99/00 or CM 00/01 for CM 01/02, in one go** (Maintenance > Adapt To CM0102). The leagues that the older game did not have are filled, all 27 nations play, and the recommended repairs are done. With an exe, a copy of it starts in the season of the database. The result goes to a new folder.
- **Cancel** in the check, the repairs and the whole game.
- Licences of the parts by others are in NOTICE.md. Our own code stays MIT.
- Built on cm0102-core 3.2.

## 7.5
- **Export and import of histories.** Competition History (winner, runner-up and third of every season, clubs and national teams), Award History and Career History (seasons, clubs, matches and goals of each person), in Excel or CSV.
  - **Add And Change** adds what is missing and changes what is different. An empty cell keeps what is there. **Replace** gives every competition, award or person in the file exactly the rows of the file. The others never change.
  - The preview shows each row before and after. Clubs and people of a file from another database are found by name, and those that are not here are listed.
  - A last winner without a nation is refused, because the game stops with such a club in its cups.
  - Import > Histories also takes a list of real winners (Competition, Season, 1st, 2nd, 3rd), as CM Database Builder does.
- **Export and import of referees,** with every field: nation, city, date of birth, ability, reputation and the seven attributes, Important Matches, Pressure and Timekeeping among them.
- **Export from another database** without opening it: "Another Database…" at the top of Export. Choose the folder of CM3 98/99, CM 99/00, CM 00/01 or any Data folder.
- **Import from an older game.** The players, staff and clubs that you exported from CM3 98/99, CM 99/00 or CM 00/01 go into a CM 01/02 database: Import > Players or Staff > **From An Older Game**.
  - **Only Those Who Are Missing** adds the people who are not in the database and changes nobody else. **Add And Update** also gives the people who are here the attributes, club and contract of the file.
  - A 0 in the file means "not known" in the game's databases, so it never replaces a value that you have.
  - People, clubs and nations are found by name, never by number. For a club with another name you choose the right one from the suggestions.
  - Somebody whose club is not here, or has no free place, comes without a club. People who are probably here already under another date of birth are left out and listed.
  - "Years Added To The Contracts" moves the contracts to the new season.
  - Import > Clubs has the same option under Advanced Options. The divisions do not change, because the leagues of the game have fixed sizes.
- **The original CM3 98/99 database opens** in the program. Before it was refused as damaged.
- **People with the job Player who have only a coach's data** (107 in the original database): Check Database finds them and corrects them. They become coaches; those younger than 29 get player data, because the game gives staff of that age a new date of birth. "Pure Staff Only" leaves them out of the export.
- **Every job has its name** in the export, the lists and the XLSX templates: 2 Managing Director, 3 General Manager, 4 Director of Football, 7 Reserve Team Manager and 17 Media Pundit were empty or had another name.
- You can choose the folder of a game when you open a database: the program finds its Data folder.
- Built on cm0102-core 3.1.

## 7.4
Merge of duplicates, Import and Compare were checked link by link on whole databases. These faults are corrected:
- **Import from another database:** the numbers in the file (club_id, nation1_id, staff_id) are those of the database it came from. People came into the wrong clubs. Now a number is used only when it fits the name beside it, else the name is used, and the preview says so. A club that is not in your database is listed as an error with suggestions.
- **Update Existing** with a file of another database would have turned people into somebody else. The program now stops and tells you to match by name and date of birth.
- **Compare And Merge:** new people get the right club. When the club is not in your database they come without a club, and this is listed. The preferred players of managers are translated too.
- **Merge of duplicates:** favourite and disliked people, preferred players of managers and awards now follow the person who stays, before they were lost. A loan and a transfer to the same club in one season both stay.
- **Merge Tables, clubs:** clubs that go up and down between two divisions change places together, and the English Conference does not grow above 22 clubs.
- **Import of clubs:** stops when a division would end with too few clubs for the game.
- New people no longer inherit old links that pointed past the last person (CM 70-71 has 450).
- Several clubs with the same name: the program asks for the club_id and does not take the first one.
- A job that needs player or staff data is refused when the person does not have it.
- Built on cm0102-core 3.0.

## 7.3
Check Database finds seven more things that can close the game. The causes were explained by the CM0102 Rust project (version 2.2).
- **English Conference with more than 22 clubs:** the FA Cup has 22 places for them, writes over other clubs and stops at a round.
- **Republic of Ireland:** the Leinster Senior Cup needs exactly 12 clubs of the first two divisions from Leinster. With 13 the game closes without a message when you choose Ireland. The October 2021 update has 13.
- **Nation reputation that is a multiple of 256,** such as 6400: the game closes without a message.
- **More than 60 nations in Europe:** the game has no room for them.
- **Senior national side with fewer than 15 players** in a nation with more than 500 people: the game makes up no players for it.
- **Common names of 32 letters or more:** "Edit Nickname" in the game damages the memory with them.
- **Names with [ or {:** a hint only, the original database has three.
- Each finding says what to change. Nothing is changed by itself.
- Built on cm0102-core 2.9.
- The source can be built again: the package.json of 7.2 had lost its scripts and build settings.

## 7.2
Easier to use. No function was removed.
- **Home.** The tool opens on "What Do You Want To Do?": one card for each job, such as "Change A Player", "Many Changes With Excel" or "Will The Game Start?", with a search box. A card opens the right page, also when no database is chosen yet.
- **Tips on every page.** One line says what the page is for, and three or four numbered steps say how to use it. "Hide Tips" puts them away and Help > "Show Tips On Every Page" brings them back.
- **Every field explains itself.** Point at a field of a player, staff member or club, and a line above the fields says what it does in the game and which values it takes.
- **Fewer things at once.** The side menu has the everyday pages first. Adapt To CM0102, Compare Databases, Blank Database and XLSX Templates are under "More Tools". Rare filters are under "More Filters", and long lists of options and explanations are folded.
- **Undo Last Change** is always in the side menu.
- **Check Database:** one large button, "Tick Those That Stop The Game", and Apply Fixes at the top of the result. Checks that found nothing are folded.
- **Guide (F1)** has a search box, opens at the page you are on and shows the steps first. Old texts in it were corrected.
- **Fixed:** clicking a page while the database was still opening could leave it blank with an error.
- **Fixed:** six findings of Check Database had no Greek text, and the note about dates of birth was out of date.

## 7.1
- **Delete clubs, stadiums and cities.** The "Delete…" button beside the name in Clubs, Stadiums and Cities. A box shows first what uses the record and what changes with it, and nothing is written until you press Delete.
  - Every link after the deleted row moves in all files: people, histories, careers, rivals, national teams, stadiums, officials. A test compares every link of the database before and after, on the original database, October 2026 and CM 70-71.
  - **A stadium or city in use** is not deleted by itself: choose the one that takes its place, and the clubs, nations and stadiums get that.
  - **A club with people** is not deleted by itself: give them another club, or tick "Keep Its People In The Database Without A Club".
  - **Refused, with the reason:** clubs that the game looks up by name, winners in the competition history, the last club of a nation in euro.cfg, and a club that would leave its division, or a league or cup such as MLS, the Brazilian states or the Emperor's Cup, with fewer clubs than the game needs.
  - Lines with the deleted club leave euro.cfg and player_setup.cfg (a transfer to a club that does not exist shows an error box in the game).
  - One backup for all of it, and "Undo Last Change" brings it back.
- **Brazilian Champions Cup.** With this cup switched off the game closes without a message when Brazil is chosen for a new game. Adapt To CM0102 now warns when Brazil is switched off but not hidden, and Check Database finds an exe beside the database that has this problem.
- Built on cm0102-core 2.7.

## 7.0
- **Check Database looks at every link.** Clubs, people, nations, stadiums, cities, competitions, awards and officials point to each other by number. The check now goes through all of these links in every file and lists the ones that are wrong, each with its record, its place in the file, the evidence and what the game does with it:
  - links past the end of a table, in three groups: the game follows them, ignores them (such as the 450 favourite and disliked staff of clubs in CM 70-71), or shows an error box,
  - award winners that do not exist, award lines whose third place was written over by the next line (community updates from April 2017 on), and awards whose name is not the name of the linked person,
  - a club where a national team belongs, or the other way round,
  - people in the list of a club that is not theirs.
- **Links that a deletion moved.** CM Database Builder up to 2.9 left three kinds of links behind when it deleted a city, stadium or club: the city of referees, the second stadium of clubs and the third place of club competitions. The check recognises this from all such links together. It cannot say which single link is wrong, and it does not see a deletion near the end of a table or in a database with few such links: go back to the backup from before the deletion, or compare with the original database.
- **Fix** for the groups that have a safe one, with its side effects written next to it. Nothing changes until you tick it, and a backup is made first. The others are for you to decide.
- **Every finding is shown,** not only the first examples, in a list with its own scroll bar.
- **Save Report** writes the whole result as XLSX or CSV: severity, finding, file, record, field, byte in the file, confidence, correction, side effects and explanation.
- **Adapt To CM0102:** the list of Czechoslovak clubs in euro.cfg stays with CM 70-71 (it was taken out by mistake, because "Czechoslovakia" ends in "slovakia").
- MIT licence file added. The tests of the database code are now only in the shared CM0102-Tools-Core.
- Built on cm0102-core 2.4.

## 6.9
- **Five more nations of the time, Adapt To CM0102:** on the clean exe you can now play with **Yugoslavia** (in the place of Croatia), **Czechoslovakia** (South Korea), **Hungary** (Japan), **East Germany** (Finland) and **Bulgaria** (Northern Ireland). Works with CM 70-71, 77-78 and 84-85, and with CM 65-66 for Yugoslavia and Czechoslovakia. Tick the ones you want in "Nations Of The Time" and choose the exe in step 3.
- Each nation plays with its own clubs, competitions, cup winners and awards, and its clubs enter the European cups. The number of clubs, the dates and the rules are those of the nation whose place it takes: Yugoslavia 16 clubs, Czechoslovakia 10, Hungary 16, East Germany 12, Bulgaria 10. The clubs that do not fit play in the lower divisions.
- A nation is ticked from the start when it has at least 10 clubs with players and the nation that loses its place has fewer than 10.
- Built on cm0102-core 1.9.

## 6.8
- **Fix, West Germany And Soviet Union, Adapt To CM0102:** both can be played on the clean exe with CM 65-66, 70-71, 77-78 and 84-85. Their leagues stopped with errors (ger_first..cpp 78, rus_prm..cpp 87), because the leagues of the exe were filled with the empty nations "Germany" and "Russia" of those databases. Now their own clubs and players are in the leagues and cups, and with an exe chosen the game shows them as West Germany and Soviet Union, with or without "Keep The Database's Names". Run Adapt To CM0102 again on the original old database to get it.
- **The box "Play With West Germany And Soviet Union" is there from the start**, right after Analyse, and it is on. It used to appear only after another box was ticked.
- **Fix, Adapt To CM0102:** the "Do" and "Switch Off" boxes of the lists stay inside their frame, in both languages and in a narrow window.
- Built on cm0102-core 1.8.

## 6.7
- **Fix, Names Of New Players In The Game:** a new name (new person, rename, import, official, loan) no longer takes the names of its nation away. The game keeps only the last group of names of each nation, so after one new Polish name the new Polish players got foreign names. The people of the database keep their names, as before. Fault found by [maxevans60, CM 01/02 Bosman Edition](https://github.com/maxevans60/cm0102-bosman-edition).
- **New Check, "Nations Whose New Players Would Get Foreign Names", With A Fix.** It brings the names back in a database that was changed with an earlier version, and in Summer 2004, Summer 2006 and CM 70-71 v3, which have the same fault. Run Check Database once on every database you edited with this tool. Games already started do not change.
- Built on cm0102-core 1.7.

## 6.6
- **Fix, Names In The Exe:** a new name for the award "French Second Division Team of the Week" also changed 4 bytes of the game's code (file address 0xc61dd, the seeding of the South American cups). That address and 15 others that only looked like a name are out of the list.
- **Lists open whole, with a scroll bar.** The boxes for nation, club, stadium, city, person and competition show every name, at the one chosen now (they stopped at 300 names and showed only what matched the text in the box). Typing makes the list shorter; the arrow keys, Page Up / Page Down and Enter work too.
- **No more pages or "Show More".** Players, staff, clubs, stadiums, cities, awards, officials, nations, competitions, duplicates and similar names, both comparisons, Adapt To CM0102 and the duplicate rows and errors of an import are one list each, also with 150,000 people. Shift+click selects a range anywhere in the list.
- A list stays where it was after you open a row, tick a box or save.
- Built on cm0102-core 1.6.

## 6.5
- **Fix: Republic Of Ireland Crash In Old Databases** (Leinster Senior Cup). Run Adapt To CM0102 again on the old database to get it.
- **Fix: Brazilian Cup Error 974 In 77-78.**
- **Fix, Adapt To CM0102:** the players and staff of the national teams, rivals and winners follow the national teams when clubs are added. Open As Database opens the folder that was written.
- **Fix, deleting or merging people:** the likes and dislikes of the others, and the preferred players of managers, still point to the right people.
- **Fix, bulk edit:** plus and minus leave the random potentials (-1, -2) and random attributes (0) alone.
- **Fix:** when another database is opened, or people are merged, deleted or restored, no list, selection or unsaved edit of the old one stays on a screen. Merges and deletes ask you to save your changes first.
- **Fix:** saving a club or competition no longer changes a rival or winner that has the same name as another team; impossible dates are refused; csv files with quoted texts are read correctly; an undo after saving a city works.
- **Fix, names in the exe:** a new name for the Belgian Third Division, the Swedish Second Division or the Portuguese Second Division B no longer renames another competition as well.
- Drop the Data folder (or its index.dat) on the window to open it. Drag and drop also works in the Windows 7 build.
- Built on cm0102-core 1.4.

## 6.4
- **cm0102-core 1.3** (shared library). Adapt To CM0102 and Re-slot count the clubs from index.dat (the 1-3 extra rows after the clubs of October 2003, October 2004 (2004T), Summer 2004 and September 2005 are not clubs: they are left out of the result and the report says so; the 67 other databases give the same result as before). The text (Windows-1252) and the dates of the database code now use the shared code of the library. Checked on the 71 databases: load, round trip, every export, Check, Fix and Adapt give the same results as 6.3.

## 6.3
- **cm0102-core 1.2** (shared library). Fix: the number of clubs is taken from index.dat, not from the length of club.dat. October 2003, October 2004 (2004T), Summer 2004 and September 2005 have 1-3 extra rows after the clubs, which moved the national teams of those four databases by 1-3 places; nothing changes for the other 66 databases (checked on all 70). Database fields have the names and signs of this tool in the library now (no change for you). All tests pass unchanged.

## 6.2
- **The database code is now the shared library cm0102-core 1.0** (`src/cm0102-core/db`, a copy made by the library's `scripts/vendor.mjs`; it is no longer edited here). Same code as 6.1: nothing in the screens or in the results changed (the same operations on 71 databases give the same bytes). The CM Database Builder, the Save Editor and the Scout will use the same code.
- The library has the Builder's additions as well (merge of people by name and date of birth, club filters by condition, continent of a nation); this app does not use them yet.

## 6.1
- **Load checks (new file `src/core/loadchecks.ts`, shared with the CM Database Builder).** Thirteen new entries in Check, made from the guide "What CM0102 Checks When It Loads A Database" (section 12). They work on ANY database (the reference lists are in `loaddata.ts`, made from the clean CM0102 database) and every check returns plain lines, so the Builder can run the same functions before it saves (`LOAD_CHECKS_BEFORE_SAVE`).
  - `hist_key` (stop, with Fix): European Champions Cup, Asian Cup Winners' Cup, Asian Club Championship, Copa Libertadores and CONCACAF Champions Cup need a last winner (a club with a nation) in the history (`world_club_cup..cpp 209`, `asia_super_cup..cpp 209`, `uefa_seeding..cpp 861`, `comp_stats..cpp 1664`). The Fix adds the row the same way Adapt's HISTORY step does. `hist_more` (info, with Fix): other competitions the clean database has a history for and this one has none.
  - `euro_cfg_clubs` (info): lines under a `*Nation` header that are no club of that nation. (`euro_cfg_names` already finds headers that match two nations or none.)
  - `nat_teams` (stop): nat_club.dat must hold 2 teams per nation (senior, then under-21) in the order of nation.dat.
  - `nation_no_clubs` (warn): a nation with a continent and competitions but no club (Croatia, Russia in the 70-71 database).
  - `coach_slots` (stop, Fix = recount club lists): a coach that is not in the club's 5 coach places (`Database.cpp 1583`).
  - `bra_states` (stop): Brazilian state leagues with fewer clubs (reserve division) than the clean database has. `mls_clubs` (stop): the twelve MLS clubs by name, in the American Major League, no other club in it. `japan_cup` (stop; the "no club outside the five leagues" line only warns): Administrative Division 47, University League 2, Football League 3.
  - `size_open` (info): Spanish Second Division B groups and the Norwegian First Division differ from the clean database (the code and the clean database disagree on their size). `eng_rep` (warn, with Fix = reputation 1000): English league clubs of reputation 500 or less (dropped in the small database). `neutral_ref` (info): a continent with fewer than three nations. `lang_names` (info): the database's own names work only with the game in English. `date_note` (info): `Date..cpp 114 / 121` has no known cause, shown when the database comes with its own exe.
  - With a database that comes with its own exe the checks that depend on the original exe are warnings, like `division_size_exe`.
  - Not built: the cup pools (needs one table per cup), the host-country table (it only holds nation keys, which `game_keys` checks), squads of 15 after the virtual top-up (`u21_short`, `reserve_short`, `club_no_nation`, `div_no_nation` already hold it).
  - Tried on the clean database (nothing found except 5 euro.cfg lines that the clean database itself has) and on 42 databases. Read from the Rust port, not tried in the game by us. Adapt is unchanged (same output as 6.0).
- Known, not looked into: the Republic of Ireland on the 70-71 database still ends in a silent crash with 6.0.

## 6.0
- **Republic of Ireland: the Leinster Senior Cup (`ire_leinster_cup..cpp 157`).** The cup takes 4 clubs of the Leinster Senior League and EXACTLY the Premier and First Division clubs that play in Leinster (the stadium's city: Dublin, Bray, Longford, Dundalk, Drogheda, Athlone, Kilkenny); the clean database has 12 for the 16 places. The 70-71 clubs gave 13 (the 13th is written past the table of the game), so the clubs now change place with clubs of the Leinster Senior League until there are exactly 12 (report line `RESLOT Republic of Ireland: ...`).

## 5.9
- **Old databases: the cups of a played nation get their nation and their history back.** The maker's places of the Irish Cup (Swiss Cup), the Irish Senior Challenge Cup (Austrian Cup) and others kept the old nation and the old winners (Swiss and Austrian clubs). The game drops the clubs of nations that are not played, so the "last winner" of the competition was gone: `nir_charity..cpp 203` (Northern Irish Charity Shield needs the winner of the Irish Cup) and probably the silent stop of the Republic of Ireland. Now every competition of a played nation (leagues, groups, cups) takes the nation and continent of the clean database, and the winners, runners-up and third places of its history that belong to other nations (or to nobody) are replaced by the nation's strongest clubs.
- **Japan keeps clubs outside its five leagues.** The Emperor's Cup needs one club outside J1, J2, Administrative, University and Football League (`jap_emp_cup..cpp 376` and 71); the database has no row for the "Japanese U-18 Championship", so a spare row without a key name takes the name and its 10 clubs.

## 5.8
- **Old databases (1965-1985): the clubs are dealt into the league places of the clean exe by nation ("Re-slot").** Reading the 70-71 maker's exe, the PDFs and the Rust port showed why every nation failed in its own way: the makers REUSE the exe's league places for other leagues (the "Finnish First Division North/South" places hold the two Norwegian groups of 8, "Danish Premier Division" holds the East German Oberliga, "Japanese J-League 1" holds the Chilean league) and their own exe has the league sizes changed (14 clubs in Portugal, 16 in Spain...). The clean cm0102.exe builds a league only from clubs of the SAME nation in the SAME place and with the size written in its code (`fin_first..cpp 81` = fewer than 10 clubs with the right group, `por_prm..cpp 76` = fewer than 18, `jap_j1..cpp 82`, `nir_prm..cpp 76`, `ire_prm..cpp 82`, `tur_second_b..cpp 469/682/695`). Adapt now takes every nation that the clean database has leagues for (and that is played), sorts its real clubs by the strength of their old league and deals them into the clean database's places of that nation (same pairs of division and group, same sizes), gives each place its nation and continent, puts new empty clubs where the real ones are not enough, and sends the rest to the nation's lower division. The lower division is filled to the size the national cups need (the Finnish Cup takes 44 clubs from it: `comp_util..cpp 241`, `fin_cup..cpp 75`). Clubs of nations that the clean exe has no league for leave the places. New file `src/core/reslot.ts`, report lines `RESLOT ...`; only for old databases (fewer than half of the competition names are CM0102 names), Saturn and all later databases are unchanged. Brazil (state leagues) and the USA (the twelve MLS clubs by name) keep their earlier steps.
- **The USA of an old database without a single player is not played** (the MLS All-Star game needs real players in the first MLS clubs: `usa_mls_all_stars..cpp 476 / 545`; the 70-71 database has none), so it is switched off and hidden like Croatia.
- **euro.cfg is filtered in old databases in every mode** (before only with "Keep the database's names"): `*West Germany`, `*East Germany` and `*Czechoslovakia` hold the name of a second nation ("Germany", "Slovakia") and made the game loop forever at "Player initialisation" without a message (the silent stop of Scotland).
- New function `slotReport` (reslot.ts): counts every league place of the clean exe in a finished database, used by the test.
- Not changed, still open: `date..cpp 114 / 121` with "Keep the database's names" (exe with the names changed). Use the setting without it.

## 5.7
- **"Play West Germany and the USSR" is off by default.** Tasos's test of 5.6 with kept names ended in a silent stop at "Player initialisation" or `date..cpp 114` (Date::set, day 1-31). The 5.2 setup (names renamed to the clean exe's, Germany/Russia/Croatia switched off) is the only one seen to play. With the key swap the clean exe builds the German and Russian leagues of a 1970 database (calendar and structure of the 2001 exe), which is the likely cause; the box is kept as a sub-option for testing (keep names alone, then keep names + play them).

## 5.6
- **New check "euro.cfg headers the game cannot find" (with a fix) and the same safety in Adapt's "Keep the database's names".** The game reads Data/euro.cfg at the start (`UefaSeeding::apply_euro_cfg_order`): for every `*Nation` header it takes the first European nation whose name is IN the line (so `*West Germany` also fits an empty "Germany", `*Czechoslovakia` fits "Slovakia"); if it finds no nation, or the nation has no clubs, it reads the next line (a club name) as a header and loops forever with no message (tasos's "stuck at Player initialisation" on 70-71 with kept names). A header is safe when exactly one European nation name is in its line and that nation has clubs. Check lists the other headers; the fix removes them with the club lists under them (only the order of the clubs in the European cups changes). With "Keep the database's names" Adapt writes the euro.cfg that way. Also a sub-option "Play West Germany and the USSR" (default on) to switch the Germany/Russia key swap off if the game still hangs.
- Files of a database that hold names, read from the Rust port: `player_setup.cfg` (club names; an unknown club makes the line do nothing), `pundit.cfg` (club and city names for newspapers; no stop), `events_*.cfg`, `weather.cfg` + `city.dat` (regions by number; belong together) hold no key names. `eng.lng`/`language.ldb` hold the clean names: with "Keep the database's names" play the game in English (with another language the exe looks the key names up in eng.lng).

## 5.5
- **Saturn v1-v9 are byte-identical to 4.0 again when no exe of the database is next to the Data folder.** The 5.2 rule "English fillers get reputation 1000" changed one or two English filler clubs in Saturn v4-v7 (National League North / Southern League filler 500 -> 1000). It now only applies to the retro databases (65-66, 70-71, 77-78), where it was needed. Checked: Saturn v1-v9 (without the exe), 99-00, 00-01, 97-98 and 93-94 give the same files as 4.0 with and without the exe; with the Saturn exe next to the Data folder the result still differs from 4.0 by design since 5.1 (more renames, fewer new rows), and the names check (CM Start Year "Database names" against the clean exe) finds 0 missing names in every case.

## 5.4
- **"Keep the database's names": West Germany and the USSR are played.** A database of 1970 has "West Germany" and "Soviet Union" with all the clubs beside an empty "Germany" and "Russia" (hidden successor states). In keep-names mode the output exe now looks for the key "Germany" under the name "West Germany" and for "Russia" under "Soviet Union" (and the keys "West Germany" and "Soviet Union" under "Germany" and "Russia"), the way the exe of the 70-71 maker does it, so these two nations are no longer switched off; the empty rows "Germany" and "Russia" stay hidden on the start screen. Only done when the main row has no club with players and the other row has 12 or more. Croatia stays switched off (no club). Not tested in the game.

## 5.3
- **New option in the switch-off step (off by default): "Keep the database's names".** With a clean cm0102.exe chosen, Adapt no longer gives the nations, competitions and awards of the database the names of the clean exe ("German Bundesliga" -> "German First Division", "South Yemen" -> "Commonwealth of Soviet States"). The rows keep the database's own names and the output exe is changed instead: the 4-byte addresses of the places that look the names up point at the database's names (CM Start Year's "Database names" code, nothing is added to the game's own name texts). Everything else (empty clubs for leagues that are too short, hiding, switching off) works as before. 70-71: 359 names kept; reading the output exe with the names of the output Data finds 0 missing names. Not tested in the game. The exe is a different file (cm0102.exe with changed names) and cannot be used with another database.

## 5.2
- **English leagues of old databases: `eng_prm..cpp 84`, `eng_first..cpp 80`, `eng_second..cpp 81` (found in Tasos's 70-71 tests with 5.1).** The game drops "weak" English clubs (reputation 500 or less) from its club table when it starts (`database_trim_club_table`, `is_weak_english_club`). The empty filler clubs of 4.7 copied the row of a small non-league club, so every English filler vanished and the Premier (20 fillers), First and Second (2 each) were short again. English fillers now get reputation 1000.

## 5.1
- **Adapt reads the names from the database's own exe.** When the exe of the database (Saturn, the 1965-1985 retro databases) is in the Data folder, its parent or the parent's parent, the Adapt screen reads which name each place of that exe looks for (the places of cm0102.exe 3.9.68 that point at the key names; only text is read, no code is copied or changed). A missing name that the maker's exe looks for under another spelling ("German First Division" -> "German Bundesliga", Russia -> USSR) is matched exactly with the row of that spelling, before any word-alike guess. The screen shows which exe was found and how many names were matched with it. Check on the CM0102 database: a league whose row has no clubs where the CM0102 database has some (the maker used that place for a cup or for a league of another nation) is not renamed; a very different club count is renamed but marked "check". Results: 70-71 renames 124 -> 366 and new empty rows 277 -> 39; Saturn v9 renames 279 -> 424 and new empty rows 196 -> 51 (the output has 0 missing names in both). Without the database's exe (or an exe of another engine, e.g. CM 99/00) the result is exactly the same as in 5.0. Not tested in the game.

## 5.0
- **New option in the switch-off step (off by default): "Switch off a league that cannot be filled instead of adding empty clubs".** With an exe chosen, a league the exe needs (e.g. English Premier Division, 0 clubs in 1970; Spanish First, 16 of 20) is closed at its place in the Big On-Off Switch list instead of getting empty clubs. Only leagues that have such a place are closed (the 143 places; the Swedish second sections, for example, have none and are still filled). Untested in the game: the cups and promotions of that nation may be left without clubs. The report lists every closed league.
- **Adapt screen: the table of nations lines up** (header and rows were two separate blocks because the table had the CSS class `grid`), and **the report under "Make The Files" wraps inside the panel** instead of running past its right edge.

## 4.9
- **Australia is in the list of the switch-off step.** The exe has no switch for Australia (the Big On-Off Switch has none either), so before it could not be closed or hidden. It is now in the table with 0 switches: when it is ticked "Switch Off" its league is hidden on the start screen (CM 98/99 has Australian clubs but no squads in them, so it is ticked by default there). Saturn output unchanged.

## 4.8
- **Hiding the switched-off leagues on the start screen used the wrong nation ids** (found in Tasos's 98/99 report: "10 leagues hidden (nation ids 48, 69, 76 ...)"). The ids were those of the CM0102 database; the start screen compares the ids of the loaded database, and CM 98/99, 99/00 and 70-71 number the nations differently (Croatia is 47 there, 48 in CM0102), so other nations were hidden or none. The patch now uses the database's own ids (Holland / Netherlands either name). The switch-off of the competitions was right (same 143 places as the Big On-Off Switch of JLCollection).

## 4.7
- **Saturn, 99/00, 00/01 and the 1989-1998 databases give exactly the same Adapt result as 4.0 again** (checked byte for byte on Saturn v1-v9 and four more databases). 4.3 to 4.5 had applied the changes made for the old 1965-1980 databases (same-row competition match, 56 empty nation clubs that moved the national-team ids, winners history, MLS name swap, Brazilian state fill and aliases) to every database; that is the likely cause of `database..cpp 1583` on 99/00 (a staff member whose club id no longer matched). These steps now run only for an old database (fewer than half of its competition names are CM0102 names).
- **Old databases (70-71): every league the exe fills is filled.** The exe's own leagues (English Premier Division, Danish Premier, Swedish First and Second sections, Italian C1/C2, Scottish Premier, Portuguese Second B, German and Russian divisions ...) are empty in 1970 because the real clubs sit in leagues with other names; an empty league stopped the new game (`eng_prm..cpp 84`, `den_prm..cpp 87`, `swe_first..cpp 81`, `ita_ser_c1a..cpp 80`, `por_prm..cpp 76` ...). They now get free clubs of the nation, else new empty clubs, up to the CM0102 size, also for nations that have no switch-off patch (Germany, Russia, Croatia), so their nation awards have leagues to read.
- **Step 3 (turn off and hide leagues) now recognises nations the source game did not play.** A nation counted as played when the database had 8 clubs in its leagues; CM 98/99 and 99/00 keep the clubs of Greece, Russia, Turkey, Poland, Finland, Wales, Ireland and others but without squads, so every league stayed switched on and selectable. Now a nation also needs 12 clubs with a squad (11 or more people) unless the database is an old 1965-1980 one. The table shows the reason per nation (no club, fewer than 8 clubs, only n clubs with a squad) and the report lists every nation as kept or switched off with its reason. Holland / Netherlands is matched by either name (Saturn counted 0 clubs for it). Nations with no clubs at all in an old database (Germany, Russia, Croatia in 1970) are switched off and hidden instead of being filled with empty clubs.
- Added competitions of an old database get their nation from the CM0102 row ("German Second Division": 1970 has East, West and plain Germany nationalities, so the words gave no nation).

## 4.6
- **Import ranges widened to the game's real values** (the clean database has them; before, such rows stopped the import): player home, current and world reputation 0 and -1 (were 1 to 200), squad numbers up to 99 (were 50), non-player ability, current and world reputation -1. Same rule as CM Database Builder 1.1. A 0 or 77 is no longer "fixed" by the auto-fix.

## 4.5
- **Greek leagues on CM 70-71 (`gre_second..cpp 80`, `gre_cup..cpp 802`).** "Greek Beta Ethniki" (the second division, same row as "Greek National B Division" in the CM0102 database) was not recognised, so the exe's Greek Second Division stayed an empty row. Competitions in the same row and of the same nation and kind (league or cup) are now matched whatever the words (also the Portuguese and Irish leagues, the Brazilian national divisions, the English Associate Members' Cup).
- Not found yet: `comp_stats..cpp 1664` with every European, Asian and North American nation selected (checked: European cups, history winners, nation clubs, national teams are all in place in the Adapt output).

## 4.4
- **Adapt To CM0102 on CM 70-71, second round (Tasos tested every nation; causes read in the Rust code of the game).**
  - **Every nation gets up to ten clubs** (the best clubs of the CM0102 database for it, empty, without division): the continental cups take "the nth club of the nation that is not placed yet" for each nation's places, and the nations of 1970 had few clubs or none (Soviet and Yugoslav ones, Germany 7): the missing team was `comp_stats..cpp 1664` with every nation selected.
  - **MLS**: the twelve clubs the exe wants by name are now given to the twelve clubs of the league that have players (the names swap), because the All-Star game needs 30 players in the first four clubs (`usa_mls_all_stars..cpp 476` and `545`). Before 4.4 the twelve were empty clubs.
  - Nations with no club in the database at all (Russia, Croatia) still cannot be played: their leagues stay switched off by the exe step.
- Report of the 70-71 renames and missing competitions and awards: `CM Limits/CM 70-71 Differences From CM0102.md` in the project files.

## 4.3
- **Adapt To CM0102 on the old databases 1965-1980 (found on CM 70-71 with the errors Tasos saw per nation; causes read in the Rust code of the game).**
  - **Competitions in the same row as in the CM0102 database are matched** (same nation, some words alike): "Japan Soccer League Division 1" is the J-League 1 (an empty J1 stopped `jap_j1..cpp`), French Division 1/2/3, Spanish Segunda, Greek Alpha Ethniki, Turkish, Northern Irish and more are renamed instead of added empty.
  - **Winners**: every competition the CM0102 database has a history for and this one has none for gets one row (the clubs with the highest reputation of the competition, nation or continent). The Asian Super Cup (`asia_super_cup..cpp 209`) and the Asian Club Championship (`comp_stats..cpp 1664` with Japan and South Korea) look for the last winner.
  - **American Major League**: the exe fixes the twelve MLS clubs by name (`usa_mls..cpp 1819`); they move into the league, the old clubs go to the American A-League.
  - **Brazilian state leagues** (Portuguese names renamed; each state league filled up to the CM0102 size from its lower division, then with new empty clubs): `bra_reg_gaucho/goias/north/northeast`, `bra_cup..cpp 974`.
  - **Japanese Administrative Division (47) and University League (2)** are filled (`jap_emp_cup..cpp 376`).
  - Not solvable by data: a nation with no clubs at all in the database (Russia in 1970) must stay switched off in the exe.

## 4.2
- **Adapt To CM0102: old databases from 1965 to 1980 start a new game again (`world_club_cup..cpp 209`).** The database's "European Cup" (the old name of the European Champions Cup, same row 326 as in the CM0102 database, with all its winners) was not recognised, so Adapt added an empty "European Champions Cup" row next to it and the Intercontinental Cup found no European champion. Competitions of the world and the continents without a nation are now also matched by the same row of the CM0102 database plus alike words, and renamed instead of added. Found on CM 65-66 and CM 70-71; the other old databases are unchanged.

## 4.1
- **Limits of the game's own code in Check (read from the Rust port of cm0102.exe, `CM Limits/CM0102 Data Limits From Rust Code.md`; code-read only, not tried in the game by us).**
  - New check **Continents with fewer nations than the qualifiers need**: Africa 50, Asia 44, Oceania 10 (without New Caledonia and Papua New Guinea), Europe 51, North and Central America 25 Caribbean + 10 others (`wc_african_cup..cpp 85` and the like). Fix: nations an old database keeps without a continent get their continent and the fields that go with it from the clean CM0102 database (e.g. CM 70/71: 34 nations). With a database's own exe it is only a warning.
  - New check **Irish leagues with a size the game cannot build** (Premier 10 or 12 clubs, First 9 to 12).
  - **Divisions with fewer clubs than the game needs** now has a fix: clubs of the same nation that play in no division and have no people move in. What cannot be filled that way stays listed (Adapt adds empty clubs).
  - More league sizes known: Belgian Third A/B 16, Italian Serie C2 A/B/C 18, Swedish Second North 12, Portuguese Second B North/Central/South 20, Turkish Second B groups 10. Adapt uses the same table (its output on six databases is unchanged).
- Already covered by older checks: ages 14-50 / staff 29-75, a player twice in a squad, places per club, big-nation U21 under 15 players, clubs without a nation.
- Not built: the 16 human manager slots at the end of the staff list (could not be verified in the clean database).

## 4.0
- First release under the number 4.0 (the work of 3.9 to 3.13 below: Saturn v4 to v9 fixes for `comp_stats..cpp 1664`, fill of leagues up to the CM0102 club counts, Australia back in Oceania, Adapt and Fix changes).

- **Saturn Patch v4 to v9: Australia goes back to Oceania (`comp_stats..cpp 1664` with any league, Australia also two more errors).** Saturn v4 moved Australia from Oceania to Asia (its exe counts it so). The CM0102 exe's Oceania and Asian competitions (Oceania Nations Cup, Asian Cup, qualifiers) are made for Australia in Oceania, and without it they miss a team, which stops "Initialising game data" whatever leagues are chosen. Adapt now sets the continent of Australia to the one of the CM0102 database. This is the only nation continent that differs between Saturn v3 (works) and v4 (error) next to the added nations.
- **Australian National Soccer League is filled up to its 13 clubs** (Saturn restructured it to 10; with only Australia selected the exe stopped with `aus_nsl..cpp 594` and `aus_nsl..cpp 77`). Australia has no on/off switch in the exe, so the fill of leagues missed it before.
- 127 tests.

## 3.12
- **Saturn v4 and later: "English National League North" is filled up to 23 clubs.** Saturn v4 restructured the English Northern Premier League Premier Division to 22 clubs (renamed English National League North); the exe's English FA Cup and FA Trophy pick clubs from it by position and the CM0102 database has 23. Adapt did not know that the two names are the same league, so it never counted it. The fill now also finds leagues by their old CM0102Patcher name (from the "Update names" list). This is the change between Saturn v3 (works) and v4 (comp_stats..cpp 1664).
- 127 tests.

## 3.11
- **Adapt fills every playable league up to the club count of the CM0102 database** (before: only the leagues of the division-size rules). Saturn v4: "Portuguese Third Division" had 93 clubs against 94, "French National" 18 against 20, "Polish Second Division" 18 against 20 (v1 to v3 only the Argentine Third Division and Finnish Second Division West). Free empty clubs of the nation come first, else new empty "Filler" clubs. Shared "Lower Division" pools are not touched.
- 127 tests.

## 3.10
- **Saturn Patch v4 to v9: `comp_stats..cpp 1664` while "Initialising game data" (second cause).** The exe's own league "Reserve" is a shared league of reserve sides. Saturn v1 to v3 keep 22 clubs in it and the exe copes with that; from v4 on it holds 77 clubs (v4), 79 (v5 to v7), 83 (v8) and 215 (v9: Italian, English, Spanish, German, Brazilian sides ...), the same moment the error appears (v1 to v3 work, v4 and later do not). Adapt now keeps the first 22 clubs of "Reserve" and moves the others into the shared "A Lower Division", listed in the report. Nothing changes for v1 to v3.
- 127 tests.

## 3.9
- **Saturn Patch v4 to v9: `comp_stats..cpp 1664` on "Initialising game data" fixed (found in the Adapt output of v4).** Adapt moved the clubs of the shared league "A Lower Division" into a new league of the nation even when the exe fills that league itself and expects it empty: 2 Croatian clubs went into "Croatian Second Division" (Saturn v4/v9), 26 to 35 Finnish clubs into "Finnish First Division" (v8, v9), 20 Irish clubs into "Irish League First Division" (v1). A league with a few clubs, or with clubs it does not expect, gives a missing club to the statistics. Clubs are now moved only into leagues the exe knows a club count for; checked on all nine Saturn databases: nothing is moved any more.
- 127 tests.

## 3.8
- **Saturn Patch v4 to v9: `comp_stats..cpp 1664` fixed.** Saturn v4 and later renamed the competitions of national teams ("Asian Cup" → "AFC Asian Cup", "Copa America" → "Copa América", "Confederations Cup" → "FIFA Confederations Cup"; v7 to v9 also turned the Asian Games row into "CONCACAF Gold Cup"). Adapt did not see that these rows are the same competitions, added empty new rows with the old names, and the exe took those empty rows for Copa America, the Asian Cup and the Confederations Cup: a competition without clubs handed a missing club to the statistics (`Comp_Stats::set_club_final_position` with no club). The competitions of national teams are now matched by their place in the CM0102 database (nation_comp.dat keeps the game's order) and renamed back; checked on all nine Saturn databases: every national competition has the CM0102 name, nothing is added.
- 127 tests.

## 3.7
- **Adapt To CM0102 renames what CM0102Patcher renamed.** Saturn Patch databases and the March 2018 and later updates call "UEFA Cup" "UEFA Europa League", "European Super Cup" "UEFA Super Cup", "German First Division" "German Bundesliga", "Holland" "Netherlands" and so on (the list of CM0102Patcher's "Update names": 260 competitions, 125 awards). Adapt used to add an empty new "UEFA Cup" row beside the real one, and the original exe stopped on a new game with `eur_super_cup..cpp 213` / `comp_stats..cpp 1664` (Saturn v4). Now the row with the new name is the one that gets the old name back, with its clubs and history. Saturn v4: 235 added empty rows → 203 (the rest are cups and parent rows that really are empty in the CM0102 database).
- **Leagues that no name matches** (Saturn: "Belgian Second Division" = "Belgian First Division B", "Spanish Second Division B3" = "Spanish Segunda División B3", "Swedish Second Division North" = "Swedish Division 1 Norra"): the CM0102 database says how many clubs and how strong each of its leagues is, and the database's own leagues of that nation are put in the same order of strength. A pair is taken only when the number of leagues fits and the club counts are alike (±15%).
- **"Cannot be done here" for clubs is gone.** A club the exe looks for whose nation has no clubs in the database (TSV 1860 München Amateure, FC Energie Cottbus … in the 1965-85 databases, where West Germany played) becomes a new empty club of that nation; the name is also found when it is spelled with other marks ("NY-NJ Metrostars" = "NYNJ Metrostars", United States).
- **Leagues with too few clubs are filled up.** The exe's leagues have fixed sizes ("French National: 18 clubs, the game needs 20"). In playable nations a free club of the nation (in no competition, no people) goes in, else a new empty club ("French National Filler 1"). Switched-off nations are left alone.
- **Result layout.** Adapt To CM0102 puts the database files in a `Data` folder inside the result folder, and the new exe (and `adapt report.txt`) beside `Data`, not inside it.
- 127 tests.

## 3.6
- **Check now has a fix for every fault that can be repaired** (found by running Check + Fix on all 70 databases of the test folder; before, Saturn v1 kept 6-7 lines that could not be fixed). New fixes:
  - **People at clubs without a nation / clubs in a division without a nation**: the club gets the nation of its division, else of the division it played in last season, else the nation most of its people have, else the nation of its stadium's city. Clubs with no people, no division and no nation (unused rows) are left alone.
  - **People with a club job but no place at the club**: a Player/Manager, Player/Assistant or Player/Coach whose job place is taken becomes a plain player; whoever still has no place (squad of 50 full, second manager, sixth coach) leaves the club (free agent).
  - **Dates of birth the game changes** (players under 14 / over 50, staff under 29 / over 75): the date gets the nearest age the game accepts, same day and month.
  - **Loans and future transfers the game skips** (nobody found, unknown club, wrong dates, a person who is not a player) are removed; a line whose name fits several people gets the club of the person the game takes.
- **Adapt To CM0102: nations the database keeps without a continent are switched on.** The exe counts the nations of each continent in its own competitions: the African World Cup qualifiers want about 50 entrants and stop with `wc_african_cup..cpp 85` when the database has fewer (CM 70/71 has 46: Angola, Eritrea, Mozambique, Cape Verde, Guinea-Bissau, São Tomé and DR Congo are empty rows without a continent). With the CM0102 Data folder chosen, such a row (same name as in the CM0102 database) gets its continent and the fields that go with it (region, development, importance, FIFA / UEFA points); its clubs, people, city, stadium and national teams stay as they are. 70/71: 34 nations (Europe 21, Africa 7, Asia 6). Not tested in the game by us.
- 126 tests.

## 3.5
- **Switched-off leagues are hidden on the league selection screen** (Adapt To CM0102, step 3, tick box on by default). Until now a switched-off league (e.g. Greece in 99/00) was still offered in the new-game league list, and loading it stopped with `nation_awards..cpp 737/468` or showed no team to choose. The exe copy now also gets a small code cave (in the unused tail of the .text section) that makes the list loop skip those leagues, clear their "selected" flag and give them no row. It is the same method the CM 91/92 exe of the retro database uses (found by comparing that exe with the clean cm0102.exe; the list is by nation id, ids from the CM0102 Data folder when chosen). The jump site is checked to hold the original bytes and the cave to be empty, otherwise nothing is hidden and the report says so. Not tested in the game by us.
- Checked the exes that come with the Saturn and Cam F databases: Saturn v1-v9 and the retro 65-66 / 70-71 / 77-78 / 84-85 / 91-92 exes use the same 143 switches in the same places; the other old ones (93-94 … 00-01) have all of them on.

## 3.4
- **Playable leagues** (Adapt To CM0102, step 3). Every game of the series played other leagues (CM 98/99 and 99/00: Argentina, Belgium, Brazil, Denmark, England, France, Germany, Holland, Italy, Japan, Norway, Portugal, Scotland, Spain, Sweden and the United States; 00/01 adds Australia, Croatia, Finland, Greece, Northern Ireland, Poland, Ireland, Russia, Turkey and Wales). The CM0102 exe wants clubs in every league it runs and stops with errors such as `gre_second..cpp 80`, `comp_util..cpp 241`, `gre_cup..cpp 802`, `fifa_confed..cpp 881`. Choose the exe and the tool writes a **copy of it with the leagues of the nations the database does not play switched off** (143 on/off switches, 0x74 / 0xEB jumps, from John Locke's "Big On-Off Switch" in JLCollection, GPL-3.0; all 143 checked on the original cm0102.exe). The nations to switch off are found from the clubs the database puts into leagues of each nation, and every one can be changed. The original exe is never changed; an exe that is not 3.9.68 is refused. Clubs of switched-off nations are not moved into their new leagues.
- For 98/99, 99/00 and 00/01 the playable nations found this way match the game's own list (98/99 also lists the United States, which that game did not play: tick it off).

- **Reserve sides and new clubs.** A reserve side the database has under another marker ("Bayer 04 Leverkusen (A)", "... Amateure", "... U21") takes the exe's name (it is the same team). Missing clubs only take filler clubs that play in no competition; when the nation has none, a **new empty club row** is added at the end of club.dat. The national teams follow the clubs in nat_club.dat, so their ids move up, together with the national-team winners in nation_comp_history.dat, and the nation's club counter goes up. 98/99: 405 → 0 names missing, 99/00: 342 → 0, 00/01: 119 → 0 (with the CM0102 Data folder chosen).

- **Competitions without a nation.** Confederations Cup, Inter-American Cup, Oceania Nations Cup, Olympics, Intercontinental Cup … that the database does not have (the exe would run an empty row; `fifa_confed..cpp 881`) are listed too and switched off in the exe copy. Tested by hand on the CM 98/99 database with Norway: loads without the error.

## 3.3
- **Missing nations are added** (with the CM0102 Data folder chosen): a new nation row, copied from the smallest nation of the same continent with its names from the CM0102 database, plus its senior and under-21 team in nat_club.dat. The under-21 teams follow the senior ones, so their ids move up (nothing else refers to them); both counts in index.dat follow.
- 99/00: the 7 nations the exe looks for and the database lacks are added, so no name is missing any more. 124 tests.

## 3.2
- **Adapt To CM0102** (Maintenance). A database from another game (CM 98/99, 99/00, 00/01 …) lacks some of the names the CM0102 exe looks for (competitions, awards, colours, clubs), and the game stops (`index.cpp 5809`, `fifa_rankings..cpp 222`). The tool lists the missing names and makes **ready files for the Data folder** instead of changing the exe: new empty competition, award and colour rows; renames only for the same thing under another spelling (same nation, same words); missing clubs taken by empty filler clubs of their nation (the CM0102 Data folder tells the nation). The database itself is never changed: the result goes to a new folder (only the changed files, or the whole Data folder) with an `adapt report.txt`. New competitions are added the way the game needs it: club and national competitions share one id space, so the national ones are shifted and every link and history file follows. Optionally copies the text files the exe needs (`events_*.cfg`, `*.lng`, `language.ldb`, `pundit.cfg`, `savechip.rgn`).
- **Shared leagues.** In CM 98/99 and 99/00 many nations (Greece, Finland, Poland, Croatia, Russia, Turkey, Wales …) play in shared leagues with no nation ("A Premier Division", "A Lower Division"). The new empty leagues of those nations would have no clubs, so the clubs are moved into them (top shared league into the nation's top league, the lowest into its Lower / second league). Can be turned off.
- Tried on the original CM 00/01 (119 missing names → 0), 99/00 (342 → 7) and 98/99 (405 → 34); reserve clubs of a nation without empty filler clubs are left to CM Start Year's Fix names. The 28 CM0102 databases of the test folder need nothing. 121 tests.

## 3.1
- **Windows 7 / 8 / 8.1 builds** (Electron 22, the last version that runs there): `... Win7 x64.exe` and `... Win7 x32.exe` next to the normal ones. Same program and version; build them with `npm run dist:win7`.
- **English is the default language** (Greek stays one click away: View > Ελληνικά, or the Language buttons).
- **One look for all the tools.** The same About window everywhere (name, version, short description, free and open source note with a link to the repository, and `© 2026 Executor21` last). Every label, button and heading starts each word with a capital letter, menus included.
- The sidebar brand reads "CM Database Tool". Rounded version number (3.1).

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

## Earlier: CM Database Editor 1.x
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
