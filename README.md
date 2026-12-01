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
