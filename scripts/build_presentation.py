"""Builds the data files of docs/presentation from the project's own tables and functions.

Run from the project root:  python scripts/build_presentation.py
Needs pandas, nltk and the WordNet corpus, takes less than a minute. It does not need spaCy: the example cards
come from the simple mode of the app, and the page says so. Nothing outside docs/presentation/data is written.
"""
import json
import os
import random
import re
import subprocess
import sys
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "presentation" / "data"
LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"]
SENTENCE = "On Friday I went to the bank to borrow money for a new bicycle."
STORY = "The ferry was late again. A gloomy clerk shrugged and pointed at the timetable. We had to postpone the whole trip."
REPORT = [("atmosphere", "NOUN"), ("deaf", "ADJ"), ("designer", "NOUN"), ("ensure", "VERB"), ("thump", "NOUN"), ("unfold", "VERB"), ("whistle", "NOUN")]  # REPORT.pdf, figure 2
LOTTERY_WORD, STARTS, SAMPLE, SAMPLE_STARTS = "underpants", 12, 400, 4

os.chdir(ROOT)                       # the app reads its tables by relative paths
sys.path.insert(0, str(ROOT))

from src.analyzer import load_stopwords  # noqa: E402
from src.cefr import load_cefr  # noqa: E402
from src.empath_categories import build_word_to_categories, find_closest_empath_category_simple, load_empath_categories, normalize_word  # noqa: E402


def reachable(cefr, stopwords):
    """Words that pass every filter of the app, so they can appear in its table."""
    return {w: lv for w, lv in cefr.items() if w.isalpha() and len(w) >= 3 and w not in stopwords}


def lottery(seed):
    """What the app would say after one start. Python shuffles its sets at every start, PYTHONHASHSEED repeats one shuffle."""
    cats = load_empath_categories()
    known = build_word_to_categories(cats)
    pool = sorted(w for w in reachable(load_cefr(), load_stopwords()) if normalize_word(w) not in known)
    sample = random.Random(1).sample(pool, SAMPLE) if seed <= SAMPLE_STARTS else []
    print(json.dumps({"pool": len(pool), "word": find_closest_empath_category_simple(LOTTERY_WORD, cats),
                      "sample": [find_closest_empath_category_simple(w, cats) for w in sample]}))


def write(name, value):
    text = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    (OUT / f"{name}.js").write_text(f'DECK.data("{name}", {text});\n', encoding="utf-8", newline="\n")


def forms(word):
    """Spellings of one word that may stand in a text. The app itself decides later what they mean."""
    yield word
    for cut, ends in [(0, ["s", "es", "ed", "d", "ing"]), (1, ["ies", "ied", "ing", "ves", "es"]), (2, ["ves", "ying"])]:
        for end in ends:
            yield word[:len(word) - cut] + end
    for end in ["ed", "ing", "es"]:
        yield word + word[-1] + end


def main():
    import pandas as pd
    from nltk.corpus import wordnet as wn

    from src.fallback_lemmatizer import COMMON_LEMMAS, NLTK_AVAILABLE, lemmatize_word, simple_analyze
    from src.meaning import WORDNET_AVAILABLE, _compact_definition, get_meaning, get_webster_meaning, get_wordnet_meaning

    if not (WORDNET_AVAILABLE and NLTK_AVAILABLE and get_wordnet_meaning("bank")):
        sys.exit("WordNet is missing. Install nltk and run nltk.download('wordnet').")
    OUT.mkdir(parents=True, exist_ok=True)
    cefr, stopwords = load_cefr(), load_stopwords()
    topics = build_word_to_categories(load_empath_categories())
    words = reachable(cefr, stopwords)
    count = Counter(words.values())
    ordered = [w for lv in LEVELS for w in sorted(x for x, v in words.items() if v == lv)]

    def topic(w):
        return ", ".join(sorted(topics.get(normalize_word(w), [])))

    def card(w, pos=None):
        return {"word": w, "level": cefr.get(w), "topic": topic(w), "meaning": get_meaning(w, pos)}

    def tokens(text):
        """Every word of a text and the card it gives, or an empty string."""
        kept = set(simple_analyze(text, stopwords)["word"])
        res = []
        for piece in text.split():
            w = re.sub(r"\W", "", piece).lower()
            lemma = lemmatize_word(w) if len(w) >= 3 else ""
            res.append([piece, lemma if lemma in kept and lemma in words else ""])
        return res

    # one start of the app for every seed, a few at a time
    def start(seed):
        env = dict(os.environ, PYTHONHASHSEED=str(seed), PYTHONDONTWRITEBYTECODE="1")
        return json.loads(subprocess.run([sys.executable, __file__, "--start", str(seed)], env=env, capture_output=True, text=True, check=True).stdout)
    with ThreadPoolExecutor(4) as pool:
        starts = list(pool.map(start, range(1, STARTS + 1)))
    by_word = list(zip(*[s["sample"] for s in starts[:SAMPLE_STARTS]]))

    # a few cards of every level, always the same ones. Short words and meanings, so that they can be read from the last row
    rnd, picks = random.Random(4), {}
    for lv in LEVELS:
        fit = [w for w in ordered if words[w] == lv and 4 <= len(w) <= 9 and lemmatize_word(w) == w and len(get_meaning(w)) <= 62]
        picks[lv] = [card(w) for w in rnd.sample(fit, 7)]

    senses = wn.synsets("bank", pos="n")
    write("numbers", {
        "total": {"rows": len(pd.read_csv("data/cefr_lists/ENGLISH_CERF_WORDS.csv")), "words": len(cefr), "cards": len(words),
                  "middle_pct": 100 * (count["B1"] + count["B2"]) / len(words),
                  "many_meanings": sum(len(wn.synsets(w)) > 1 for w in words)},
        "levels": {lv: count[lv] for lv in LEVELS},
        "above": {lv: sum(count[x] for x in LEVELS[i:]) for i, lv in enumerate(LEVELS)},
        "sentence": SENTENCE, "tokens": tokens(SENTENCE),
        "cards": {w: card(w) for w in simple_analyze(SENTENCE, stopwords)["word"]},
        "story": STORY, "story_tokens": tokens(STORY),
        "story_cards": [card(w) for w in simple_analyze(STORY, stopwords)["word"] if w in words],
        "report": [card(w, pos) | {"shown": f"to {w}" if pos == "VERB" else w} for w, pos in REPORT],
        "senses": {"count": len(senses), "first": [_compact_definition(s.definition()) for s in senses[:4]]},
        "lottery": {"word": LOTTERY_WORD, "level": cefr[LOTTERY_WORD], "starts": [s["word"] or "" for s in starts]},
        "sample": {"n": SAMPLE, "starts": SAMPLE_STARTS, "pool": starts[0]["pool"], "changed": sum(len(set(r)) > 1 for r in by_word)},
        "picks": picks,
    })
    write("words", {lv: " ".join(w for w in ordered if words[w] == lv) for lv in LEVELS})

    # the dictionary for the scene where the viewer pastes a text. Other spellings of a word: what the app makes of them
    known, other = set(ordered), {}
    irregular = [f for pos in (wn.NOUN, wn.VERB) for f in wn._exception_map[pos]]
    for f in {x for w in ordered for x in forms(w)} | set(irregular) | set(COMMON_LEMMAS):
        lemma = lemmatize_word(f)
        if f != lemma and f.isalpha() and (lemma in known or f in known):
            other.setdefault(lemma if lemma in known else "", []).append(f)
    # the few meanings that the app takes from its Webster file are left out: that file comes from a GPL repository
    def free_meaning(w):
        return get_wordnet_meaning(w) or ("" if get_webster_meaning(w) else get_meaning(w))
    write("dictionary", {
        "meanings": [free_meaning(w) for w in ordered], "topics": [topic(w) for w in ordered],
        "forms": {k: " ".join(sorted(v)) for k, v in sorted(other.items())},
    })


if __name__ == "__main__":
    if sys.argv[1:2] == ["--start"]:
        lottery(int(sys.argv[2]))
    else:
        main()
