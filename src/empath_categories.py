from pathlib import Path

NORMALIZATION_MAP = {
    "political": "politics",
    "governmental": "government",
    "democratic": "democracy",
    "economic": "economy",
    "financial": "finance",
    "commercial": "commerce",
    "industrial": "industry",
    "scientific": "science",
    "biological": "biology",
    "technological": "technology",
    "cultural": "culture",
    "educational": "education",
    "historical": "history",
    "environmental": "environment",
    "winner": "win",
    "loser": "lose",
    "worker": "work",
    "player": "play",
    "medical": "medicine",
    "legal": "law",
}


def normalize_word(word):
    """Normalize a word before category lookup."""
    if not isinstance(word, str):
        return ""
    word = word.strip().lower()
    return NORMALIZATION_MAP.get(word, word)


def simple_stem(word):
    """Return a very simple stem-like form."""
    if not isinstance(word, str):
        return ""

    word = normalize_word(word)

    suffixes = ["ing", "ed", "es", "s", "er", "al", "ic", "ly"]
    for suffix in suffixes:
        if word.endswith(suffix) and len(word) > len(suffix) + 2:
            return word[:-len(suffix)]

    return word


def are_words_similar(word, candidate):
    """Check whether two words are close enough by simple string rules."""
    word = normalize_word(word)
    candidate = normalize_word(candidate)

    if not word or not candidate:
        return False

    if abs(len(word) - len(candidate)) > 4:
        return False

    if word == candidate:
        return True

    word_stem = simple_stem(word)
    candidate_stem = simple_stem(candidate)

    if word_stem == candidate_stem:
        return True

    if len(word_stem) >= 5 and candidate_stem.startswith(word_stem[:5]):
        return True

    if len(candidate_stem) >= 5 and word_stem.startswith(candidate_stem[:5]):
        return True

    if len(word_stem) >= 5 and word_stem in candidate_stem:
        return True

    if len(candidate_stem) >= 5 and candidate_stem in word_stem:
        return True

    return False 


#MAIN MAIN MAIN MAIN MAIN MAIN 
def load_empath_categories():
    """
    Load Empath categories from a local TSV file.
    Each line in the file: category_name\tword1\tword2...
    """
    #Define the path to the lexical resource
    categories_path = Path(__file__).parent.parent / "data" / "categories" / "categories.tsv"

    if not categories_path.exists():
        print(f"Warning: Categories file not found at {categories_path}")
        return {}

    categories = {}

    with open(categories_path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue

            #first part is the category name, others are words
            parts = line.split("\t")
            if len(parts) < 2:
                continue

            category_name = parts[0].lower()
            words = set() # Use a set for faster lookup and uniqueness

            for word in parts[1:]:
                clean_word = word.strip().lower()
                if clean_word:
                    words.add(clean_word)

            if words:
                categories[category_name] = words

    return categories


def build_word_to_categories(categories):
    """Build reverse mapping: word - list of categories."""
    word_to_categories = {}

    for category, words in categories.items():
        for word in words:
            if word not in word_to_categories:
                word_to_categories[word] = []
            word_to_categories[word].append(category)

    return word_to_categories


def find_closest_empath_category_simple(word, categories, max_words_per_category=8):
    """Find a close Empath category using simple word-form similarity."""
    word = normalize_word(word)

    if not word or not categories:
        return None
    
    # We check the category name itself + the first few words from that category.
    for category_name, category_words in categories.items():
        words_to_check = [category_name] + list(category_words)[:max_words_per_category]

        # to see if our word is 'close enough' to this category.
        for candidate_word in words_to_check:
            if are_words_similar(word, candidate_word):
                return category_name

    return None


def add_categories_to_dataframe(df, word_to_categories_map, categories=None):
    """Add categories with direct match, verb fallback, and simple string fallback."""
    df = df.copy()
    category_values = []

    for _, row in df.iterrows():
        word = normalize_word(row["word"])
        pos = row.get("pos")

        direct_categories = word_to_categories_map.get(word)

        if direct_categories:
            category = ", ".join(sorted(direct_categories))

        elif pos == "VERB":
            category = "verb"

        else:
            fallback_category = None

            if categories:
                fallback_category = find_closest_empath_category_simple(word, categories)

            if fallback_category:
                category = fallback_category
            else:
                category = "—"

        category_values.append(category)

    df["category"] = category_values

    return df