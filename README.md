<div align="center">

# Vocabulary Learner

**Paste an English text, pick your level, get flashcards for Anki.**

[![Python](https://img.shields.io/badge/Python-3.12-1e3c96?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![Streamlit](https://img.shields.io/badge/Streamlit-app-1e3c96?style=flat-square&logo=streamlit&logoColor=white)](https://streamlit.io/)
[![spaCy](https://img.shields.io/badge/spaCy-text-1e3c96?style=flat-square&logo=spacy&logoColor=white)](https://spacy.io/)
[![WordNet](https://img.shields.io/badge/WordNet-meanings-1e3c96?style=flat-square)](https://wordnet.princeton.edu/)
[![Anki](https://img.shields.io/badge/Anki-CSV-1e3c96?style=flat-square&logo=anki&logoColor=white)](https://apps.ankiweb.net/)
[![License: MIT](https://img.shields.io/badge/license-MIT-f6dc88?style=flat-square)](LICENSE)

<a href="https://artyz1200-hub.github.io/Vocabulary_learner/presentation/"><img src="docs/readme/story.gif" width="800" alt="A flashcard with the word bank is turned over. The topic is money, but the meaning is about a river bank."></a>

<a href="https://artyz1200-hub.github.io/Vocabulary_learner/presentation/"><img src="docs/readme/button-presentation.png" height="70" alt="Open the presentation"></a>
<a href="REPORT.pdf"><img src="docs/readme/button-report.png" height="70" alt="Read the report"></a>

</div>

## How it looks

<img src="docs/readme/look.png" width="100%" alt="Four steps: pick your level, paste a text and get a word table, import the file into Anki, learn the cards.">

One article at level B1 became seven cards, without typing any of them by hand.

## Pick your level

7,760 words have a level and can become a card. You see only your level, or your level and everything harder. Darker paper means a harder word.

<div align="center">

<img src="docs/readme/levels.png" width="700" alt="A1: 770 words, A2: 1,046 words, B1: 1,971 words, B2: 2,247 words, C1: 884 words, C2: 842 words">

</div>

## The presentation

One of these cards is wrong. The talk takes about 7 minutes, runs in the browser, and you can try your own text in it. Click a picture to open that scene.

<table>
  <tr>
    <td align="center" width="33%"><a href="https://artyz1200-hub.github.io/Vocabulary_learner/presentation/#1"><img src="docs/presentation/img/thumbs/01.jpg" alt="Scene 1"></a><br>One of these cards is wrong</td>
    <td align="center" width="33%"><a href="https://artyz1200-hub.github.io/Vocabulary_learner/presentation/#4"><img src="docs/presentation/img/thumbs/04.jpg" alt="Scene 4"></a><br>All the words, sorted by level</td>
    <td align="center" width="33%"><a href="https://artyz1200-hub.github.io/Vocabulary_learner/presentation/#5"><img src="docs/presentation/img/thumbs/05.jpg" alt="Scene 5"></a><br>Pick your level</td>
  </tr>
  <tr>
    <td align="center" width="33%"><a href="https://artyz1200-hub.github.io/Vocabulary_learner/presentation/#7"><img src="docs/presentation/img/thumbs/07.jpg" alt="Scene 7"></a><br>Wait, a river bank?!</td>
    <td align="center" width="33%"><a href="https://artyz1200-hub.github.io/Vocabulary_learner/presentation/#9"><img src="docs/presentation/img/thumbs/09.jpg" alt="Scene 9"></a><br>Same word, new answer</td>
    <td align="center" width="33%"><a href="https://artyz1200-hub.github.io/Vocabulary_learner/presentation/#11"><img src="docs/presentation/img/thumbs/11.jpg" alt="Scene 11"></a><br><b>Try your own text</b></td>
  </tr>
</table>

## How it works

```mermaid
flowchart LR
    T["Your text"] --> A{"spaCy<br>works?"}
    A -- yes --> S["words, base forms,<br>parts of speech"]
    A -- no --> F["simple mode:<br>words, base forms"]
    S --> L["<b>level</b>: CEFR list<br><b>meaning</b>: WordNet, then Webster<br><b>topic</b>: Empath"]
    F --> L
    L --> K["word table<br>and CSV for Anki"]

    classDef paper fill:#f6dc88,stroke:#14201b,color:#14201b
    classDef plain fill:#eef2f7,stroke:#1e3c96,color:#14201b
    class T,K paper
    class A,S,F,L plain
```

## Quick start

You need **Python 3.12**.

```bash
git clone https://github.com/artyz1200-hub/Vocabulary_learner.git
cd Vocabulary_learner

# Windows
py -3.12 -m venv venv
.\venv\Scripts\activate

# macOS and Linux
python3.12 -m venv venv
source venv/bin/activate
```

```bash
pip install -r requirements.txt
python -m spacy download en_core_web_sm
python -c "import nltk; nltk.download('wordnet'); nltk.download('omw-1.4')"

streamlit run app.py
```

The file for Anki appears in the folder `ANKI_SAVED_DICTIONARY`. Without the spaCy model the app still works, in its simple mode.

## Good to know

- **Check the meaning before you learn it.** The app takes the first meaning from WordNet and does not read your sentence. That is how `bank` became a river bank. How often this happens was not measured.
- **Words outside the level list are left out** without a message, for example `internet`.
- **Some topics are a guess.** For words that the topic list does not know, the topic can change after a restart.

## What is inside

```text
Vocabulary_learner/
├── app.py                       the Streamlit page
├── src/
│   ├── analyzer.py              text to words, filter by level
│   ├── fallback_lemmatizer.py   simple mode without spaCy
│   ├── cefr.py                  word levels
│   ├── meaning.py               WordNet and Webster
│   ├── empath_categories.py     topics
│   └── anki_export.py           the CSV file
├── data/                        word levels, topics, stop words, Webster
├── docs/presentation/           the presentation, plain HTML
├── scripts/, tests/             data for the presentation and its test
└── REPORT.pdf                   the full project report
```

## Data and thanks

Word levels: [10.000 English Words CERF Labelled](https://www.kaggle.com/datasets/nezahatkk/10-000-english-words-cerf-labelled) by Nezahat Korkmaz (Apache 2.0). Meanings: [WordNet 3.0](https://wordnet.princeton.edu/), Princeton University, and [Webster's dictionary](https://github.com/matthewreagan/WebstersEnglishDictionary) from Project Gutenberg. Topics: [Empath](https://github.com/Ejhfast/empath-client) by Ethan Fast, Binbin Chen and Michael Bernstein (MIT). All other references are at the end of the [report](REPORT.pdf).

---

<div align="center">

Made by **Artur Zavistovskyi** · code under the [MIT license](LICENSE)

<sub>University course project, winter 2025/26. It is not developed further.</sub>

</div>
