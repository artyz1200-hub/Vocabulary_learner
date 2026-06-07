import json
import re
from pathlib import Path

try:
    from nltk.corpus import wordnet as wn
    WORDNET_AVAILABLE = True
except Exception:
    WORDNET_AVAILABLE = False


def load_webster_dict():
    """
    Load the local Webster dictionary from JSON.
    Returns an empty dictionary if the file is missing or unreadable.
    """
    dict_path = Path(__file__).parent.parent / "data" / "meaning" / "dictionary.json"

    if not dict_path.exists():
        print(f"Warning: Webster dictionary not found at {dict_path}")
        return {}

    try:
        with open(dict_path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception as exc:
        print(f"Error loading Webster dictionary: {exc}")
        return {}


WEBSTER_DICT = load_webster_dict()


def _compact_definition(text: str, limit: int | None = None):
    """
    Clean raw dictionary definitions and keep only the main meaning.
    This is a data-cleaning helper, not a UI formatter.
    """
    if not isinstance(text, str):
        return ""

    cleaned = text.strip()
    if not cleaned:
        return ""

    # Remove bracketed notes and extra whitespace.
    cleaned = re.sub(r"\[[^\]]*\]", "", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()

    # Remove leading numbering like "1. ..."
    cleaned = re.sub(r"^\d+\.\s*", "", cleaned)

    # Keep only the first numbered section if several are present.
    cleaned = re.split(r"\s+\d+\.\s+", cleaned, maxsplit=1)[0].strip()

    # Remove quoted continuation and extra reference-like tails.
    cleaned = cleaned.split('"', 1)[0].strip()
    cleaned = re.sub(r"\b[A-Z][a-z]*\.\s*[A-Z][a-z]*\.$", "", cleaned).strip()

    # Keep only the main meaning.
    cleaned = cleaned.split(";", 1)[0].strip()
    cleaned = re.split(r"(?<=[a-z0-9])\.\s+", cleaned, maxsplit=1)[0].strip()
    cleaned = cleaned.rstrip(" .;:,")

    if isinstance(limit, int) and limit > 0 and len(cleaned) > limit:
        return cleaned[:limit].rstrip() + "..."

    return cleaned


def get_wordnet_meaning(word: str, pos_tag: str | None = None):
    """
    Try to get a meaning from WordNet.
    Uses POS mapping from spaCy tags when available.
    """
    if not WORDNET_AVAILABLE:
        return None

    try:
        pos_map = {"NOUN": "n", "VERB": "v", "ADJ": "a", "ADV": "r"}
        wn_pos = pos_map.get(pos_tag)

        # Use POS-restricted search when possible, then fall back to general search.
        synsets = wn.synsets(word.lower(), pos=wn_pos) if wn_pos else wn.synsets(word.lower())
        if not synsets:
            synsets = wn.synsets(word.lower())

    except AssertionError:
        return None

    if synsets:
        return _compact_definition(synsets[0].definition())

    return None


def get_webster_meaning(word: str) :
    """
    Try to get a meaning from the local Webster dictionary.
    """
    raw = WEBSTER_DICT.get(word.lower())
    if not raw:
        return None

    compact = _compact_definition(raw)
    return compact if compact else None


def get_meaning(word: str, pos_tag: str | None = None):
    """
    Get a word meaning using WordNet first and Webster as fallback.
    """
    meaning = get_wordnet_meaning(word, pos_tag=pos_tag)
    if meaning:
        return meaning

    meaning = get_webster_meaning(word)
    if meaning:
        return meaning

    return "Definition not found"