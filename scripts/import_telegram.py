import html
import json
import re
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path


CHANNEL = sys.argv[1] if len(sys.argv) > 1 else "Xorazm_ish"
OUTPUT = Path("jobs.json")
URL = f"https://t.me/s/{CHANNEL.lstrip('@')}"


def fetch_preview():
    request = urllib.request.Request(
        URL,
        headers={"User-Agent": "Mozilla/5.0"},
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.read().decode("utf-8", "replace")


def strip_tags(value):
    value = re.sub(r"<br\s*/?>", "\n", value, flags=re.I)
    value = re.sub(r"</?(b|strong|i|em|span|a|code)[^>]*>", "", value, flags=re.I)
    value = re.sub(r"<[^>]+>", "", value)
    return html.unescape(value).strip()


def infer_category(text):
    lowered = text.lower()
    rules = (
        ("Ta'lim", ("o'qituvchi", "o`qituvchi", "maktab", "o'quv", "pedagog")),
        ("Transport", ("haydovchi", "mashina", "logistika")),
        ("Servis", ("kassir", "admin", "stilist", "oshpaz", "sartarosh", "idish yuvuvchi", "tozalik")),
        ("Ulgurji", ("ombor", "sotuv", "sotuvchi", "mahsulot")),
    )
    for category, keywords in rules:
        if any(keyword in lowered for keyword in keywords):
            return category
    return "Do'kon"


def infer_location(text):
    lowered = text.lower()
    district_markers = (
        ("Gurlan", ("gurlan",)),
        ("Yangibozor", ("yangibozor",)),
        ("Pitnak", ("pitnak",)),
        ("Xazarasp", ("xazarasp", "hazarasp", "hazorasp")),
        ("Yangiariq", ("yangiariq",)),
        ("Shovot", ("shovot",)),
    )
    for location, markers in district_markers:
        if any(marker in lowered for marker in markers):
            return location
    for location in ("Urganch", "Xiva"):
        if location.lower() in lowered:
            return location
    if "xorazm" in lowered:
        return "Urganch"
    return "Shovot"


def infer_salary(text):
    match = re.search(
        r"(Oylik\s*:\s*)?(\d[\d.\s]*(?:-\s*\d[\d.\s]*)?\s*(?:so['`’]?m|sum))",
        text,
        re.I,
    )
    if match:
        salary = re.sub(r"\s+", " ", match.group(2)).strip()
        return salary
    return "Kelishiladi"


def is_job_post(text):
    lowered = text.lower()
    exclude_markers = (
        "#mulohaza",
        "bir hukmdordan",
        "maqola",
        "fikr",
        "maslahat",
        "vakansiyalari",
        "yakuniy natija",
    )
    if any(marker in lowered for marker in exclude_markers):
        return False

    include_markers = (
        "#ish",
        "vakansiya",
        "ish o'rinlari",
        "ishga taklif",
        "ishchi",
        "o'qituvchi",
        "haydovchi",
        "sotuvchi",
        "kassir",
        "admin",
        "operator",
        "ombor",
        "ofitsiant",
        "farmasevt",
        "undiruvchi",
        "tozalik",
    )
    return any(marker in lowered for marker in include_markers)


def parse_posts(markup):
    text_matches = re.findall(
        r'<div[^>]*class="[^"]*\btgme_widget_message_text\b[^"]*"[^>]*>(.*?)</div>',
        markup,
        re.I | re.S,
    )
    date_matches = re.findall(
        r'<time[^>]*datetime="([^"]+)"[^>]*>.*?<a[^>]*class="[^"]*tgme_widget_message_date[^"]*"[^>]*href="([^"]+)"',
        markup,
        re.I | re.S,
    )
    photo_matches = re.findall(
        r"tgme_widget_message_photo_wrap[^>]*style=\"[^\"]*background-image:url\('([^']+)'",
        markup,
        re.I,
    )

    posts = []
    for index, raw_text in enumerate(text_matches):
        text = strip_tags(raw_text)
        if not text or len(text) < 12 or not is_job_post(text):
            continue

        lines = [line.strip(" .") for line in text.splitlines() if line.strip()]
        title = "Ish o'rinlari"
        skip_prefixes = ("#ish", "ish", "talablar:", "ish vaqti:", "ish tartibi:", "manzil:", "mo'ljal:", "oylik:", "kunlik:", "tel:")
        for line in lines:
            cleaned = re.sub(r"^[#📢🔥✅•\-\d.)\s]+", "", line).strip()
            lowered = cleaned.lower()
            if not cleaned or cleaned.startswith("👉") or any(lowered.startswith(prefix) for prefix in skip_prefixes):
                continue
            title = cleaned
            break
        if len(title) > 72:
            title = title[:69].rstrip() + "..."

        date = date_matches[index][0] if index < len(date_matches) else ""
        link = date_matches[index][1] if index < len(date_matches) else f"https://t.me/{CHANNEL.lstrip('@')}"
        photo = photo_matches[index] if index < len(photo_matches) else ""

        posts.append(
            {
                "title": title or "Ish o'rinlari",
                "description": text[:500],
                "category": infer_category(text),
                "location": infer_location(text),
                "salary": infer_salary(text),
                "date": date,
                "link": link,
                "photo": photo,
            }
        )

    posts.reverse()
    shovot_locations = {"Shovot", "Gurlan", "Yangibozor", "Pitnak", "Xazarasp", "Yangiariq"}
    posts.sort(
        key=lambda post: (
            post["location"] not in shovot_locations,
            post["date"] == "",
            post["date"],
        ),
        reverse=False,
    )
    return posts[:40]


def main():
    try:
        markup = fetch_preview()
        posts = parse_posts(markup)
    except Exception as error:
        print(f"Telegram preview fetch failed: {error}", file=sys.stderr)
        posts = []

    payload = {
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "channel": CHANNEL,
        "posts": posts,
    }
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Imported {len(posts)} posts from @{CHANNEL}")


if __name__ == "__main__":
    main()
