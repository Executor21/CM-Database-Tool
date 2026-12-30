// The words that explain the app: what each page is for and its steps, the cards of the Home page, and what each field
// means. Every text is [Greek, English]. A test checks that every page has its steps.
export type Txt = [string, string];
export interface PageGuide { what: Txt; steps: Txt[] }

export const GUIDE: Record<string, PageGuide> = {
  players: {
    what: ["Εδώ αλλάζεις παίκτες, φτιάχνεις νέους και σβήνεις.", "Here you change players, add new ones and delete them."],
    steps: [["Γράψε ένα όνομα ή διάλεξε σύλλογο.", "Type a name or choose a club."], ["Κάνε κλικ στον παίκτη.", "Click the player."],
      ["Άλλαξε ό,τι θέλεις δεξιά.", "Change what you want on the right."], ["Πάτα «Αποθήκευση», πάνω δεξιά.", "Press “Save”, at the top right."]],
  },
  nonplayers: {
    what: ["Εδώ αλλάζεις προπονητές, σκάουτ, φυσιοθεραπευτές και προέδρους, και φτιάχνεις νέους.", "Here you change managers, coaches, scouts, physios and chairmen, and add new ones."],
    steps: [["Γράψε ένα όνομα ή διάλεξε σύλλογο.", "Type a name or choose a club."], ["Κάνε κλικ στο άτομο.", "Click the person."],
      ["Άλλαξε ό,τι θέλεις δεξιά.", "Change what you want on the right."], ["Πάτα «Αποθήκευση», πάνω δεξιά.", "Press “Save”, at the top right."]],
  },
  clubs: {
    what: ["Εδώ αλλάζεις έναν σύλλογο: χρήματα, φήμη, κατηγορία, γήπεδο, χρώματα.", "Here you change a club: money, reputation, division, stadium, colours."],
    steps: [["Γράψε το όνομα του συλλόγου.", "Type the name of the club."], ["Κάνε κλικ στον σύλλογο.", "Click the club."],
      ["Άλλαξε ό,τι θέλεις δεξιά.", "Change what you want on the right."], ["Πάτα «Αποθήκευση» στο ίδιο πλαίσιο.", "Press “Save” in the same box."]],
  },
  world: {
    what: ["Εδώ αλλάζεις έθνη και διοργανώσεις, και ποιος κέρδισε κάθε χρόνο.", "Here you change nations and competitions, and who won them each year."],
    steps: [["Διάλεξε καρτέλα: έθνη ή διοργανώσεις.", "Choose a tab: nations or competitions."], ["Κάνε κλικ σε μία γραμμή.", "Click a row."],
      ["Άλλαξε ό,τι θέλεις δεξιά.", "Change what you want on the right."], ["Πάτα «Αποθήκευση» στο ίδιο πλαίσιο.", "Press “Save” in the same box."]],
  },
  more: {
    what: ["Εδώ αλλάζεις γήπεδα, πόλεις, βραβεία, διαιτητές και χρώματα.", "Here you change stadiums, cities, awards, officials and colours."],
    steps: [["Διάλεξε καρτέλα.", "Choose a tab."], ["Κάνε κλικ σε μία γραμμή.", "Click a row."],
      ["Άλλαξε ό,τι θέλεις δεξιά.", "Change what you want on the right."], ["Πάτα «Αποθήκευση» στο ίδιο πλαίσιο.", "Press “Save” in the same box."]],
  },
  loans: {
    what: ["Εδώ αλλάζεις ομάδα σε έναν παίκτη: με μεταγραφή, με δανεισμό, ή με μεταγραφή που γίνεται αργότερα στο παιχνίδι.", "Here you move a player: a transfer, a loan, or a transfer that happens later in the game."],
    steps: [["Διάλεξε ένα από τα τρία κουμπιά.", "Choose one of the three buttons."], ["Διάλεξε παίκτη και σύλλογο.", "Choose the player and the club."],
      ["Αποθήκευσε.", "Save."], ["Ξεκίνα νέο παιχνίδι για να ισχύσει.", "Start a new game to see it."]],
  },
  export: {
    what: ["Βγάζει μια λίστα σε Excel ή CSV, από την ανοιχτή βάση ή από άλλη (και από CM3 98/99, CM 99/00, CM 00/01).", "Writes a list to Excel or CSV, from the open database or from another one (CM3 98/99, CM 99/00 and CM 00/01 too)."],
    steps: [["Διάλεξε τι θέλεις και πάτα «Εξαγωγή».", "Choose what you want and press “Export”."], ["Άλλαξε τις τιμές στο Excel και σώσε το αρχείο.", "Change the values in Excel and save the file."],
      ["Μην αλλάξεις τα ονόματα των στηλών και τις στήλες που τελειώνουν σε _id.", "Do not change the column names or the columns that end in _id."], ["Φέρε το αρχείο πίσω από την «Εισαγωγή».", "Bring the file back with “Import”."]],
  },
  import: {
    what: ["Φέρνει στη βάση ένα αρχείο Excel ή CSV που άλλαξες, ή που έβγαλες από παλιότερο παιχνίδι (CM3 98/99, CM 99/00, CM 00/01).", "Brings an Excel or CSV file into the database: one that you changed, or one that you exported from an older game (CM3 98/99, CM 99/00, CM 00/01)."],
    steps: [["Διάλεξε τι έχει το αρχείο.", "Choose what the file contains."], ["Διάλεξε το αρχείο.", "Choose the file."],
      ["Πάτα «Προεπισκόπηση». Δεν γράφει τίποτα.", "Press “Preview”. It writes nothing."], ["Αν όλα είναι σωστά, πάτα «Εφαρμογή αλλαγών».", "If all is right, press “Apply Changes”."]],
  },
  templates: {
    what: ["Φτιάχνει ένα άδειο αρχείο Excel με τις σωστές στήλες, για να γράψεις παίκτες ή staff.", "Makes an empty Excel file with the right columns, for you to fill in players or staff."],
    steps: [["Διάλεξε «Νέα άτομα» ή «Διόρθωση υπαρχόντων».", "Choose “New People” or “Correct Existing People”."], ["Γράψε τα στοιχεία στο Excel. Το φύλλο Notes εξηγεί κάθε στήλη.", "Fill it in with Excel. The Notes sheet explains every column."],
      ["Φέρε το αρχείο από την «Εισαγωγή».", "Bring the file in with “Import”."]],
  },
  check: {
    what: ["Λέει αν θα ξεκινήσει το παιχνίδι με αυτή τη βάση, και διορθώνει ό,τι βρει.", "Tells you if the game will start with this database, and fixes what it finds."],
    steps: [["Πάτα «Έλεγχος». Δεν αλλάζει τίποτα.", "Press “Check”. It changes nothing."], ["Δες πρώτα τα κόκκινα: σταματούν το παιχνίδι.", "Look at the red ones first: they stop the game."],
      ["Κάθε πρόβλημα δείχνει τις λύσεις του, με μία που «Προτείνεται». Άλλαξε όποια θέλεις.", "Every problem shows its ways out, one of them marked “Recommended”. Change any of them."], ["Πάτα «Κάνε όλα τα προτεινόμενα». Μία Αναίρεση τα γυρίζει όλα πίσω.", "Press “Do All Recommended”. One Undo takes it all back."]],
  },
  dups: {
    what: ["Βρίσκει άτομα που είναι δύο φορές στη βάση.", "Finds people who are in the database twice."],
    steps: [["Δες κάθε ομάδα. Οι διαφορές έχουν άλλο χρώμα.", "Look at each group. The differences have another colour."], ["Πάτα «Κράτα αυτόν» στον σωστό.", "Press “Keep This One” on the right one."],
      ["Οι υπόλοιποι της ομάδας σβήνονται.", "The others of the group are deleted."]],
  },
  compare: {
    what: ["Δείχνει τι διαφέρει ανάμεσα σε δύο βάσεις, και φέρνει όσες αλλαγές θέλεις στη δική σου.", "Shows what is different between two databases, and brings the changes you want into yours."],
    steps: [["Διάλεξε τον φάκελο Data της άλλης βάσης.", "Choose the Data folder of the other database."], ["Πάτα «Σύγκριση».", "Press “Compare”."],
      ["Τσέκαρε ό,τι θέλεις να περάσει στη βάση σου.", "Tick what you want in your database."]],
  },
  backups: {
    what: ["Πριν από κάθε αλλαγή κρατιέται αντίγραφο. Από εδώ γυρίζεις πίσω.", "A copy is kept before every change. From here you go back to it."],
    steps: [["Βρες την αλλαγή που δεν θέλεις.", "Find the change you do not want."], ["Πάτα «Επαναφορά». Τα αρχεία γυρίζουν όπως ήταν πριν από αυτήν.", "Press “Restore”. The files go back to how they were before it."],
      ["Αν μετάνιωσες, η τωρινή κατάσταση κρατιέται κι αυτή.", "If you change your mind, the current state is kept too."]],
  },
  blank: {
    what: ["Φτιάχνει μια νέα βάση χωρίς παίκτες και staff, για να βάλεις δικούς σου.", "Makes a new database without players and staff, for you to put in your own."],
    steps: [["Διάλεξε τη βάση που θα είναι το πρότυπο. Δεν αλλάζει.", "Choose the database to start from. It is not changed."], ["Διάλεξε έναν νέο, άδειο φάκελο.", "Choose a new, empty folder."],
      ["Πάτα «Δημιουργία κενής βάσης».", "Press “Create Blank Database”."], ["Γέμισέ τη από Excel, με την «Εισαγωγή».", "Fill it from Excel, with “Import”."]],
  },
  adapt: {
    what: ["Κάνει μια βάση από παλιότερο παιχνίδι (π.χ. CM 99/00) να παίζει στο CM 01/02. Η βάση σου δεν αλλάζει: φτιάχνονται νέα αρχεία.", "Makes a database of an older game (e.g. CM 99/00) play in CM 01/02. Your database is not changed: new files are made."],
    steps: [["Διάλεξε την παλιά βάση και τον φάκελο Data του CM 01/02.", "Choose the old database and the Data folder of CM 01/02."], ["Για την αρχική βάση του CM3 98/99, 99/00 ή 00/01 φτάνει η κάρτα «Ολόκληρο παιχνίδι»: άδειος φάκελος και «Φτιάξε το».", "For the original database of CM3 98/99, 99/00 or 00/01 the card “The Whole Game” is enough: an empty folder and “Make It”."],
      ["Αλλιώς πάτα «Ανάλυση» και διάλεξε το cm0102.exe, για να κλείσουν τα πρωταθλήματα που δεν έχει η βάση.", "Otherwise press “Analyse” and choose cm0102.exe, to switch off the leagues that the database does not have."], ["Διάλεξε άδειο φάκελο και πάτα «Δημιουργία αρχείων». Διορθώνεται και ό,τι σταματά το παιχνίδι. Ο φάκελος Data που βγαίνει παίρνει ολόκληρος τη θέση του παλιού.", "Choose an empty folder and press “Make The Files”. What stops the game is repaired too. The new Data folder takes the place of the old one as a whole."]],
  },
};

/** the cards of the Home page: [group, [page or "ready", title, line under it, more words for the search box]] */
export const TASKS: [Txt, [string, Txt, Txt, string][]][] = [
  [["Αλλαγές", "Change Something"], [
    ["players", ["Αλλαγή Ενός Παίκτη", "Change A Player"], ["Σύλλογος, συμβόλαιο, ικανότητες. Και νέοι παίκτες.", "Club, contract, abilities. New players too."], "edit attributes wage name nationality age position new delete παίκτης μισθός όνομα θέση ηλικία συμβόλαιο νέος διαγραφή χαρακτηριστικά"],
    ["nonplayers", ["Αλλαγή Ενός Προπονητή Ή Άλλου Staff", "Change A Manager Or Other Staff"], ["Προπονητές, σκάουτ, φυσιοθεραπευτές, πρόεδροι.", "Managers, coaches, scouts, physios, chairmen."], "coach scout physio chairman staff manager job wage προπονητής μισθός"],
    ["loans", ["Μεταγραφή Ή Δανεισμός", "Transfer Or Loan A Player"], ["Τώρα, ή σε ημερομηνία που διαλέγεις.", "Now, or on a date you choose."], "move team contract player_setup ομάδα δανεικός"],
    ["clubs", ["Αλλαγή Ενός Συλλόγου", "Change A Club"], ["Χρήματα, φήμη, κατηγορία, γήπεδο, χρώματα.", "Money, reputation, division, stadium, colours."], "team rename kit cash stadium delete ομάδα όνομα λεφτά φανέλα εμφάνιση διαγραφή"],
    ["export", ["Πολλές Αλλαγές Μαζί Με Excel", "Change Many At Once With Excel"], ["Βγάζεις λίστα, την αλλάζεις, τη φέρνεις πίσω.", "Export a list, change it, bring it back."], "xlsx csv import bulk mass list εισαγωγή εξαγωγή μαζικά λίστα"],
    ["more", ["Αλλαγή Γηπέδου, Πόλης, Βραβείου Ή Διαιτητή", "Change A Stadium, City, Award Or Referee"], ["Όνομα, χωρητικότητα, νικητές, χρώματα.", "Name, capacity, winners, colours."], "ground capacity official colour referee γήπεδο θέσεις χρώμα"],
    ["world", ["Αλλαγή Έθνους Ή Διοργάνωσης", "Change A Nation Or A Competition"], ["Φήμη, βαθμοί, νικητές κάθε χρονιάς.", "Reputation, points, winners of each year."], "country league cup winner history rename χώρα πρωτάθλημα κύπελλο νικητής ιστορικό"],
  ]],
  [["Έλεγχος Και Διόρθωση", "Check And Fix"], [
    ["ready", ["Θα Ξεκινήσει Το Παιχνίδι;", "Will The Game Start?"], ["Ψάχνει τη βάση για λάθη και τα διορθώνει.", "Looks for faults in the database and fixes them."], "crash error validate fix repair κρασάρει σφάλμα διόρθωση επιδιόρθωση"],
    ["dups", ["Άτομα Που Υπάρχουν Δύο Φορές", "Find People Who Are In Twice"], ["Τους βλέπεις δίπλα δίπλα και κρατάς τον έναν.", "See them side by side and keep one."], "duplicate double same merge διπλός διπλοί ίδιος"],
    ["backups", ["Γύρνα Πίσω Μια Αλλαγή", "Go Back To Before A Change"], ["Κάθε αλλαγή έχει αντίγραφο.", "Every change has a backup."], "undo restore backup log αναίρεση επαναφορά αντίγραφο ιστορικό"],
  ]],
  [["Άλλες Βάσεις", "Other Databases"], [
    ["adapt", ["Παίξε Παλιά Βάση Στο CM 01/02", "Play An Old Database In CM 01/02"], ["Από CM 98/99, 99/00, 00/01, Saturn, ρετρό.", "From CM 98/99, 99/00, 00/01, Saturn, retro."], "retro convert old season exe παλιό μετατροπή"],
    ["compare", ["Σύγκριση Δύο Βάσεων", "Compare Two Databases"], ["Τι άλλαξε, και τι από αυτά θέλεις στη δική σου.", "What changed, and which of it you want in yours."], "difference merge update διαφορά ενημέρωση"],
    ["blank", ["Ξεκίνα Με Κενή Βάση", "Start With An Empty Database"], ["Σύλλογοι και διοργανώσεις, χωρίς παίκτες.", "Clubs and competitions, without players."], "new template άδεια νέα πρότυπο"],
  ]],
];
/** more "how to" of the guide, for jobs that have no page of their own */
export const EXTRA_HOW: [Txt, Txt[]][] = [
  [["Να Δω Τις Αλλαγές Στο Παιχνίδι", "See My Changes In The Game"], [["Κλείσε το παιχνίδι, αν είναι ανοιχτό.", "Close the game, if it is open."], ["Κάνε τις αλλαγές στον φάκελο Data του παιχνιδιού και αποθήκευσε.", "Make the changes in the Data folder of the game and save."],
    ["Στον «Έλεγχο βάσης» δες αν είναι έτοιμη.", "See in “Check Database” if it is ready."], ["Ξεκίνα νέο παιχνίδι. Ένα σωσμένο παιχνίδι κρατά την παλιά βάση.", "Start a new game. A saved game keeps the old database."]]],
  [["Να Αναιρέσω Την Τελευταία Αλλαγή", "Undo The Last Change"], [["Πάτα «Αναίρεση τελευταίας», στο πλάι.", "Press “Undo Last Change”, at the side."], ["Πάτα ξανά για να γυρίσεις άλλο ένα βήμα πίσω. Αναιρεί και εισαγωγές από Excel.", "Press it again to go back one more step. It also undoes imports from Excel."]]],
  [["Να Προσθέσω Νέο Παίκτη Ή Staff", "Add A New Player Or Staff Member"], [["Στους «Παίκτες» ή στο «Staff» πάτα «+ Νέος παίκτης» ή «+ Νέο staff».", "In “Players” or “Staff” press “+ New Player” or “+ New Staff”."], ["Συμπλήρωσε όνομα, ημερομηνία γέννησης και εθνικότητα. Τα άλλα έχουν ήδη τιμές.", "Fill in name, date of birth and nationality. The rest has values already."],
    ["Πάτα «Δημιουργία και αποθήκευση».", "Press “Create And Save”."]]],
  [["Να Αλλάξω Πολλούς Παίκτες Χωρίς Excel", "Change Many Players Without Excel"], [["Φίλτραρε τη λίστα, π.χ. με έναν σύλλογο.", "Filter the list, e.g. by a club."], ["Τσέκαρε όσους θέλεις, ή πάτα «όλα τα αποτελέσματα».", "Tick those you want, or press “All Results”."], ["Πάτα «Μαζική αλλαγή» και διάλεξε πεδίο και τιμή.", "Press “Bulk Change” and choose the field and the value."]]],
  [["Να Σβήσω Παίκτη, Σύλλογο, Γήπεδο Ή Πόλη", "Delete A Player, Club, Stadium Or City"], [["Άτομα: τσέκαρέ τους στη λίστα και πάτα «Διαγραφή».", "People: tick them in the list and press “Delete”."], ["Σύλλογος, γήπεδο, πόλη: κάνε κλικ και πάτα «Διαγραφή…» δίπλα στο όνομα.", "Club, stadium, city: click it and press “Delete…” beside its name."],
    ["Πρώτα βλέπεις τι αλλάζει μαζί. Ό,τι χρειάζεται το παιχνίδι δεν σβήνεται, και λέει τον λόγο.", "You first see what changes with it. What the game needs is not deleted, and the reason is shown."]]],
];
/** the pages that work without an open database */
export const NO_DB = new Set(["db", "blank", "adapt", "help", "about"]);

/** what a field means, shown when the mouse or the cursor is on it */
export const FIELD: Record<string, Txt> = {
  first_name: ["Το μικρό όνομα. Μόνο λατινικά γράμματα.", "The first name. Latin letters only."],
  second_name: ["Το επώνυμο. Μόνο λατινικά γράμματα.", "The surname. Latin letters only."],
  common_name: ["Αν το γράψεις, το παιχνίδι δείχνει αυτό αντί για όνομα και επώνυμο (π.χ. Ronaldo).", "When filled in, the game shows this instead of first name and surname (e.g. Ronaldo)."],
  dob: ["ΗΗ/ΜΜ/ΕΕΕΕ, π.χ. 25/09/1975.", "DD/MM/YYYY, e.g. 25/09/1975."],
  nation1: ["Η χώρα του. Διάλεξέ τη από τη λίστα.", "Their country. Choose it from the list."],
  nation2: ["Δεύτερη χώρα, αν έχει. Αλλιώς μένει άδειο.", "A second country, if there is one. Otherwise leave it empty."],
  club: ["Ο σύλλογός του. Άδειο = ελεύθερος.", "Their club. Empty = free agent."],
  club_job: ["Τι κάνει στον σύλλογο. Για να γίνει ο παίκτης staff ή το αντίθετο, χρησιμοποίησε το «Αλλαγή ρόλου» πιο πάνω.", "What they do at the club. To turn a player into staff or back, use “Change Role” above."],
  contract_start: ["Πότε ήρθε στον σύλλογο, ΗΗ/ΜΜ/ΕΕΕΕ.", "When they joined the club, DD/MM/YYYY."],
  contract_end: ["Πότε λήγει το συμβόλαιο, ΗΗ/ΜΜ/ΕΕΕΕ. Συνήθως 30/06.", "When the contract ends, DD/MM/YYYY. Usually 30/06."],
  value: ["Η αξία του σε λίρες, χωρίς τελείες.", "Their value in pounds, digits only."],
  wage: ["Λίρες την εβδομάδα, χωρίς τελείες.", "Pounds a week, digits only."],
  caps: ["Πόσα παιχνίδια έχει με την εθνική.", "How many games they have played for their country."],
  goals: ["Πόσα γκολ έχει με την εθνική.", "How many goals they have scored for their country."],
  ca: ["Πόσο καλός είναι τώρα, ως 200. Με 0 το παιχνίδι βάζει τυχαίο.", "How good they are now, up to 200. With 0 the game picks a random number."],
  pa: ["Πόσο καλός μπορεί να γίνει, ως 200. -2 = τυχαίο και πολύ υψηλό, -1 = τυχαίο και υψηλό, 0 = τυχαίο, συνήθως χαμηλό.", "How good they can become, up to 200. -2 = random and very high, -1 = random and high, 0 = random, usually low."],
  home_rep: ["Πόσο γνωστός είναι στη χώρα του, ως 200.", "How well known they are in their own country, up to 200."],
  current_rep: ["Πόσο γνωστός είναι τώρα, ως 200.", "How well known they are now, up to 200."],
  world_rep: ["Πόσο γνωστός είναι σε όλο τον κόσμο, ως 200.", "How well known they are around the world, up to 200."],
  squad_number: ["0 = χωρίς νούμερο.", "0 = no number."],
  injuryproneness: ["1–20. Όσο πιο ψηλά, τόσο πιο συχνά τραυματίζεται.", "1–20. The higher, the more often they get injured."],
  dirtiness: ["1–20. Όσο πιο ψηλά, τόσο πιο βρόμικα παίζει.", "1–20. The higher, the dirtier they play."],
  _pos: ["20 = η θέση του, 1 = δεν παίζει εκεί. Πιο εύκολα: διάλεξε θέσεις με τα κουμπιά από πάνω.", "20 = their position, 1 = cannot play there. Easier: choose positions with the buttons above."],
  _attr: ["1 = πολύ κακός, 20 = άριστος.", "1 = very poor, 20 = excellent."],
};
/** ... and on the club page */
export const CLUB_FIELD: Record<string, Txt> = {
  short_name: ["Το όνομα που φαίνεται όπου ο χώρος είναι μικρός.", "The name shown where there is little room."],
  division: ["Η κατηγορία που παίζει. Για να αλλάξουν κατηγορία δύο σύλλογοι μεταξύ τους, χρησιμοποίησε την ανταλλαγή πιο κάτω.", "The division they play in. To exchange the divisions of two clubs, use the swap below."],
  last_division: ["Η κατηγορία που έπαιζε πέρσι.", "The division they played in last season."],
  reputation: ["Πόσο μεγάλος σύλλογος είναι: 1 = άγνωστος, 20 = από τους μεγαλύτερους.", "How big the club is: 1 = unknown, 20 = one of the biggest."],
  cash: ["Τα χρήματα του συλλόγου σε λίρες, χωρίς τελείες. Με μείον χρωστάει.", "The club's money in pounds, digits only. A minus means debt."],
  attendance: ["Πόσοι θεατές έρχονται συνήθως.", "How many people usually come."],
  training: ["Πόσο καλό είναι το προπονητικό κέντρο: 1 = πολύ κακό, 20 = άριστο.", "How good the training ground is: 1 = very poor, 20 = excellent."],
};
