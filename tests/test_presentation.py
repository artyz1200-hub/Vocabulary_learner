"""Checks docs/presentation: its numbers against the tables and functions of the project, its files, and the page in a browser.

    python -m pytest tests/test_presentation.py -p no:cacheprovider

The app part needs pandas, nltk and WordNet, the browser part needs Playwright and Edge or Chrome. What is missing is skipped.
If they live in two Pythons, run pytest in the one with Playwright and set APP_PYTHON to the other one.
"""
import csv
import json
import os
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
PAGE = ROOT / "docs" / "presentation"
LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"]
APP = os.environ.get("APP_PYTHON", sys.executable)
REPO = "https://github.com/artyz1200-hub/Vocabulary_learner"
TEXTS = ["The ferry was late again. A gloomy clerk shrugged and pointed at the timetable. We had to postpone the whole trip.",
         "The internet is serendipity. My neighbour's wolves were lying; they've borrowed ladders, studied maps and re-opened 3 shops!",
         (ROOT / "README.md").read_text(encoding="utf-8")]


def data(name):
    text = (PAGE / "data" / f"{name}.js").read_text(encoding="utf-8")
    return json.loads(text[text.index(",") + 1:text.rindex(")")])


N = data("numbers")
HTML = (PAGE / "index.html").read_text(encoding="utf-8")


def run_app(*args, **env):
    p = subprocess.run([APP, *args], cwd=ROOT, env=dict(os.environ, PYTHONDONTWRITEBYTECODE="1", PYTHONIOENCODING="utf-8", **env), capture_output=True, text=True, encoding="utf-8")
    if "ModuleNotFoundError" in p.stderr or "NO WORDNET" in p.stdout:
        pytest.skip("this Python has no pandas, nltk or WordNet, see APP_PYTHON")
    assert p.returncode == 0, p.stderr
    return json.loads(p.stdout)


# ---------------------------------------------------------------- numbers

def levels_from_the_table():
    """Counted here once more, without the functions of the app."""
    with open(ROOT / "data/cefr_lists/ENGLISH_CERF_WORDS.csv", encoding="utf-8") as f:
        rows = [[c.strip() for c in r] for r in csv.reader(f)][1:]
    best = {}
    for word, level in rows:
        w = word.lower()
        if w and " " not in w and level.upper() in LEVELS:
            best[w] = min(best.get(w, "C2"), level.upper())
    return rows, best


def test_counts_come_from_the_word_table():
    rows, best = levels_from_the_table()
    stop = {w.strip().lower() for w in (ROOT / "data/stopwords/stopwords.txt").read_text(encoding="utf-8").splitlines()}
    cards = {w: lv for w, lv in best.items() if w.isalpha() and len(w) >= 3 and w not in stop}
    count = {lv: sum(v == lv for v in cards.values()) for lv in LEVELS}
    assert N["total"]["rows"] == len(rows) and N["total"]["words"] == len(best) and N["total"]["cards"] == len(cards)
    assert N["levels"] == count
    assert N["above"] == {lv: sum(count[x] for x in LEVELS[i:]) for i, lv in enumerate(LEVELS)}
    assert N["total"]["middle_pct"] == pytest.approx(100 * (count["B1"] + count["B2"]) / len(cards))
    shown = data("words")
    assert {w: lv for lv in LEVELS for w in shown[lv].split()} == cards


ASK = r"""
import json, sys
sys.path.insert(0, ".")
from src.analyzer import load_stopwords
from src.cefr import load_cefr
from src.empath_categories import build_word_to_categories, load_empath_categories, normalize_word
from src.fallback_lemmatizer import simple_analyze
from src.meaning import WORDNET_AVAILABLE, get_meaning, get_webster_meaning, get_wordnet_meaning
if not (WORDNET_AVAILABLE and get_wordnet_meaning("bank")): print("NO WORDNET"); sys.exit()
from nltk.corpus import wordnet as wn
q = json.loads(sys.argv[1]); cefr, stop, topics = load_cefr(), load_stopwords(), build_word_to_categories(load_empath_categories())
card = lambda w, pos=None: [cefr.get(w), ", ".join(sorted(topics.get(normalize_word(w), []))), get_meaning(w, pos)]
print(json.dumps({"cards": [card(*c) for c in q["cards"]], "texts": [[w for w in simple_analyze(t, stop)["word"] if w in cefr] for t in q["texts"]],
    "many": sum(len(wn.synsets(w)) > 1 for w in q["all"].split()), "bank": len(wn.synsets("bank", pos="n")), "webster": [w for w in q["all"].split() if not get_wordnet_meaning(w) and get_webster_meaning(w)]}))
"""


@pytest.fixture(scope="module")
def app():
    pos = {c["word"]: "VERB" if c["shown"].startswith("to ") else {"deaf": "ADJ"}.get(c["word"], "NOUN") for c in N["report"]}
    cards = [*N["cards"].values(), *N["story_cards"], *sum(N["picks"].values(), []), *N["report"]]
    asked = [[c["word"], pos[c["word"]] if "shown" in c else None] for c in cards]
    question = {"cards": asked, "texts": [N["sentence"], N["story"], *TEXTS], "all": ""}
    # the word list is too long for a command line on Windows, so it is read from the data file
    code = ASK.replace('q = json.loads(sys.argv[1]);', 'q = json.loads(sys.argv[1]); t = open("docs/presentation/data/words.js", encoding="utf-8").read(); q["all"] = " ".join(json.loads(t[t.index(",") + 1:t.rindex(")")]).values());')
    return cards, run_app("-c", code, json.dumps(question))


def test_cards_are_real_output_of_the_app(app):
    cards, answer = app
    for shown, (level, topic, meaning) in zip(cards, answer["cards"], strict=True):
        assert (shown["level"], shown["topic"], shown["meaning"]) == (level, topic, meaning), shown["word"]
    assert sorted(N["cards"]) == answer["texts"][0] and sorted(c["word"] for c in N["story_cards"]) == answer["texts"][1]
    assert answer["many"] == N["total"]["many_meanings"] and answer["bank"] == N["senses"]["count"]
    assert N["senses"]["first"][0] == N["cards"]["bank"]["meaning"]


def test_meanings_from_webster_are_not_copied(app):
    words = " ".join(data("words").values()).split()
    empty = [w for w, m in zip(words, data("dictionary")["meanings"], strict=True) if not m]
    assert empty == app[1]["webster"]


def test_topic_lottery():
    """The same four starts of the app again."""
    with ThreadPoolExecutor(4) as pool:
        starts = list(pool.map(lambda s: run_app("scripts/build_presentation.py", "--start", str(s), PYTHONHASHSEED=str(s)), range(1, N["sample"]["starts"] + 1)))
    assert [s["word"] or "" for s in starts] == N["lottery"]["starts"][:len(starts)]
    assert all(s["pool"] == N["sample"]["pool"] and len(s["sample"]) == N["sample"]["n"] for s in starts)
    assert sum(len(set(r)) > 1 for r in zip(*[s["sample"] for s in starts])) == N["sample"]["changed"]


def test_no_result_is_typed_by_hand():
    page = re.sub(r"<aside.*?</aside>", "", HTML, flags=re.S)
    results = [*N["total"].values(), *N["levels"].values(), *N["above"].values(), N["sample"]["n"], N["sample"]["pool"], N["sample"]["changed"]]
    for v in results:
        for text in {f"{v:.0f}", f"{v:,.0f}"}:
            assert not re.search(rf"(?<![\d.,]){re.escape(text)}(?![\d.,]*\d)", page), f"{text} is typed into index.html"


def test_spoken_numbers_are_right():
    said = {"seven thousand eight hundred": round(N["total"]["cards"], -2) == 7800, "More than half of them are in the middle": N["total"]["middle_pct"] > 50, "seven cards": len(N["report"]) == 7,
            "ten meanings": N["senses"]["count"] == 10, "Most words have more than one meaning": N["total"]["many_meanings"] > N["total"]["cards"] / 2,
            "four hundred such words": N["sample"]["n"] == 400, "one hundred and seven changed": N["sample"]["changed"] == 107, "heroic, and after a restart it says alcohol": N["lottery"]["starts"][:2] == ["heroic", "alcohol"]}
    for words, right in said.items():
        assert words in HTML and right, words


# ---------------------------------------------------------------- files

def test_files_are_small_local_and_private():
    files = [f for f in PAGE.rglob("*") if f.is_file()]
    assert sum(f.stat().st_size for f in files) < 15e6
    for f in files:
        if f.suffix in {".html", ".css", ".js", ".md", ".txt", ".svg"}:
            text = f.read_text(encoding="utf-8")
            assert not re.search(r"[A-Za-z]:[\\/](?:Users|LARP|Phyton)|/home/|api[_-]?key|gh[pousr]_\w{20}|[\w.]+@(?:gmail|uni)", text, re.I), f.name
    for f in [PAGE / "index.html", *PAGE.glob("css/*"), *PAGE.glob("js/*")]:
        for url in re.findall(r"https?://(?!www\.w3\.org/2000/svg)[^\s\"')<]+", f.read_text(encoding="utf-8")):
            assert url == REPO, f"{f.name}: {url}"
    for src in re.findall(r'(?:src|href)="([^"#]+)"', HTML):
        assert src.startswith(("data:", REPO)) or (PAGE / src).exists(), src


def test_length_of_the_talk():
    notes = re.findall(r'<aside class="note" data-sec="(\d+)">(.*?)</aside>', HTML, re.S)
    assert len(notes) == HTML.count('<section class="scene"') and 300 <= sum(int(s) for s, _ in notes) <= 480
    for sec, text in notes:
        assert 2 <= len(re.findall(r"[.?!](?:\s|$)", text)) <= 4 and len(text.split()) <= int(sec) * 2.5, text


# ---------------------------------------------------------------- the page in a browser

@pytest.fixture(scope="module")
def browser():
    api = pytest.importorskip("playwright.sync_api")
    with api.sync_playwright() as p:
        for channel in ["msedge", "chrome", None]:
            try:
                b = p.chromium.launch(channel=channel)
                break
            except api.Error:
                continue
        else:
            pytest.skip("no browser")
        yield b
        b.close()


def open_page(browser, w, h, **more):
    page = browser.new_context(viewport={"width": w, "height": h}, offline=True, **more).new_page()
    page.problems = []
    page.on("console", lambda m: page.problems.append(m.text) if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: page.problems.append(str(e)))
    page.on("request", lambda r: page.problems.append(r.url) if r.url.startswith("http") else None)
    page.goto((PAGE / "index.html").as_uri())
    page.wait_for_function("window.DECK && DECK.ready")
    return page


# the letters of the pen font are lower than their box, so the box may go .3 of its size over the top
SMALL_OR_CUT = """() => { const res = [], seen = e => { for (let k = e; k && k.id !== 'deck'; k = k.parentElement) { const c = getComputedStyle(k); if (c.visibility === 'hidden' || +c.opacity < .1 || c.display === 'none') return false; } return true; };
  const walk = document.createTreeWalker(DECK.now.el, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) { const t = walk.currentNode, e = t.parentElement; if (!t.data.trim() || e.closest('svg, .note, .card, textarea') || !seen(e)) continue;
    const r = document.createRange(); r.selectNode(t); const b = r.getBoundingClientRect(), size = parseFloat(getComputedStyle(e).fontSize);
    if (b.left < -1 || b.top < -.3 * size || b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || size < MIN) res.push([location.hash, t.data.trim().slice(0, 40), Math.round(size), Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]); }
  return res; }"""


@pytest.mark.parametrize("w,h,smallest", [(1920, 1080, 18), (1366, 768, 14), (390, 844, 14)])
def test_every_state_fits_the_screen(browser, w, h, smallest):
    page, wrong = open_page(browser, w, h), []
    for i, steps in enumerate(page.evaluate("DECK.scenes.map(s => s.steps)")):
        for s in range(steps):
            page.evaluate(f"DECK.go({i}, {s}, false)")
            page.wait_for_timeout(40)
            wrong += page.evaluate(SMALL_OR_CUT.replace("MIN", str(smallest)))
    assert not wrong, "\n".join(map(str, wrong))
    assert not page.problems


def test_numbers_on_the_screen(browser):
    page = open_page(browser, 1366, 768)
    assert page.evaluate("[...document.querySelectorAll('[data-n]')].every(e => { const [p, f] = e.dataset.n.split('|'); return e.textContent === DECK.num(DECK.get(p), f); })")
    shown = " ".join(page.evaluate("[...document.querySelectorAll('[data-n]')].map(e => e.textContent)"))
    assert all(x in shown for x in ["7,760", "54%", "5,910", "107", "400", "3,887"])
    page.evaluate("location.hash = '#5'")
    for up in [False, True]:
        for lv in LEVELS:
            page.click(f"#s5 [data-lv={lv}]")
            assert page.inner_text(".s5-count") == f"{lv}{' and up' if up else ''}: {N['above' if up else 'levels'][lv]:,} words"
        page.click("#s5 .harder")
    page.evaluate("location.hash = '#9.0'")
    seen = [page.inner_text(".s9-now b")]
    for _ in N["lottery"]["starts"][1:]:
        page.click(".restart")
        page.evaluate("DECK.now.finish()")
        seen.append(page.inner_text(".s9-now b"))
    assert seen == [x or "no topic" for x in N["lottery"]["starts"]]
    assert not page.problems


def test_live_scene_works_like_the_app(browser, app):
    page = open_page(browser, 1366, 768)
    for text, words in zip([N["sentence"], N["story"], *TEXTS], app[1]["texts"]):
        assert page.evaluate("t => DECK.analyze(t, 'A1', true).then(r => r.map(c => c.word))", text) == words


def test_keys_go_through_the_whole_deck(browser):
    page = open_page(browser, 1366, 768)
    states = page.evaluate("DECK.scenes.flatMap(s => Array.from({ length: s.steps }, (_, i) => s.steps > 1 ? `#${s.id}.${i}` : `#${s.id}`))")
    page.evaluate("DECK.now.finish()")
    seen = [page.evaluate("location.hash")]
    for _ in states[1:]:
        page.keyboard.press("ArrowRight")
        page.evaluate("DECK.now.finish()")
        seen.append(page.evaluate("location.hash"))
    assert seen == states
    for want in states[-2::-1]:
        page.keyboard.press("ArrowLeft")
        page.evaluate("DECK.now.finish()")
        assert page.evaluate("location.hash") == want
    assert not page.problems
