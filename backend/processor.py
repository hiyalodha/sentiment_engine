import time
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
from textblob import TextBlob
import spacy

nlp = spacy.load("en_core_web_sm")
vader = SentimentIntensityAnalyzer()

# Extended emotion lexicon for better detection
EMOTION_LEXICON = {
    "joy":      ["happy", "love", "great", "amazing", "wonderful", "fantastic", "excellent", "brilliant", "perfect", "delighted", "thrilled", "glad"],
    "anger":    ["angry", "hate", "terrible", "awful", "horrible", "disgusting", "furious", "outraged", "bad", "worst", "waste", "broken", "useless"],
    "sadness":  ["sad", "disappointing", "unfortunate", "poor", "regret", "upset", "unhappy", "lonely", "depressing", "let down", "failed"],
    "surprise": ["wow", "unbelievable", "unexpected", "shocking", "incredible", "astonishing", "!"],
    "trust":    ["reliable", "trustworthy", "honest", "secure", "safe", "consistent", "dependable", "professional", "quality"],
}

ASPECT_MAP = {
    "quality":  ["quality", "build", "material", "durable", "sturdy", "made", "construction"],
    "price":    ["price", "cost", "expensive", "cheap", "affordable", "value", "worth", "money"],
    "service":  ["service", "staff", "support", "customer", "help", "response", "team"],
    "delivery": ["delivery", "shipping", "arrived", "package", "fast", "slow", "late", "quick"],
    "design":   ["design", "look", "beautiful", "ugly", "style", "appearance", "color", "aesthetic"],
}


def analyze_intelligence(text: str):
    start = time.perf_counter()

    # — Core Sentiment (VADER) —
    vader_scores = vader.polarity_scores(text)
    compound = vader_scores["compound"]

    if compound >= 0.05:
        sentiment_label = "Positive"
    elif compound <= -0.05:
        sentiment_label = "Negative"
    else:
        sentiment_label = "Neutral"

    # — Subjectivity (TextBlob) —
    blob = TextBlob(text)
    polarity = blob.sentiment.polarity
    subjectivity = "Subjective" if blob.sentiment.subjectivity > 0.5 else "Objective"

    # — Emotion Detection (lexicon-based scoring) —
    text_lower = text.lower()
    words = text_lower.split()
    emotion_scores = {e: 0 for e in EMOTION_LEXICON}
    for emotion, keywords in EMOTION_LEXICON.items():
        hits = sum(1 for kw in keywords if kw in text_lower)
        emotion_scores[emotion] = min(hits * 25, 100)

    # Boost joy/sadness from polarity if lexicon hits are low
    if emotion_scores["joy"] == 0 and polarity > 0.2:
        emotion_scores["joy"] = int(polarity * 80)
    if emotion_scores["sadness"] == 0 and polarity < -0.2:
        emotion_scores["sadness"] = int(abs(polarity) * 70)
    if "!" in text and emotion_scores["surprise"] == 0:
        emotion_scores["surprise"] = 30

    emotions = [{"subject": k.capitalize(), "A": v} for k, v in emotion_scores.items()]

    # — Aspect-Based Sentiment —
    aspects = []
    for aspect, keywords in ASPECT_MAP.items():
        if any(kw in text_lower for kw in keywords):
            # Find the nearest sentiment around the keyword
            snippet_polarity = 0
            for kw in keywords:
                idx = text_lower.find(kw)
                if idx != -1:
                    snippet = text[max(0, idx - 40): idx + 40]
                    snippet_polarity = TextBlob(snippet).sentiment.polarity
                    break
            aspects.append({
                "term": aspect,
                "sentiment": "Positive" if snippet_polarity >= 0 else "Negative"
            })

    # — Key Signals (impactful individual words) —
    signals = []
    for word in set(words):
        if len(word) < 3:
            continue
        score = vader.polarity_scores(word)["compound"]
        if abs(score) >= 0.3:
            signals.append({"word": word, "impact": round(score, 3)})
    signals = sorted(signals, key=lambda x: abs(x["impact"]), reverse=True)[:5]

    # — Latency —
    latency_ms = (time.perf_counter() - start) * 1000

    return {
        "sentiment": sentiment_label,
        "confidence": round(abs(compound), 4),
        "subjectivity": subjectivity,
        "emotions": emotions,
        "aspects": aspects,
        "signals": signals,
        "latency": f"{latency_ms:.2f} ms",
        "raw_scores": [
            {"name": "Pos", "value": round(vader_scores["pos"] * 100, 1)},
            {"name": "Neu", "value": round(vader_scores["neu"] * 100, 1)},
            {"name": "Neg", "value": round(vader_scores["neg"] * 100, 1)},
        ],
        "compound": round(compound, 4),
    }