"""Reads your PUBLIC Telegram channel and writes videos.json. No login, no token, no server."""
import json, os, re, sys, time, html, urllib.request

CHANNEL = os.environ.get("CHANNEL", "").strip().lstrip("@")
MAX_PAGES = 60  # ~20 posts per page

if not CHANNEL or CHANNEL == "your_channel_username":
    sys.exit("Set CHANNEL in .github/workflows/sync.yml to your public channel username.")

if not re.fullmatch(r"[A-Za-z0-9_]{4,32}", CHANNEL):
    sys.exit("CHANNEL must be 4-32 letters, numbers or underscores (no @, no link).")

def fetch(before=None):
    before = int(before) if before else None
    url = f"https://t.me/s/{CHANNEL}" + (f"?before={before}" if before else "")
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    return urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "replace")

def clean(fragment):
    fragment = re.sub(r"<br\s*/?>", "\n", fragment)
    return html.unescape(re.sub(r"<[^>]+>", "", fragment))

def parse(page):
    ids, videos = [], []
    for b in re.split(r'(?=<div class="tgme_widget_message_wrap)', page):
        m = re.search(r'data-post="[^"/]+/(\d+)"', b)
        if not m:
            continue
        mid = int(m.group(1))
        ids.append(mid)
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
    return ids, videos

found, before = {}, None
for page_no in range(MAX_PAGES):
    page = fetch(before)
    if "tgme_widget_message" not in page:
        sys.exit(f"Could not read t.me/s/{CHANNEL}. Make sure the channel is public.")
    ids, vids = parse(page)
    for v in vids:
        found[v["id"]] = v
    if not ids or min(ids) <= 1:
        break
    before = min(ids)
    time.sleep(1)

videos = sorted(found.values(), key=lambda v: v["id"], reverse=True)
out = {"channel": CHANNEL, "videos": videos}
with open("videos.json", "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=1)
print(f"Saved {len(videos)} videos from @{CHANNEL}")
