"""
Fallback lemmatization used when spaCy is unavailable.

Priority:
1. rule-based dictionary
2. NLTK WordNetLemmatizer
3. lowercase fallback
"""

import string
from collections import Counter

import pandas as pd

try:
    from nltk.stem import WordNetLemmatizer

    NLTK_AVAILABLE = True
    lemmatizer_nltk = WordNetLemmatizer()
except (ImportError, LookupError):
    NLTK_AVAILABLE = False
    lemmatizer_nltk = None


COMMON_LEMMAS = {
    # -ing forms
    "visiting": "visit", "learning": "learn", "walking": "walk", "talking": "talk",
    "writing": "write", "reading": "read", "playing": "play", "working": "work",
    "thinking": "think", "running": "run", "sitting": "sit", "standing": "stand",
    "eating": "eat", "drinking": "drink", "sleeping": "sleep", "driving": "drive",
    "teaching": "teach", "studying": "study", "understanding": "understand",
    "helping": "help", "watching": "watch", "listening": "listen",
    "shining": "shine", "swimming": "swim", "cooking": "cook", "dancing": "dance",

    # regular past forms
    "visited": "visit", "learned": "learn", "walked": "walk", "talked": "talk",
    "watched": "watch", "worked": "work", "helped": "help", "listened": "listen",
    "played": "play", "stayed": "stay", "wanted": "want", "needed": "need",
    "used": "use", "asked": "ask", "called": "call", "turned": "turn",
    "started": "start", "stopped": "stop", "changed": "change", "passed": "pass",

    # irregular forms
    "written": "write", "read": "read", "thought": "think", "ran": "run",
    "sat": "sit", "stood": "stand", "ate": "eat", "drank": "drink",
    "slept": "sleep", "drove": "drive", "taught": "teach", "understood": "understand",

    # -s forms
    "visits": "visit", "learns": "learn", "walks": "walk", "talks": "talk",
    "writes": "write", "reads": "read", "plays": "play", "works": "work",
    "thinks": "think", "runs": "run", "sits": "sit", "stands": "stand",
    "eats": "eat", "drinks": "drink", "sleeps": "sleep", "drives": "drive",
    "teaches": "teach", "studies": "study", "watches": "watch", "listens": "listen",

    # -ies -> -y and related forms
    "studies": "study", "tries": "try", "flies": "fly", "cries": "cry",
    "replies": "reply", "applies": "apply", "carries": "carry", "worries": "worry",
    "studied": "study", "tried": "try", "flew": "fly", "cried": "cry",

    # -es forms
    "changes": "change", "manages": "manage", "engages": "engage",
    "passes": "pass", "classes": "class", "masses": "mass",
    "watches": "watch", "matches": "match", "reaches": "reach",

    # irregular plurals
    "children": "child", "men": "man", "women": "woman", "teeth": "tooth",
    "feet": "foot", "mice": "mouse", "geese": "goose",
}


def _lemmatize_lower_word(word: str):
    """
    Lemmatize one lowercase word using the fallback strategy.
    """
    if word in COMMON_LEMMAS:
        return COMMON_LEMMAS[word]

    if NLTK_AVAILABLE and lemmatizer_nltk:
        # Try both verb and noun forms and keep the shorter lemma.
        lemma_v = lemmatizer_nltk.lemmatize(word, pos="v")
        lemma_n = lemmatizer_nltk.lemmatize(word, pos="n")
        return lemma_v if len(lemma_v) <= len(lemma_n) else lemma_n

    return word


def lemmatize_word(word: str):
    """
    Lemmatize a single word.
    """
    return _lemmatize_lower_word(word.lower())


def lemmatize_text(text: str) -> list[str]:
    """
    Lemmatize all words in a text and keep only alphabetic results.
    """
    lemmatized = []

    for word in text.split():
        lemma = _lemmatize_lower_word(word.lower())
        if lemma.isalpha():
            lemmatized.append(lemma)

    return lemmatized


def _normalize_stopwords(stopwords: set):
    """
    Normalize stopwords to lowercase strings for consistent comparison.
    """
    return {str(word).lower() for word in stopwords}


def simple_analyze(text: str, stopwords: set):
    """
    Simple fallback analyzer used when spaCy is unavailable.
    It performs basic cleaning, lemmatization, and frequency counting,
    but does not detect POS.
    """
    cleaned = text.strip()
    normalized_stopwords = _normalize_stopwords(stopwords)

    # Replace punctuation with spaces so words do not merge together.
    for punctuation in string.punctuation:
        cleaned = cleaned.replace(punctuation, " ")

    words = cleaned.split()
    words = [word for word in words if len(word) >= 3]
    words = [word for word in words if word.isalpha()]

    # Use fallback lemmatization instead of spaCy.
    words = [lemmatize_word(word) for word in words]
    words = [word for word in words if word not in normalized_stopwords]

    counter = Counter(words)

    df = pd.DataFrame(counter.items(), columns=["word", "frequency"])
    df["pos"] = None
    df = df[["word", "frequency", "pos"]]

    return df.sort_values(by="word", ascending=True).reset_index(drop=True)