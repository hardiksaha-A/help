"""Reads your PUBLIC Telegram channel and writes videos.json. No login, no token, no server."""
import json, os, re, sys, time, html, urllib.request, urllib.error

CHANNEL = os.environ.get("CHANNEL", "").strip().lstrip("@")
MAX_PAGES = 60  # ~20 posts per page

if not CHANNEL or CHANNEL == "your_channel_username":
    sys.exit("Set CHANNEL in .github/workflows/sync.yml to your public channel username.")
if not re.fullmatch(r"[A-Za-z0-9_]{4,32}", CHANNEL):
    sys.exit("CHANNEL must be 4-32 letters, numbers or underscores (no @, no link).")

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml",
    "Accept-Language": "en-US,en;q=0.9",
}

def fetch(before=None):
    before = int(before) if before else None
    url = f"https://t.me/s/{CHANNEL}" + (f"?before={before}" if before else "")
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=30) as r:
            print(f"GET {r.geturl()} -> HTTP {r.status}")
            return r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        sys.exit(f"Telegram answered HTTP {e.code} for {url}")
    except Exception as e:
        sys.exit(f"Could not reach {url}: {e}")

def clean(fragment):
    fragment = re.sub(r"<br\s*/?>", "\n", fragment)
    return html.unescape(re.sub(r"<[^>]+>", "", fragment))

def parse(page):
    ids, videos, unsupported = [], [], 0
    for b in re.split(r'(?=<div class="tgme_widget_message_wrap)', page):
        m = re.search(r'data-post="[^"/]+/(\d+)"', b)
        if not m:
            continue
        mid = int(m.group(1))
        ids.append(mid)
        if "message_media_not_supported" in b:
            unsupported += 1
        if "tgme_widget_message_video_player" not in b and "tgme_widget_message_roundvideo" not in b:
            continue
        t = re.search(r'<div class="tgme_widget_message_text[^"]*"[^>]*>(.*?)</div>', b, re.S)
        text = clean(t.group(1)) if t else ""
        tags = list(dict.fromkeys(re.findall(r"#(\w+)", text)))
        body = re.sub(r"#\w+", "", text)
        lines = [l.strip(" |-–:\t") for l in body.splitlines()]
        title = next((l for l in lines if l), f"Video {mid}")
        dur = re.search(r'tgme_widget_message_video_duration">([^<]+)<', b)
        th = re.search(r"tgme_widget_message_video_thumb[^>]*url\('([^']+)'\)", b)
        dt = re.search(r'<time[^>]*datetime="([^"]+)"', b)
        videos.append({"id": mid, "title": title[:140], "tags": tags,
                       "duration": dur.group(1) if dur else "",
                       "thumb": th.group(1) if th and th.group(1).startswith("https://") else "",
                       "date": dt.group(1) if dt else ""})
    return ids, videos, unsupported

found, seen, unsupported, before = {}, set(), 0, None
for _ in range(MAX_PAGES):
    page = fetch(before)
    if "tgme_widget_message" not in page:
        if seen:
            break  # no older posts: we reached the start of the channel
        t = re.search(r"<title>(.*?)</title>", page, re.S)
        print("Page title:", html.unescape(t.group(1)).strip() if t else "none")
        print("Page size:", len(page), "characters")
        sys.exit(f"No posts visible on t.me/s/{CHANNEL}. Is the channel public and does it have posts?")
    ids, vids, uns = parse(page)
    unsupported += uns
    seen.update(ids)
    for v in vids:
        found[v["id"]] = v
    if not ids or min(ids) <= 1:
        break
    before = min(ids)
    time.sleep(1)

print(f"Posts seen: {len(seen)} | playable videos: {len(found)} | 'media not supported' posts: {unsupported}")
if not found and unsupported:
    print("Telegram's web preview hides these videos (usually because they are large). Try a small video.")

videos = sorted(found.values(), key=lambda v: v["id"], reverse=True)
with open("videos.json", "w", encoding="utf-8") as f:
    json.dump({"channel": CHANNEL, "videos": videos}, f, ensure_ascii=False, indent=1)
print(f"Saved {len(videos)} videos from @{CHANNEL}")
