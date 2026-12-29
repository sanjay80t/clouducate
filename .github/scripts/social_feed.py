"""Collects new YouTube videos and Instagram posts into assets/social-feed.json. Run from the published site's root.
YouTube needs no key. Instagram needs the IG_TOKEN secret (a professional account's access token).
A source that fails keeps what it had last time."""
import json, os, re, sys, time, urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

CHANNEL = "UC4rOnXcnL18TZE-3Ywd97-g"  # youtube.com/@clouducate
FEED = Path("assets/social-feed.json")
THUMBS = Path("assets/feed")
KEEP = 20


def get(url):
    for attempt in range(4):  # YouTube's feed address fails now and then
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "site-feed"}), timeout=30) as r:
                return r.read()
        except OSError:
            if attempt == 3:
                raise
            time.sleep(5 * (attempt + 1))


def thumb(name, url):
    f = THUMBS / name
    if not f.exists():
        THUMBS.mkdir(parents=True, exist_ok=True)
        f.write_bytes(get(url))
    return "/" + f.as_posix()


def youtube():
    ns = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
    out = []
    for entry in ET.fromstring(get("https://www.youtube.com/feeds/videos.xml?channel_id=" + CHANNEL)).findall("a:entry", ns)[:KEEP]:
        vid = entry.findtext("yt:videoId", namespaces=ns)
        assert re.fullmatch(r"[\w-]{11}", vid)
        out.append({"kind": "YouTube", "title": entry.findtext("a:title", namespaces=ns), "date": entry.findtext("a:published", namespaces=ns),
                    "link": "https://www.youtube.com/watch?v=" + vid, "img": thumb(f"yt-{vid}.jpg", f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg")})
    return out


def instagram():
    token = os.environ.get("IG_TOKEN")
    if not token:
        return None
    data = json.loads(get("https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp"
                          f"&limit={KEEP}&access_token={token}"))["data"]
    out = []
    for m in data:
        picture = m.get("thumbnail_url") or m.get("media_url")
        if not picture:
            continue
        title = (m.get("caption") or "Instagram post").split("\n")[0][:90]
        out.append({"kind": "Instagram", "title": title, "date": m["timestamp"], "link": m["permalink"],
                    "img": thumb(f"ig-{int(m['id'])}.jpg", picture)})
    return out


old = json.loads(FEED.read_text(encoding="utf-8")) if FEED.exists() else []
items, failed = [], False
for kind, source in (("YouTube", youtube), ("Instagram", instagram)):
    try:
        found = source()
    except Exception as error:  # the message could contain the token, so only its type is shown
        print(f"{kind} failed: {type(error).__name__}")
        found, failed = None, True
    items += found if found is not None else [i for i in old if i["kind"] == kind]
items.sort(key=lambda i: i["date"], reverse=True)
FEED.write_text(json.dumps(items, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
print(len(items), "items")
sys.exit(failed)
