# Physics homework platform

A static site on GitHub Pages (`index.html`, the `bank-*.js` question banks and `config.js`), with student work,
classes and accounts stored in a Supabase database.

- **Students** log in with their student number and a 4-digit PIN. Work saves as they go and follows them to any device.
- **Teachers** log in with a password. The first account (admin) needs the one-time setup code.
- `supabase/schema.sql` sets up the database: private tables, login checks, lockout after 8 wrong attempts,
  and functions the site calls. Only those functions are reachable with the public key in `config.js`.
- No names are needed: use student numbers in class lists.

## Question generators

`generators/` holds the stand-alone A-level question generators (one HTML page per topic) with a links page at `generators/index.html`, so students can open them in any browser, including on iPads.

## Live extended-response questions

`er.js` adds a section for written (non-calculation) questions set live in a lesson. From a class page the teacher sets one
question with a mark scheme and chooses the support students get: an answer structure, points to make, key words, sentence
starters (each shown from the start or as a hint they can open) and a writing coach. Students hand in; the teacher can then

- deal the answers out at random for anonymous peer marking against the mark scheme, among students who handed in, as many rounds as wanted;
- ask Claude to mark them and write feedback (in the 11pm check, or by copy and paste during the lesson);
- return the marked answers, with the mark scheme and exemplar.

It needs the `hw_er_*` functions in `supabase/schema.sql`. After updating the site, run that file once in the Supabase SQL
editor (it is safe to run again and keeps existing work). Until then the class page says the step is still needed and nothing else changes.

`er-bank.js` is the question bank for this section: 97 original questions across ten topics, each with a mark scheme,
exemplar answer, answer structure, points to make, key words and sentence starters. Each names the AQA past-paper
question it is modelled on. On the set-question page the teacher picks a topic, presses Use, chooses a support level
and sets it live; everything can be edited first.

## Student Home and revision

Students now land on **Home** after logging in, with tabs across the top: **Home**, **Homework**, **Revise a topic** and **Past Papers**.
Home shows the homework they have to do, their weakest sub-topics from their own homework marks (under 75%, with a button
that opens the right revision page) and how much revision they have done. The tabs are hidden inside a homework or exam.

- `revise.html` is the revision tool: for every sub-topic in the course, notes with worked examples and diagrams, simulations,
  flashcards and exam-style questions from the question banks, which students reveal and self-mark. It is built from the
  sources in `revision/` with `python3 revision/build-live.py .` (run from this folder). Opened on its own, progress is kept
  on that device only.
- `rev-index.js` (built by the same script) lists the topics and sub-topics, so Home and the teacher view can show progress.
- `student-home.js` holds Home, the Revise a topic tab (it shows `revise.html` in a frame and saves the student's progress to
  their login) and the teacher's **Revision progress** page, opened from each class page.

Revision progress is a `rev` row per student, written only by `hw_rev_save` in `supabase/schema.sql`. Run that file once in the
Supabase SQL editor after updating the site (safe to run again; it keeps everything). Until then nothing breaks: students'
progress is kept on their device and sent as soon as the database is ready, and the Revision progress page says the step is needed.


## HammerTime Physics: look and mascot

The site is called HammerTime Physics. Its look (bright violet and lightning yellow, rounded buttons, Outfit and Inter fonts) is in `hammertime.css`, which sits on top of the main styles in `index.html`: delete the `<link>` to it to get the old look back.

`hammer.js` draws the mascot (a Norse war hammer with glasses, big eyebrows, a grin and a beard) and holds the bank of things it says. `HT.say(moment, vars)` picks a random friendly line for a moment, and fills in `{name}`, `{topic}`, `{score}` and so on. To change what the hammer says, edit the lists in `hammer.js`. Every line should stay friendly and encouraging.

Where it appears:
- the login page, with a greeting;
- the student Home, with the most useful thing first: overdue homework, then homework due today or tomorrow, then (about one visit in five) a physics pun, then a weak area or a welcome;
- a pop-up when a student hands in homework (by score), finishes a revision sub-topic or topic, or passes a revision milestone;
- the top of each teacher class page: who hasn't handed in an overdue homework, or a celebration when everyone has.

## Student view (for teachers)

Teachers have a yellow **Student view** button in the top bar. It shows the student pages as an example student, "Sam Example", in the class the teacher last opened (or the first class with homework). It is only a preview:
- it works on a private copy of the data in that browser tab;
- nothing is sent to the database while it is on (`rpc()` refuses every call and saving just marks changes as done), and the example student never appears in the real data;
- **Back to teacher view** in the yellow strip, or refreshing the page, returns to the teacher's own view, still signed in.

The code is in `student-view.js`.

## Significant figures

`sfrules.js` is applied to every question as it is made (homework banks, Revise a topic questions, the question generators and Past Papers):

- A question that has a significant-figure mark tells students how many figures to give ("Give your answer to 3 significant figures"), never "an appropriate number", and never fewer than 2. Only that number gets the mark.
- A numerical "show that" question tells students to work the answer to one more significant figure than the value shown ("Show your answer to 3 significant figures: one more than the value given"), and the mark scheme shows the value to that many figures. Derivations and "show that it is conserved/proportional" questions are left alone. A part can opt out with `noShowSf: true` (used for "show that n = 6 dice").
- Homework questions are rebuilt from their template and seed each time they are shown, so this covers homework already set.

## Loading the Revise a topic and Past Papers tabs

These tabs load a large page in a frame. While it loads the tab says so (and after a while suggests checking the connection, with Try again), instead of showing a blank space. The revision page is fetched in the background after a student has been on Home for 10 seconds, so it usually opens straight away. Inside the platform the revision page waits for the student's progress before showing anything, and asks again until it arrives, so a save can never replace their progress with a blank one.

## Drawing pads

Every scribble pad (homework and Past Papers) takes its input through `ink.js`, which stops a hand resting on the screen from drawing:

- Each stroke follows only the finger, pen or mouse that started it, so two contacts are never joined by a line.
- A pen always wins: a mark from a hand that touched down just before the pen is removed, and touches don't draw for a few minutes after the pen was last used.
- The side of a hand (a contact bigger than a fingertip), two touches landing together, and touches the browser cancels never leave a mark. A second finger landing part-way through a finger stroke stops it without joining anything to it.
- On a touch screen each pad starts with "Tap to draw" so the page can still be scrolled with a finger; "Done drawing" switches it back.
- Ticks and crosses go down when the pen lifts, so a palm can't place one.

## Past Papers

Students have a fourth tab, **Past Papers**: pick Paper 1, 2 or 3, then a year, answer the whole paper (typing, or drawing on the scribble pad), lock it in, then go through the mark scheme one question at a time and self-mark. While marking they can jump to any question with the buttons at the top.

These are **not actual AQA past papers**. Every paper is an original practice paper based on the AQA paper from that series: the same skills, style and marks, with different questions, numbers and diagrams. The pages say so on the first page, on each list of years and before a paper is started.

- `pastpapers.html` holds the papers. It is built from the sources in `pastpapers/` with `python3 pastpapers/build-live.py .` (run from this folder). Opened on its own, attempts are kept on that device only.
- `pp.js` holds the tab: it shows `pastpapers.html` in a frame, hands it the student's saved attempts and saves every change to their login.
- Attempts are `pp` rows, one per student and paper, written only by `hw_pp_save` in `supabase/schema.sql`. Each change is also kept on the device until it has been sent, so nothing is lost if the connection drops.
- Teachers do not see past paper attempts yet, and the teacher pages do not load them. Removing a student removes their attempts.
- In Student view the tab shows an example finished paper, and nothing is saved.

## Due times

A homework is due at a time on its due date. Picking a date fills in **7am**; the time box beside it changes it. Students see "Due Monday 14 December, 7am" and the homework counts as overdue from that time. Homework set before times were added has no time and stays due until the end of its day, unless a time is added on the class page. Timed exams are unchanged (they close at their own closing time).
