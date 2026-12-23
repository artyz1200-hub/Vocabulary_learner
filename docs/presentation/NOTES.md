# Notes on the presentation

All 13 scenes are finished and checked. For a change, touch only the scene it is about.

## Idea and look
"One of these cards is wrong": a flashcard has a question on the front and an answer on the back. The errors of the app (bank, underpants) are shown openly. Scenes 7 and 13 say in small print that this is a university project that is not developed further.

The world is a page of squared paper. Black marker: words on cards. Printed strips with tape: what the app says. Blue pen: the speaker, in short lower-case remarks. Red: only a correction by a human (scene 12). Darker paper means a harder word (A1-C2). Nothing is perfectly straight or centred.
Fonts: Covered By Your Grace (handwriting), Special Gothic (print), both OFL.

## Scenes (about 7.5 minutes)
1. Five cards, then bank: what is on the back?
2. Reading: the pen makes a loop at every hard word.
3. A sentence loses its common words, the others become cards.
4. 7,760 cards, then six piles. Point, tap or use the arrow keys to read a card. The main effect.
5. Pick your level (touch: piles, keys 1-6, cards turn over).
6. Seven cards from the report and the file for Anki (cards turn over).
7. The card is turned: the topic is money, the meaning is a river bank.
8. Why: the app takes the first meaning and does not read the sentence.
9. "Restart" the app (touch, key R): the topic of underpants changes. Then 107 of 400.
10. Printed: what can be shown. Pencil: what nobody has checked. The word internet falls off the line.
11. Try your own text (touch). The simple mode of the app runs in the page, the file for Anki can be saved.
12. The end: bank is corrected in red, the viewer can draw too. Link and QR code.
13. Credits.

## Files
- `data/*.js` are written by `scripts/build_presentation.py` (about 25 s, needs pandas, nltk and WordNet). Do not type numbers into the HTML.
- Test: `python -m pytest tests/test_presentation.py -p no:cacheprovider`. If Playwright and nltk live in two Pythons, give the path of the second one in `APP_PYTHON`.
- `img/thumbs` (overview, key O) and `img/cover.jpg` are pictures of the presentation itself, `img/qr.svg` was made with Segno. After a change in a scene, take its thumbnail again.
- `docs/readme/` holds the pictures of the README. `LICENSES.txt` holds the license texts.

## Checked facts (short counts over data/ and the functions in src/)
- Word levels: 9,935 rows -> 8,501 different words -> 7,760 can appear in the table. The stop-word list removes 455, and 286 are shorter than 3 letters or not only letters.
- 7,760 is an upper limit: the simple mode turns 397 of these words into another word (banking -> bank).
- The stop-word list also removes useful words: proud, sincere, research, obtain.
- Words outside the level list are not shown, and the app does not say so: internet, algorithm, ubiquitous, serendipity.
- bank: topic banking, money, payment; WordNet meaning "sloping land (especially the slope beside a body of water)". The code takes the first meaning and does not look at the sentence. 5,910 of 7,760 words have more than one meaning. This is not an error rate, nobody has counted that.
- Topics by similarity look at 8 words from the set of every topic, and the order changes at every start. 400 random words (seed 1) from the 3,887 that Empath does not know, PYTHONHASHSEED 1-4: the topic of 107 changed. Verbs in spaCy mode get the topic "verb", so this does not affect them.
- The 7 cards from the report match WordNet 3.0. In figure 2 of the report "to unfold" has the topic "—", the code of today would give "verb".
- The use for learners was not measured.

## Rights
- Word levels (Kaggle, Nezahat Korkmaz): Apache 2.0. Empath: MIT. WordNet 3.0: free Princeton license.
- Webster: the JSON comes from a repository under GPLv2, so its 119 meanings are not copied into the presentation. Scene 11 says so.
- Stop words (gist): no license found. Do not publish the list here, only counts and single examples.
- The screenshot in the report shows text from the BBC: do not show that part. Write own sentences for examples.
