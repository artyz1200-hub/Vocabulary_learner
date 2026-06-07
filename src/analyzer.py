from collections import Counter
from pathlib import Path

import pandas as pd

# Cache the loaded spaCy model so it is initialized only once.
_SPACY_NLP = None

# Auxiliary verbs are excluded from the final infinitive verb list.
_AUXILIARY_VERBS = {"be", "have", "do"}


def load_stopwords(path: str = "data/stopwords/stopwords.txt"):
    """
    Load stopwords from a text file.
    Each line should contain one stopword.
    """
    p = Path(path)
    if not p.exists():
        return set()

    return {
        line.strip().lower()
        for line in p.read_text(encoding="utf-8").splitlines()
        if line.strip()
    }


def _normalize_stopwords(stopwords: set):
    """
    Normalize stopwords to lowercase strings for consistent comparison.
    """
    return {str(word).lower() for word in stopwords}


def _get_spacy_nlp():
    """
    Load the spaCy English model once and reuse it across the app.
    Raise a clear error if spaCy or the model is missing.
    """
    global _SPACY_NLP
    if _SPACY_NLP is not None:
        return _SPACY_NLP

    try:
        import spacy
    except Exception as exc:
        raise RuntimeError(
            "spaCy is not installed. Install it with: python -m pip install spacy"
        ) from exc

    try:
        _SPACY_NLP = spacy.load("en_core_web_sm")
    except OSError as exc:
        raise RuntimeError(
            "Model 'en_core_web_sm' not found. Install it with: python -m spacy download en_core_web_sm"
        ) from exc

    return _SPACY_NLP


def spacy_analyze(text: str, stopwords: set):
    """
    Core NLP pipeline: Lemmatization, noise removal, frequency counting, 
    and Part-of-Speech (POS) analysis using spaCy.
    """

    if not text or not text.strip():
        return pd.DataFrame(columns=["word", "frequency", "pos"])
    
    # We disable NER (Named Entity Recognition) to improve performance.
    nlp = _get_spacy_nlp()
    doc = nlp(text, disable=["ner"])

    normalized_stopwords = _normalize_stopwords(stopwords)
    lemmas: list[str] = []
    
    pos_counts: dict[str, Counter] = {}

    for token in doc:
        # Convert word to its base form (lemma) and lowercase
        lemma = token.lemma_.lower().strip()

        #clean and filter out short words, non-alphabetic tokens, and stopwords.
        if not lemma.isalpha():
            continue
        if len(lemma) < 3:
            continue
        if lemma in normalized_stopwords:
            continue

        lemmas.append(lemma)
        
        #POS
        # We record every POS tag associated with this lemma to find the most common one later.
        if lemma not in pos_counts:
            pos_counts[lemma] = Counter()
        pos_counts[lemma][token.pos_] += 1

    #Frequency analysis
    frequency_counter = Counter(lemmas)
    rows = []
    
    for lemma, freq in frequency_counter.items():
        dominant_pos = None
        
        # Pick the most frequent Part-of-Speech tag 
        # This improves definition accuracy in WordNet
        if lemma in pos_counts:
            most_common = pos_counts[lemma].most_common(1)
            if most_common:
                dominant_pos = most_common[0][0]
        
        rows.append({"word": lemma, "frequency": freq, "pos": dominant_pos})

    df = pd.DataFrame(rows, columns=["word", "frequency", "pos"])
    return df.sort_values(by="word", ascending=True).reset_index(drop=True)

def build_word_pos_map_from_df(df: pd.DataFrame):
    """
    Build a dictionary: word -> POS.
    Useful for quick lookup when requesting meanings from WordNet.
    """
    if df is None or len(df) == 0 or "pos" not in df.columns:
        return {}

    pos_map: dict[str, str] = {}
    for _, row in df.iterrows():
        word = row.get("word")
        pos = row.get("pos")
        if isinstance(word, str) and isinstance(pos, str) and pos:
            pos_map[word] = pos

    return pos_map


def extract_unique_verbs_from_df(df: pd.DataFrame):
    """
    Extract unique lexical verbs from the DataFrame
    and return them in infinitive form: "to + verb".
    """
    if df is None or len(df) == 0 or "pos" not in df.columns:
        return []

    verbs: list[str] = []
    seen = set()
    for _, row in df.iterrows():
        word = row.get("word")
        pos = row.get("pos")

        # This ensures we only study meaningful lexical verbs.
        if pos != "VERB" or not isinstance(word, str):
            continue
        if word in _AUXILIARY_VERBS:
            continue
        
        #add to
        infinitive = f"to {word}"

        #prevents duplicate cards when exporting to Anki
        if infinitive not in seen:
            seen.add(infinitive)
            verbs.append(infinitive)

    return verbs


def filter_by_level(df: pd.DataFrame, level: str, include_above_level: bool = False):
    """
    Filter the DataFrame by CEFR level.

    Modes:
    - only the selected level
    - selected level and all higher levels
    """
    if df is None or len(df) == 0:
        return df

    if not include_above_level:
        return df[df["cefr"] == level].reset_index(drop=True)

    level_order = ["A1", "A2", "B1", "B2", "C1", "C2"]
    if level not in level_order:
        return df[df["cefr"] == level].reset_index(drop=True)

    # If 'include_above_level' is True, we calculate the index of the selected level
    selected_index = level_order.index(level)
    allowed_levels = set(level_order[selected_index:])
    return df[df["cefr"].isin(allowed_levels)].reset_index(drop=True)


