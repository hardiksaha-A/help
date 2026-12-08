# Exam videos site (no server)

1. Create a **public** GitHub repo and upload everything in this folder (keep the `.github` folder).
2. Open `.github/workflows/sync.yml` and set `CHANNEL` to your public channel username (no @).
3. Repo **Settings > Pages**: Source = "Deploy from a branch", branch `main`, folder `/ (root)`.
4. Repo **Actions** tab > "Sync Telegram videos" > **Run workflow**. It then runs every 15 minutes by itself.
5. Open your Pages link. Done.

## Posting videos
Post videos in your channel **as video** (not as file) with a caption:

    #SSC #Maths | Percentage Lecture 1

First hashtag(s) pick the exam: #JEE #NEET #UPSC #SSC #Banking #Railways #Defence #Teaching #StatePSC #GS
Other hashtags become subject filters. Text after `|` is the title.

## Security checklist
- Turn on two-factor authentication on your GitHub account.
- Never put a bot token, password or API key in this repo.
- Only you should have write access to the repo (Settings > Collaborators).
- The page has a Content-Security-Policy in `index.html`. If you later add an ad network, its domains must be added there.
