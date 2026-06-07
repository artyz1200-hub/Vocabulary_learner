from pathlib import Path

import pandas as pd


CEFR_ORDER = {"A1": 1, "A2": 2, "B1": 3, "B2": 4, "C1": 5, "C2": 6}


def load_cefr(path: str = "data/cefr_lists/ENGLISH_CERF_WORDS.csv"):
    """
    Load CEFR word levels from CSV and return a dictionary: word -> level.

    If a word appears more than once, the easiest level is kept.
    Multi-word expressions are excluded.
    """
    p = Path(path)
    if not p.exists():
        return {}

    df = pd.read_csv(p)

    # Normalize column names to handle small format differences.
    df.columns = df.columns.str.strip().str.lower()

    word_col = "headword" if "headword" in df.columns else "word"
    level_col = "cefr" if "cefr" in df.columns else "level"

    # Normalize values for consistent matching.
    df[word_col] = df[word_col].astype(str).str.strip().str.lower()
    df[level_col] = df[level_col].astype(str).str.strip().str.upper()

    # Keep only single words and valid CEFR levels.
    df = df[~df[word_col].str.contains(r"\s", regex=True)]
    df = df[df[level_col].isin(CEFR_ORDER)]

    # If duplicates exist, keep the easiest level.
    df = df.assign(_rank=df[level_col].map(CEFR_ORDER)).sort_values("_rank")
    df = df.drop_duplicates(subset=word_col, keep="first")

    return dict(zip(df[word_col], df[level_col]))