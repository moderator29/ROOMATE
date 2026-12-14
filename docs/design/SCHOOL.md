# Ringtail Academy: the school, step by step

**Lane 7 design, 14 December 2026. Built by Lane 2 (place, people, data, sim),
Lane 4 (phone, exam and result screens), Lane 3 (animations, young versions),
Lane 1 (school bus), Lane 8 (the story-mode walk to school).**

> "schools what needs to be in school the enrollment flows the auto flow of
> getting approved the questions that would show in fronted like the course the
> character want to study questions from that like an exam and once pass a good
> score it's then get approved ... get to the school gate design it that it
> actually have the school name in gate a gate man student inside school
> classes options ... little steps that won't make it looks skipped but truly
> step by step like real life experience you get walking to school going out
> doing stuffs" (founder, 14 December, main session)

Every line of this file answers some part of that sentence. Where it extends
what is already in the repository, it says so and names the file.

---

## 1. What it is, in one paragraph

**Ringtail Academy** is the city's school: a day school for young raccoons and
a college wing where any raccoon, of any age, can study a course. It has a
real gate with its name over it, a gateman who checks your card, a courtyard
full of students, an admissions office, an exam hall, classrooms, a workshop,
a teaching kitchen, a library, a canteen and a sports field. The player
applies for a course on the phone, books and **sits an entrance exam in the
exam hall** on questions about that course, is approved automatically on a good
score, pays the term fee, gets a student card, and then lives a term: walks to
school, signs in at the gate, goes to class, takes a break, does the lesson,
goes home. At the end of term there is a final exam and a certificate, and the
certificate is worth money: it opens better shifts and raises pay.

### Why the name

The gate carries a name, so the name has to be ours. "Ringtail" is the
raccoon's own tail, it reads in every language that has the word for a ring,
and no famous school owns it. The crest is a ringed tail curled inside a
roundel. No real coat of arms, no flag, no motto in a real dead language: the
motto under the crest is plain words, **"Learn it. Then explain it."**

### What it replaces and joins

- `docs/world/NAMING.md` lists **the Night Class** ("never call it a school").
  The founder has now asked for a school by name, so his chat wins (`CLAUDE.md`
  §0): the Night Class becomes the **evening timetable** of Ringtail Academy.
  The Spell in `packages/content/src/life/laid-in.ts` (`NIGHT_CLASS`, kind
  `study`) is kept as the shape of a term: its `term` stage reads from the
  enrolment, its `exam` stage is the final exam below, its endings are the
  certificate or dropping out. `NAMING.md` gets one line changed.
- `packages/content/src/profile/documents.ts` already has a **student card**
  (`student-card`, 400 Coins, 180 days, office "City University", unlocks
  `study`). The office becomes **Ringtail Academy Registry**, and the card is
  no longer bought at a counter on its own: it is **issued on enrolment**, its
  fee folded into the term fee. The `study` permission is what the gate checks.
- `packages/content/src/characters.ts` has **The Student** ("Owes three essays
  and half the rent"). He starts the game already enrolled (section 11), so the
  character the school was made for has a reason to walk there on day one.

---

## 2. Why go

Four reasons, in the order a player feels them.

1. **Money.** A certificate raises the pay of the shift it matches by a fifth
   and opens a rung that was locked (section 9). Rent is 1200 Coins a week and
   the best shift pays 260; a certificate is the honest way up.
2. **Something to aim at.** A term is six sim days with a start, a middle, a
   final exam and a result. It is a story the player writes by turning up.
3. **People.** Classmates are the easiest friends in the game: same room, same
   timetable, same exam. Study groups, borrowed notes, the canteen table.
4. **The Student's whole life.** For him it is the job, the excuse and the
   joke ("Owes three essays").

What a player who never enrols loses: the best rungs of four jobs, a set of
friends, and nothing else. School is a choice, never a wall.

---

## 3. The place

### 3.1 Where it stands

On a new lot at the end of Market Row nearest the park, so the walk from Flat 3B
is about 90 m: long enough to be a walk, short enough to be a daily one.
Address `mainland/riverside/market-row/block-j/ringtail-academy` in
`packages/content/src/city/places.ts` (`SCHOOL_BLOCK`, `SCHOOL`,
`SCHOOL_ANCHOR`, `SCHOOL_LOT`). A pin on the map with the crest. Later, when
the second district exists, the academy can move there; the address is the
only thing that changes.

Footprint: about 46 m along the road and 34 m deep. Smaller than a real
school on purpose: the street camera stands 7 m back (`CAMERA.distanceLandscape`)
and a phone held sideways sees about 18 m of frontage. Three buildings round a
courtyard, the field behind.

```
                 road (crossing patrol, bus bay, drop-off lane)
 ════════════════════════════════════════════════════════════════════
   railings   [gatehouse][ GATE: RINGTAIL ACADEMY ][wicket]  railings
                          │ path
        ┌────────────┐    │     ┌──────────────────┐
        │ ADMIN      │  COURTYARD   │ CLASSROOM BLOCK  │
        │ reception  │  assembly    │ rooms 1-4        │
        │ admissions │  benches,    │ teaching kitchen │
        │ registry   │  tree, bell  │ workshop         │
        │ head's     │  noticeboard │ computer room    │
        │ staff room │    │         └──────────────────┘
        └────────────┘    │
        ┌───────────────────────────────┐
        │ HALL BLOCK: exam hall │ library │ canteen │ sick bay │ toilets │
        └───────────────────────────────┘
          sports field: goals, hoop, track lines, bleacher bench
```

### 3.2 The street front and the gate (the shot that sells it)

The gate is the first thing the founder will look for, so it gets the most
care. Everything below sits under 3 m, for the same camera reason
`packages/content/src/city/hospital.ts` (`MEND_FRONT`) documents.

| Piece             | Detail                                                                                                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Two brick pillars | 0.6 m square, 2.6 m tall, stone caps, a lamp on each that lights at dusk                                                                                                                          |
| The name board    | An arch between the pillars, deep purple with gold letters: **RINGTAIL ACADEMY**, the crest in the middle. The letters are geometry (extruded or a texture atlas we own), lit from below at night |
| The main gate     | Two leaf sliding gate in painted steel bars; open 07:00 to 18:30 for vehicles at drop-off, closed otherwise. Rolls on a track with its own sound                                                  |
| The wicket        | A pedestrian gate beside it, the one people actually use; it clicks shut behind each walker                                                                                                       |
| The gatehouse     | A small booth with a sliding window, a counter, a sign-in book on a chain, a pen on a string, a kettle, a radio, a visitor-badge tray, a wall clock, a chair that has seen things                 |
| The gateman       | **Bram**, at the window or standing at the wicket at bell times (section 4)                                                                                                                       |
| Turnstile         | One waist-high card reader beside the wicket for the morning rush; green light and a soft chirp when a card is valid                                                                              |
| Railings          | Painted railings either side, hedge behind, so the courtyard is glimpsed, not hidden                                                                                                              |
| Noticeboard       | Glass-fronted, outside the gate: term dates, the open day, exam results on results day (the player's own name appears there, step 17)                                                             |
| Bus bay           | A painted bay for the school bus (Lane 1), with a shelter and a timetable                                                                                                                         |
| Drop-off lane     | A short lay-by with "drop-off only" marked by a pictogram, not words                                                                                                                              |
| Crossing          | A striped crossing with a crossing patrol at bell times holding a round sign with a pictogram of two walking figures                                                                              |
| School-ahead sign | The pictogram of two children on a triangular sign on each approach                                                                                                                               |
| Bike rack         | Eight stands, three bikes, one with a flat tyre forever                                                                                                                                           |
| Bins              | One general, one recycling, at the kerb                                                                                                                                                           |

No real flag on the flagpole: there is no flagpole. A tall banner with the
crest hangs from a post instead.

### 3.3 The courtyard

Paving with a painted hopscotch grid and a painted four-square court, a big
tree in a round seat, six benches, the **school bell** on a bracket on the
admin wall (it rings; section 8), a covered walkway linking the three
buildings, a drinking fountain, a lost-property box, planters, a second
noticeboard (clubs, timetable, "Quiet please, exams" on exam days), litter
bins in threes (general, paper, cans).

### 3.4 Admin block

| Room                  | Contents                                                                                                                                                                                                                          |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reception             | Front desk with a bell, a visitors' book, a ticket dispenser and a "now serving" number display, six waiting chairs, a water cooler, a rack of course leaflets, a potted plant, framed photos of past classes, the trophy cabinet |
| Admissions            | Two desks with screens, a printer, a queue rope, an in-tray and an out-tray, a stamp and pad (the approval stamp is a real animation), a filing cabinet                                                                           |
| Registry and ID photo | A stool in front of a pale backdrop, a camera on a tripod, a softbox, a card printer that pushes out the student card                                                                                                             |
| Head's office         | Desk, two visitor chairs, certificate frames on the wall, a globe with invented continents, a bowl of sweets nobody takes                                                                                                         |
| Staff room            | Kettle, mugs with names, pigeonholes, a sofa, a notice "Wash your own mug", a coffee machine that is always broken                                                                                                                |

### 3.5 Classroom block

Four general classrooms and three practical rooms. Every classroom has: a
whiteboard with marker tray and eraser, a teacher's desk and chair, a lectern,
student desks in pairs in four rows (16 seats), chairs, a wall clock, a
projector on the ceiling and a pull-down screen, a bookshelf, posters (maths,
a map of the invented world, a reading poster: no real logo, no real
landmark), coat hooks, cubbies, a bin, windows with blinds, a fire-exit
pictogram over the door.

| Practical room   | Course                      | Contents                                                                                                                                    |
| ---------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Teaching kitchen | Cooking                     | Six stations (hob, board, knife block, bowls), aprons on hooks, a big extractor hood, a fridge, a fire blanket, a tasting table             |
| Workshop         | Repairs and Making          | Four benches with vices, a pegboard of outlined tools, a pillar drill, safety goggles in a rack, a broom, a bin of offcuts, a first-aid box |
| Computer room    | Digital Skills, Bookkeeping | Twelve desks with monitors and keyboards, a printer, cable trays, a "Log off" reminder pictogram                                            |

Lane 2 may add an art room (easels, sink, drying rack) and a music room
(keyboard, drum kit, chairs in a horseshoe) when the courses for them exist;
the classroom block leaves two doors for them.

### 3.6 Hall block

| Room      | Contents                                                                                                                                                                                                                                                                       |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Exam hall | Thirty single desks in rows spaced a metre apart, each with a numbered card, a pencil and a paper face down; a raised invigilator's desk; a **big wall clock** (it ticks audibly); a "silence" pictogram on both doors; a table of spare pencils; a box for phones by the door |
| Library   | Tall shelves (instanced), four reading tables with green lamps, a librarian's desk with a returns slot, a returns trolley, two computers, beanbags in a corner, a "Shh" pictogram, a newspaper rack with invented papers                                                       |
| Canteen   | A serving counter with trays, a menu board with today's two dishes and prices in Coins, a till, six long tables and benches, a cutlery bin, a tray-return rack, a water jug station, three bins                                                                                |
| Sick bay  | A cot, a first-aid cabinet, a basin, a chair, a jar of plasters                                                                                                                                                                                                                |
| Toilets   | Basins, mirrors, a hand dryer that is too loud, cubicles                                                                                                                                                                                                                       |
| Lockers   | A corridor of lockers, one per enrolled player (theirs is numbered and opens)                                                                                                                                                                                                  |

### 3.7 The field

Two small goals, a basketball hoop on a post, painted track lanes round the
edge, a bench stand of three tiers, a tall net behind one goal, a groundsman's
shed with a mower. PE is a lesson in one course and an open-field activity at
break (kick a ball, shoot a hoop).

---

## 4. Who is there

All are raccoons in the approved style, built from the prop kit the way the
Mend's nurse is (`MEND_STAFF`). One-word names, global, no nationality.

| Who                             | Where and when                                            | What they do and say                                                                                         |
| ------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **Bram**, gateman               | Gatehouse; at the wicket from 07:30 to 08:15 and at 15:30 | Checks cards, signs visitors in, closes the gate at the bell, whistles, waves at the bus                     |
| **Tilly**, registrar            | Admissions desk, 08:00 to 17:00                           | Takes applications, books exams, stamps approvals, issues cards                                              |
| **Quill**, head                 | Head's office; in the courtyard at assembly               | Speaks at assembly, hands out certificates, gives the scholarship                                            |
| **Tock**, invigilator           | Exam hall on exam days                                    | Reads the rules, starts and stops the clock, collects papers                                                 |
| **Basil**, cooking teacher      | Teaching kitchen                                          | Teaches Cooking                                                                                              |
| **Ledger**, bookkeeping teacher | Computer room                                             | Teaches Bookkeeping                                                                                          |
| **Sprocket**, workshop teacher  | Workshop                                                  | Teaches Repairs and Making                                                                                   |
| **Pixel**, digital teacher      | Computer room                                             | Teaches Digital Skills                                                                                       |
| **Hale**, care tutor            | Classroom 3                                               | Teaches Care Basics; once a nurse at the Mend                                                                |
| **Rue**, languages teacher      | Classroom 2                                               | Teaches Travel Talk                                                                                          |
| **Marlow**, trade teacher       | Classroom 1                                               | Teaches Trade and Selling                                                                                    |
| **Hush**, librarian             | Library, all day                                          | Lends books, sells nothing, shushes                                                                          |
| **Dot**, canteen cook           | Canteen, 10:00 to 14:00                                   | Serves two dishes, remembers your order                                                                      |
| **Mop**, caretaker              | Anywhere, with a trolley                                  | Sweeps, empties bins, fixes the bell                                                                         |
| Crossing patrol                 | The crossing at bell times                                | Steps out with the sign                                                                                      |
| Students                        | Courtyard, corridors, classrooms, canteen, field          | Young raccoons at about 0.72 (Lane 3's young versions) in the day school; adult learners in the college wing |

**How many students.** About 24 young students and 8 adult learners present on
a school day, capped per spot by Lane 3's crowd spacing (no clumps, nobody
standing in a doorway). They follow the timetable (section 7): arrive between
07:30 and 08:05, gather in the courtyard, line up at the bell, go in, come out
at break, eat, play, go back, leave at 15:30. Two arrive late every day and
run. One always forgets something and goes back to the gate.

**Uniform.** The young students wear the school colours as sockets on the
existing wearables system (D-002): a purple jumper or polo with a small gold
crest patch, a school bag. Adult learners wear their own clothes and a lanyard
with the card. **Barefoot by default**, as every raccoon is.

**Other players.** Anyone enrolled in the same course is in the same room at
the same session. They see each other at desks, can sit together, and share
the class activity score (section 6.12).

---

## 5. Courses

Seven courses at launch. Each one is a row of data in
`packages/content/src/school/courses.ts`.

| Id            | Course             | Teacher  | Room             | Term fee | Opens                                                                                         | Exam topics                                         |
| ------------- | ------------------ | -------- | ---------------- | -------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `cooking`     | Cooking            | Basil    | Teaching kitchen | 520      | Cook rung at the Noodle place; +20% at food shifts                                            | Kitchen safety, food storage, timings, recipe steps |
| `bookkeeping` | Bookkeeping        | Ledger   | Computer room    | 480      | `hall-books` and `shelf-books` rosters at the qualified rate; savings interest +1 point       | Adding up, receipts, rent maths, budgets            |
| `repairs`     | Repairs and Making | Sprocket | Workshop         | 560      | `bench-repairs` at the qualified rate; fix-it jobs in the flat for neighbours                 | Tools, safety, order of steps, materials            |
| `digital`     | Digital Skills     | Pixel    | Computer room    | 600      | `showroom-floor` without level 3; remote gig shifts from the phone                            | Files, passwords, safe messages, spotting a scam    |
| `care`        | Care Basics        | Hale     | Classroom 3      | 640      | Orderly shifts at the Mend; looking-after actions in Spells count double                      | Hygiene, first aid, rest and food, when to get help |
| `travel-talk` | Travel Talk        | Rue      | Classroom 2      | 420      | Better reactions and prices in other regions; a greeting in each region's own invented phrase | Greetings, directions, polite phrases, signs        |
| `trade`       | Trade and Selling  | Marlow   | Classroom 1      | 500      | `trade-licence` at half fee; better haggling at the market                                    | Pricing, change, honest scales, customers           |

Fees are whole Coins written with `coins()`. They are the price of a full term
and include the student card. The cheapest is about two shifts; the dearest
under three. Fees are tuning: Lane 2 may move them, never inline.

The **day school** (the young students) is not a course a player takes: it is
the life of the place. A player character who is a young version (Lane 3) is
enrolled in the day school automatically and follows its timetable with the
same flow, without an entrance exam (children are not examined to be let into
school) and without a fee.

---

## 6. The flow, step by step

The founder's test is that nothing looks skipped. Each step is one thing the
player sees and does, in the place it happens. The sim name of each state is
in brackets.

### Applying (phone or front desk)

1. **Hear about it.** The first time the player passes the gate, Bram calls
   out a line ("Open day every day. Courses inside.") and the map pin appears.
   The Student starts enrolled and begins at step 27.
2. **Open the application.** Either the **Academy** app on the phone (Lane 4)
   or the leaflet rack and desk in reception. Both lead to the same form.
3. **Choose a course.** Seven cards in a horizontal row (landscape side
   sheet): crest of the room, course name, teacher, fee, what it opens, the
   timetable (morning or evening). Tapping one shows the detail and the exam
   topics. Nothing is hidden behind the fee.
4. **Why this course?** One question, three answers in the character's voice
   ("For the money." / "I actually like it." / "Someone bet me I couldn't.").
   No wrong answer. It decides which line Tilly says when the player arrives,
   and which humour line follows the result.
5. **Choose a timetable.** Morning (09:00 to 12:00) or Evening (18:00 to
   21:00). Evening exists for raccoons with day shifts; it is the old Night
   Class.
6. **Your details.** Pre-filled and read-only: name, character, portrait,
   resident card number. One checkbox: "I will turn up." The player ticks it.
7. **Pay the application fee.** 20 Coins, through the real wallet, the exact
   figure shown first. The confirmation only appears after the transaction
   succeeds. Not enough coins: a friendly refusal and the odd-jobs suggestion,
   never a dead end.
8. **Book the entrance exam.** The next three exam slots are offered (exam
   hall, 10:00 and 15:00 sim time, today and tomorrow). The player picks one.
   An exam reminder is added to the phone (notification one sim hour before).
   **Application submitted** [`applied`].

### The entrance exam (in the exam hall)

9. **Go to the school.** Walk, cab or bus. The story-mode version (Lane 8)
   can show the raccoon walking it, as `docs/design/STORY-MODE.md` does.
10. **The gate, as a visitor.** No card yet, so the turnstile stays red. Bram
    leans out: "Exam? Sign the book." The player taps the book; the raccoon
    signs (writing animation). Bram hands over a **visitor badge**, which
    appears clipped on the chest. The wicket opens.
11. **Find the hall.** A painted floor line and a pictogram sign "Exams" lead
    from the courtyard. On exam days the courtyard noticeboard says so.
12. **The door.** Tock stands at the door with a list. The player's name is on
    it. The phone goes into the box by the door (the phone button greys out
    for the length of the exam, with a small lock icon; it comes back after).
    Tock points to a desk number, which glows faintly.
13. **Sit down and the rules.** The raccoon walks to the desk and sits
    (Lane 3, sit at a desk). The camera eases to over the shoulder. Tock reads
    the rules in three lines on a chip at the top: "Ten questions. Twenty
    seconds each. Eyes on your own paper." The clock on the wall reads the
    start time. "You may turn over your papers."
14. **The paper.** (See section 6.2 for the screen.) Ten questions, drawn by
    the server from the course's pool. One at a time. Each has four answers.
    Each has twenty seconds, shown as a ring that drains. The wall clock ticks.
    Other candidates at other desks scratch with pencils. The player picks an
    answer; it can be changed until the ring runs out or **Next** is tapped.
    No going back to an earlier question, so the paper is honest.
15. **Pencils down.** After question ten, or when time runs out, Tock says
    "Pencils down." The paper turns over by itself. Tock walks the rows and
    collects papers (a real animation past the player's desk). Phones come
    back out of the box.
16. **Marking.** The player is free to go. A notification says results come
    in **one sim hour** (90 real seconds). They can wait on a courtyard bench,
    buy a drink in the canteen, or walk home. The score was computed by the
    server at submission; the hour is the honest wait of somebody marking it.
    [`examined`]
17. **The result.** A letter arrives in the phone (Lane 4) with the Academy
    crest, and the same result is pinned to the noticeboard by the gate with
    the player's name. Three outcomes:

| Score    | Result                          | What happens                                                               |
| -------- | ------------------------------- | -------------------------------------------------------------------------- |
| 10 of 10 | **Approved with a scholarship** | Term fee halved. Quill sends a personal line.                              |
| 6 to 9   | **Approved**                    | Offer letter.                                                              |
| 0 to 5   | **Not this time**               | The letter gives the score, the two topics missed most, and a retake date. |

"A good score" is **six or more out of ten**. That is the pass mark, and
it is tuning (`SCHOOL.passMark`). [`approved` or `refused`]

18. **Retake.** After a refusal the player can book again from the next sim
    day. The retake costs nothing; the application fee is paid once per
    course. The library sells nothing but lends a **study guide** for each
    course: reading it (sit at a library table, one sim hour) shows six of the
    pool's questions with their answers, so effort is rewarded and the pass is
    reachable for anyone who tries.

### Being admitted (admissions office)

19. **Accept the offer.** The offer letter has two buttons: **Accept and pay**
    and **Not now** (the offer holds for three sim days). Accept shows the term
    fee (halved with a scholarship) and goes through the wallet. Only after
    the transaction succeeds does the letter change to "Enrolled".
20. **Go to admissions.** The letter says "Collect your card at the Registry."
    The card is not posted; the player goes in person. The turnstile is still
    red; Bram waves them through with a nod this time ("You again. Good.").
21. **Take a ticket.** The dispenser in reception gives ticket 42; the "now
    serving" display reads 40, then 41, then 42, with a soft chime. Two NPCs
    ahead are served first (about 20 real seconds in all). The founder's
    "auto flow" is automatic; it is not instant.
22. **At the desk.** Tilly reads the letter, types, says the line chosen by
    the player's answer at step 4, and **stamps the form** (the stamp comes
    down with a satisfying thunk). Enrolment confirmed. [`enrolled`]
23. **The photo.** Tilly points to the stool. The raccoon sits in front of the
    backdrop; the camera flashes. The player sees the photo and may retake it
    once ("Blinked. Again.").
24. **The card.** The printer pushes out the card. Tilly hands it over. It
    lands in **Papers** (`student-card`, office Ringtail Academy Registry,
    valid for the term plus 30 days) with the photo just taken. A locker
    number is printed on it.
25. **The timetable.** Tilly hands a timetable; it lands in the phone's
    calendar with every session of the term, each with a reminder.
26. **The tour (first time only, skippable).** A short walk with an arrow on
    the floor: locker, classroom, canteen, library, exam hall, out. Twenty real
    seconds. Skippable with a clear button on the right edge.

### A school day (every session of the term)

27. **Wake and get ready.** The morning reminder fires one sim hour before
    the session. If the player has a school bag in the wardrobe it is worn.
28. **Walk to school.** Walk, or catch the school bus at the stop on the Row
    (Lane 1), or let the raccoon go by itself in story mode (Lane 8). The
    crossing patrol steps out at the crossing.
29. **The gate.** Bram at the wicket. The player taps the card on the
    turnstile reader: green light, soft chirp, the bar turns. **Signed in.**
    The time is recorded: before the bell is on time; up to ten minutes after
    is late (marked, still counted); after that the gate is shut and Bram
    sends them to reception to sign the late book, and the session counts as
    late. The gate never turns a student away for the day.
30. **The courtyard.** Students chat in groups, one bounces a ball. The player
    can go to the locker (drop or collect a bag) or straight to class.
31. **The bell.** It rings at five minutes to. Students line up by doors.
32. **The classroom.** The player walks in and sits at a free desk (or next
    to a classmate who saved one). The teacher greets the room.
33. **The lesson.** (Section 6.3.) About two minutes of real time: the
    teacher explains at the board (one line on a chip), then the class
    activity for that course, then a two-question check. A hand-up button lets
    the player answer out loud for a small bonus.
34. **Break.** The bell. Thirty sim minutes (45 real seconds). Canteen (buy a
    dish from Dot, eat at a table, hunger rises), field (kick a ball), library,
    courtyard bench, or the toilets. Classmates sit together.
35. **Second lesson.** The same shape, the next topic.
36. **Home time.** The bell. Students pour out. The player taps the card on
    the way out (the turnstile counts both ways). Bram: "Same time tomorrow."
37. **Homework (optional).** A study action at the flat's table or the
    library: one sim hour, raises the next session's score cap. The Night Class
    Spell's `study` and `test-them` actions are this, and roommates can help.

### End of term

38. **Final exam.** Session six is the final exam, same hall and flow as steps
    10 to 16, with a card instead of a visitor badge, fifteen questions from
    the harder pool, twenty seconds each.
39. **The final mark.** The term grade is made of: attendance (25%), lesson
    checks (25%), final exam (50%). Pass at 60%. Merit at 75%. Distinction at
    90%.
40. **Results day.** Results appear on the gate noticeboard and as a letter.
41. **The certificate.** On the next session day there is a short ceremony
    in the courtyard at 12:00: Quill calls names, each student walks up and
    shakes paws. The player's certificate goes to **Papers** and a framed copy
    is a placeable for the home (Lane 2's furniture system). The
    qualification is live from that moment (section 9).
42. **Or not.** Below 60%: "Not yet". The player may sit the final again once
    for free within seven sim days, or repeat the term at half fee. Dropping
    out is allowed at any time: no refund after the first session, the card
    stays valid to its date, and the Spell ending "Gave it up" plays.
43. **Next course.** A certificate holder can apply for another. No limit,
    one at a time.

### 6.1 Missing a session

Missed sessions count against attendance. Four of five attended is full marks
for attendance. A missed session can be **caught up** once per term: borrow
notes from a classmate (NPC or player) at the canteen, then one sim hour in
the library. Two or more missed sessions unrecovered: Quill sends a letter,
not a punishment, and the term carries on.

### 6.2 The exam screen (landscape first)

At 844x390, the exam is the one place in the game where the paper takes the
screen, because the raccoon is sitting at a desk doing nothing else. Rules:

- The 3D hall stays visible, dimmed to 40%, behind a cream paper card that
  fills the left 60% of the screen: question number ("4 of 10"), the question
  in 18 px type, at most two lines.
- The four answers are **on the right edge**, stacked, each a 52 px tall
  chunky button inside the right thumb arc, labelled A to D. Selected: gold
  ring. Disabled: after time runs out.
- The timer ring sits top right. Ten progress dots sit along the paper's
  bottom edge.
- **Next** is a gold button bottom right. On the last question it says
  **Hand in**.
- No back button during an exam: leaving would be cheating the clock. A small
  "Leave the exam" text button at top left asks to confirm, and leaving
  counts as handing in what was answered.
- 780x360: same layout, paper 58%, answers 46 px. 1180x820 and 1440x900: the
  paper is centred at 640 px wide with the answers beside it; keys 1 to 4 or
  A to D choose, Enter goes on.
- Portrait: the rotate card, as everywhere.
- Every control is silent. The clock ticking and pencils are world sound.

### 6.3 The lesson activities

Four templates, chosen per lesson in data. Each lasts 45 to 75 real seconds,
then a two-question check (same answer buttons as the exam).

| Template  | What the player does                                                                            | Used by                                                                                                       |
| --------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **Order** | Drag four or five step cards into the right order (taps on touch: tap the first, then the next) | Cooking (recipe steps), Repairs (fix steps), Care (first-aid order)                                           |
| **Sort**  | Sort eight items into two or three bins                                                         | Cooking (fridge or shelf), Bookkeeping (income or cost), Digital (safe or scam), Trade (fair or unfair price) |
| **Sum**   | Work a short sum on the board and pick the answer                                               | Bookkeeping, Trade                                                                                            |
| **Match** | Match four pairs                                                                                | Travel Talk (greeting to situation), Repairs (tool to job)                                                    |

While the player does it, the raccoon is animated at the desk or station
(cooking: stirs at a hob; workshop: works a vice; computer room: types).

Score per lesson: 0 to 100, from the activity (60) and the check (40), plus up
to 10 for a hand-up answer. Classmates in the same session see a **class
score** on the board at the end; a high class score gives everyone in it a
small bonus. That is the multiplayer hook: learning together pays.

---

## 7. The day's timetable

Sim times. One sim hour is 90 real seconds (`CLOCK.secondsPerSimHour`).

| Time  | Day school                                       | Morning course | Evening course                            |
| ----- | ------------------------------------------------ | -------------- | ----------------------------------------- |
| 07:00 | Gate opens to vehicles; Bram arrives             |                |                                           |
| 07:30 | Students arrive; crossing patrol out             |                |                                           |
| 08:00 | Bell. Assembly in the courtyard (Quill, 2 lines) |                |                                           |
| 08:15 | Lessons                                          |                |                                           |
| 08:55 |                                                  | Bell. Line up  |                                           |
| 09:00 |                                                  | Lesson 1       |                                           |
| 10:15 | Break, canteen                                   | Break          |                                           |
| 10:45 | Lessons                                          | Lesson 2       |                                           |
| 12:00 | Lunch, field                                     | Home time      |                                           |
| 15:30 | Home time; bus leaves                            |                |                                           |
| 17:55 |                                                  |                | Bell (Bram stays late, grumbling)         |
| 18:00 |                                                  |                | Lesson 1                                  |
| 19:15 |                                                  |                | Break (canteen closed; a vending machine) |
| 19:45 |                                                  |                | Lesson 2                                  |
| 21:00 |                                                  |                | Home time; gate shut at 21:15             |

A term is **six sessions on six consecutive sim days**: sessions 1 to 5 are
lessons, session 6 is the final exam. Exam slots for entrance are 10:00 and
15:00 every day.

At night the school is closed and dark: gate locked, one lamp in the
gatehouse, Mop's trolley parked in a corridor. Weekends are a world-calendar
question for Lane 5; until there is a calendar, the school runs every day.

---

## 8. Sounds

World sounds only; buttons stay silent.

| Sound                             | When                                | Notes                                                                   |
| --------------------------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| School bell                       | Each bell time                      | A proper electric bell, two seconds, heard across the Row at low volume |
| Courtyard chatter                 | 07:30 to 08:00, break, lunch, 15:30 | A crowd bed, children's voices, no words                                |
| Ball bounce, net swish            | Field and courtyard                 | Scatter                                                                 |
| Gate roll and wicket click        | Gate events                         |                                                                         |
| Turnstile chirp                   | Valid card                          | A red-light buzz for no card, quiet                                     |
| Gateman's whistle                 | 08:00                               | One short blast                                                         |
| Exam clock tick                   | Exam hall                           | The loudest clock in the game, on purpose                               |
| Pencils scratching, paper turning | Exam hall, classrooms               |                                                                         |
| Chairs scraping                   | Bell times in rooms                 |                                                                         |
| Marker squeak                     | Teacher at the board                |                                                                         |
| Canteen clatter, tray slide       | Canteen                             |                                                                         |
| Library hush                      | Library                             | A quiet bed, one cough, one page                                        |
| Stamp thunk                       | Admissions approval                 |                                                                         |
| Camera flash                      | ID photo                            |                                                                         |
| Card printer                      | Card issue                          |                                                                         |
| Ceremony applause                 | Certificate                         |                                                                         |

`AmbientScene` in `packages/content/src/audio.ts` gains `school`. Its bed
crossfades in at the gate, as the story-sound layering (`docs/design/STORY-SOUND.md`)
already does between scenes.

---

## 9. What a certificate is worth

`packages/content/src/school/qualifications.ts`: a qualification is
`{ id, courseId, grade, issuedDay }`, held in the profile beside documents.
Effects are read by the systems that pay, never applied by the school:

| Qualification      | Effect                                                                 | Read by                           |
| ------------------ | ---------------------------------------------------------------------- | --------------------------------- |
| Cooking            | +20% pay at food shifts; a Cook rung at the Noodle place when it opens | `packages/sim/src/work/shifts.ts` |
| Bookkeeping        | `hall-books` and `shelf-books` rosters at +20%; +1 point savings rate  | work, economy                     |
| Repairs and Making | `bench-repairs` +20%; neighbour fix-it odd jobs (new, 60 Coins)        | work                              |
| Digital Skills     | `showroom-floor` opens without level 3; remote gig shifts              | work                              |
| Care Basics        | Orderly shifts at the Mend (new); looking-after actions count double   | work, life                        |
| Travel Talk        | -10% prices at stalls in other regions; a friendly line on arrival     | travel, market                    |
| Trade and Selling  | `trade-licence` at half fee; one more haggle step                      | documents, market                 |

Merit adds 5 points to the pay rise; Distinction adds 10. The rise uses whole
percentage points, the same way `STANDING` does in `work/jobs.ts`, so a
payslip still adds up to exactly what the Jar gains.

---

## 10. Costs and pay, all in one place

| What                      | Coins                                                     | Where it is paid                                        |
| ------------------------- | --------------------------------------------------------- | ------------------------------------------------------- |
| Application fee           | 20                                                        | Phone or desk, once per course                          |
| Entrance exam, retakes    | 0                                                         |                                                         |
| Term fee                  | 420 to 640                                                | On accepting the offer                                  |
| Scholarship               | Term fee halved                                           | Ten out of ten                                          |
| Canteen dish              | 8 to 14                                                   | Dot's till                                              |
| Vending machine (evening) | 4                                                         |                                                         |
| Late book, lost card      | 0 / 30                                                    | A lost card is reissued at the desk                     |
| Repeat term               | Half fee                                                  |                                                         |
| Student jobs (pay)        | Library helper 90 a session, canteen helper 100 a session | Odd-job board in the staff room, enrolled students only |

Every amount comes from `packages/content` and is resolved on the server. A
client never sends a fee, a score or a grade.

---

## 11. The Student

The Student begins the game enrolled in Digital Skills, evening timetable, two
sessions already attended, with a final exam in four sim days and (true to his
tagline) a homework action owed. His student card is in Papers from the first
minute. It gives a brand-new player something to do on day one: walk to the
gate, tap in, and see a full school before ever opening a menu. If he fails the
term, he says so in his own voice; he is allowed to.

---

## 12. Humour lines

Twelve words or fewer, no amounts, no placeholders (`HUMOUR_LINES` rules).
New occasions in `packages/content/src/humour.ts`: `school-gate`, `exam`,
`lesson`, `results`.

| Occasion    | Who            | Line                                                       |
| ----------- | -------------- | ---------------------------------------------------------- |
| school-gate | Bram           | Card, please. The smile is optional.                       |
| school-gate | Bram           | You again. Good.                                           |
| school-gate | Bram           | The bell does not wait. Neither do I.                      |
| school-gate | Bram           | Forgot your card? Your face will do. Once.                 |
| school-gate | anyone, late   | Ran the whole way. Still late. Character building.         |
| exam        | Tock           | Eyes on your own paper. Yes, you.                          |
| exam        | Tock           | You may turn over your papers.                             |
| exam        | anyone         | The clock is louder in here. It knows.                     |
| exam        | anyone         | Question four was personal.                                |
| lesson      | Basil          | Season it. No, more. No, less.                             |
| lesson      | Sprocket       | Goggles first. Then opinions.                              |
| lesson      | Pixel          | Never click the shiny button. Never.                       |
| lesson      | Ledger         | If it does not add up, it did not happen.                  |
| lesson      | Hale           | Wash your paws. Then wash them again.                      |
| lesson      | Rue            | Say it slowly. Then say it with a smile.                   |
| lesson      | Marlow         | A fair price makes a second customer.                      |
| results     | Quill          | Approved. The kettle in the staff room is broken. Welcome. |
| results     | anyone, passed | Passed. Somebody tell the fridge.                          |
| results     | anyone, failed | Not this time. The library is open.                        |
| results     | Student        | Three essays down. Two to go. Same rent.                   |
| results     | Freeloader     | I passed. I am as surprised as you.                        |

Personality lines for the existing cast (`personality` on the line) give the
Boss, the Bill-Payer and the Freeloader their own take on results day.

---

## 13. Data shapes

Content (`packages/content/src/school/`):

```ts
export type CourseId =
  'cooking' | 'bookkeeping' | 'repairs' | 'digital' | 'care' | 'travel-talk' | 'trade';

export type LessonTemplate = 'order' | 'sort' | 'sum' | 'match';

export interface CourseDef {
  readonly id: CourseId;
  readonly name: string; // four words at most
  readonly line: string; // twelve words at most
  readonly teacherId: string; // a SCHOOL_STAFF key
  readonly roomId: string; // an object or room id in the academy interior
  readonly termFeeMinor: number; // coins()
  readonly lessons: readonly LessonDef[]; // five
  readonly entrancePoolId: string;
  readonly finalPoolId: string;
  readonly opens: readonly QualificationEffect[];
}

export interface LessonDef {
  readonly id: string;
  readonly title: string; // the line on the board
  readonly template: LessonTemplate;
  readonly items: readonly LessonItem[]; // cards, bins, pairs or a sum
  readonly checkPoolId: string;
}

export interface ExamQuestionDef {
  readonly id: string;
  readonly poolId: string;
  readonly text: string; // two lines at most at 18 px on 844x390
  readonly answers: readonly [string, string, string, string];
  /** Index of the right answer. Content only; never sent to a client. */
  readonly correct: 0 | 1 | 2 | 3;
  readonly topic: string; // for "the two topics missed most"
  readonly inGuide: boolean; // shown in the library study guide
}

export const SCHOOL = {
  applicationFeeMinor: coins(20),
  passMark: 6, // of 10, entrance
  entranceQuestions: 10,
  finalQuestions: 15,
  secondsPerQuestion: 20,
  markingSimMinutes: 60,
  offerHoldsDays: 3,
  sessionsPerTerm: 6,
  attendanceFullMarksAt: 4,
  lateGraceMinutes: 10,
  termWeights: { attendance: 25, lessons: 25, final: 50 }, // percent
  gradeAt: { pass: 60, merit: 75, distinction: 90 },
  scholarshipAt: 10,
  scholarshipPct: 50,
  qualifiedPayRisePct: 20,
  meritExtraPct: 5,
  distinctionExtraPct: 10,
} as const;
```

**Question pools.** Each course has an entrance pool of at least 30 questions
and a final pool of at least 40, written in the game's voice, answerable by
common sense plus the lessons, and true in every country: no real laws, no
real brands, no real places, no measurement that only one country uses.
Examples for Lane 2 to set the tone:

| Course      | Question                                               | Answers (right one first here; shuffled by the server)                                           |
| ----------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| Cooking     | Raw chicken and salad on one board. What now?          | Wash the board between them / Salad first, it is fine / Wipe it with your sleeve / Add more salt |
| Cooking     | Where does milk live once it is open?                  | The fridge / The shelf / The windowsill / Your roommate's room                                   |
| Bookkeeping | Rent is 1200 a week. Four share it equally. Each pays? | 300 / 400 / 240 / 1200                                                                           |
| Bookkeeping | Which one is a cost, not income?                       | The electricity bill / Your wages / A refund / A gift                                            |
| Repairs     | Before you fix a lamp, you first...                    | Switch it off at the wall / Lick your thumb / Tap it hard / Call it names                        |
| Repairs     | Which tool turns a screw?                              | A screwdriver / A saw / A spirit level / A tape measure                                          |
| Digital     | A message says you won a prize. Click to claim.        | Ignore it and delete it / Click quickly / Send your password / Forward it to everyone            |
| Digital     | A strong password is...                                | Long, mixed, and only yours / Your name / 1234 / The same everywhere                             |
| Care        | Somebody feels faint. First you...                     | Sit them down safely / Give them coffee / Make them run / Film it                                |
| Care        | How long should you wash your paws?                    | About twenty seconds / One second / An hour / Never                                              |
| Travel Talk | You are lost. The politest start is...                 | Excuse me, could you help? / Oi / Where is it / Point and stare                                  |
| Trade       | A customer pays 50 for a 32 item. Change?              | 18 / 22 / 28 / 12                                                                                |

Sim (`packages/sim/src/school/`, pure: seeded RNG, sim clock, no timers):

```ts
export type EnrolmentState =
  | { readonly kind: 'applied'; readonly courseId: CourseId; readonly slot: ExamSlot }
  | { readonly kind: 'sitting'; readonly paper: ExamPaper; readonly startedAt: number }
  | { readonly kind: 'examined'; readonly score: number; readonly resultAt: number }
  | {
      readonly kind: 'approved';
      readonly score: number;
      readonly offerUntil: number;
      readonly scholarship: boolean;
    }
  | { readonly kind: 'refused'; readonly score: number; readonly retakeFrom: number }
  | { readonly kind: 'enrolled'; readonly term: Term }
  | { readonly kind: 'finished'; readonly grade: Grade; readonly finalPct: number }
  | { readonly kind: 'dropped' };

export interface ExamPaper {
  readonly questionIds: readonly string[]; // drawn with the seeded RNG
  readonly answerOrder: readonly (readonly number[])[]; // shuffles, per question
  readonly answers: readonly (number | null)[]; // what the player chose
}

export interface Term {
  readonly courseId: CourseId;
  readonly timetable: 'morning' | 'evening';
  readonly startDay: number;
  readonly attended: readonly SessionMark[]; // 'on-time' | 'late' | 'missed' | 'caught-up'
  readonly lessonScores: readonly number[];
  readonly catchUpUsed: boolean;
}
```

Functions: `apply`, `drawPaper(courseId, rng)`, `answer(paper, index, choice, nowSec)`,
`scorePaper(paper)`, `decide(score)`, `acceptOffer(purse)`, `signIn(term, now)`,
`scoreLesson(...)`, `termGrade(term, finalPct)`. Money moves through the
existing purse path; `acceptOffer` returns the charge, the caller takes it,
the state changes only on success (the Mend's `admit` pattern in
`packages/sim/src/hospital/care.ts`).

Protocol (`packages/shared`), every message zod-validated on the server:

| Intent                             | Payload                       | Server decides                                                                                                     |
| ---------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `school.apply`                     | courseId, timetable, reasonId | Fee, slot list                                                                                                     |
| `school.bookExam`                  | slotId                        | Whether the slot is real and open                                                                                  |
| `school.startExam`                 | —                             | Must be seated at a desk in the hall at the slot time; draws the paper; sends questions **without** the answer key |
| `school.answer`                    | questionIndex, choice 0..3    | Rejects answers for a past question or after its time                                                              |
| `school.handIn`                    | —                             | Score, kept server-side; result released at `resultAt`                                                             |
| `school.acceptOffer`               | —                             | Charge; enrolment only after the purse succeeds                                                                    |
| `school.signIn` / `school.signOut` | —                             | On time, late or shut, from the sim clock and the player's position at the turnstile                               |
| `school.lessonResult`              | lessonId, picks               | Score, from the server's copy of the activity                                                                      |

---

## 14. Who builds what

| Lane  | Work                                                                                                                                                                                                                                                                                                            |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **2** | The lot, gate, gatehouse, courtyard, three buildings, field, every prop in section 3; the staff and students with routines; content (`school/` courses, pools, lessons, staff, tuning); sim (`packages/sim/src/school`); server intents; the noticeboard showing real results; the framed certificate placeable |
| **4** | The Academy phone app (course cards, application, slot booking, letters, timetable in the calendar, reminders); the exam screen; the lesson activity screens; the student card in Papers with the photo; the result and certificate moments                                                                     |
| **5** | The side-sheet and answer-button components on the container system; the map pin and crest icon; the hide-HUD rule during the exam (needs chip and stick hidden, only the exam controls show)                                                                                                                   |
| **3** | Sit at a desk and write, raise a hand, sign a book, pose for a photo, stir, type, carry a school bag; young versions at 0.72 for the day school; crowd caps in the courtyard                                                                                                                                    |
| **1** | The school bus (in the academy's purple and gold), its stop on the Row and its run at 07:30 and 15:30                                                                                                                                                                                                           |
| **8** | The story-mode walk to school (gate, turnstile, courtyard) for "let them go"                                                                                                                                                                                                                                    |
| **6** | Tests below; anti-cheat review of the exam intents                                                                                                                                                                                                                                                              |

---

## 15. Acceptance tests

A job is done when these pass in the running game, screenshotted at 844x390,
780x360, 1180x820 and 1440x900 into `docs/screens/school/`.

**Vitest (sim and content):**

1. Every course has at least 30 entrance questions, 40 final questions and
   five lessons; every question has four distinct answers; no question text
   exceeds the two-line budget.
2. `drawPaper` with the same seed gives the same paper; ten distinct questions.
3. Six correct is approved, five is refused, ten is a scholarship.
4. An answer after a question's time, or for an earlier question, is rejected.
5. `acceptOffer` with too few coins changes nothing; with enough, returns the
   exact charge and the state becomes `enrolled` only on success.
6. Signing in before the bell is on time; up to ten minutes after is late
   and counted; after the gate shuts it is late via reception, never refused.
7. Term grade: attendance 4/5, lessons 70, final 80 is 76.25%, a Merit.
8. A qualification raises the matching shift's pay by exactly 20 points and
   the payslip sums to what the purse gains.
9. The questions message from the server never contains `correct`.
10. Naming guard green; no real country, brand or institution in any file.

**Playwright (running game):**

11. From the flat: open the Academy app, choose Cooking, pay 20, book a slot;
    the wallet falls by exactly 20.
12. Walk to the gate: the name board reads RINGTAIL ACADEMY and Bram is at the
    gatehouse; sign the book; the visitor badge shows.
13. Sit the exam: the paper shows one question at a time, answers on the right
    edge; hand in; the result letter arrives after one sim hour; the
    noticeboard shows the name.
14. Accept, pay, take a ticket, be stamped, have the photo taken; the card in
    Papers carries that photo.
15. A school day: tap in at the turnstile, the bell rings, sit, do a lesson,
    break in the canteen, second lesson, tap out.
16. During the exam the HUD is hidden apart from the exam controls; nothing
    sits in the middle of the screen at any size except the paper.
17. At 08:00 sim the courtyard has students, at most the crowd cap per spot,
    none clipping into each other.
18. Console clean throughout.

---

## 16. Open choices, decided here

- **Name: Ringtail Academy.** Ours, global, raccoon.
- **Pass mark: six of ten.** High enough to mean something, low enough with
  the library guide that anyone who tries gets in.
- **Exam in person, application on the phone.** The phone is how people apply
  now; the hall is where the founder's "step by step" lives.
- **No interview.** It would be a second exam with less game in it.
- **Day school without exam or fee.** Children are not examined to go to
  school, anywhere.
- **Night Class folds in.** One school, two timetables.
