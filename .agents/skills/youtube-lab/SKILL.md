---
name: youtube-lab
description: Improve the user's animated explainer channel around Studio V3 episodes - pick proven topics, write and check title plus thumbnail as one unit, check the first 15 seconds, read a YouTube Studio retention CSV against the real scenes, find Shorts, write descriptions, answer comments, audit the channel. Use when the user invokes /youtube-lab or asks "đặt tiêu đề", "thumbnail", "hook", "vì sao người xem thoát", "cắt Shorts", "viết mô tả", "trả lời bình luận", "nên làm chủ đề gì", "rà kênh".
---

# /youtube-lab — grow the channel with Studio V3 data

Talk to the user in Vietnamese and keep it short. Titles, hooks, descriptions and on-screen text are written in English, each with a one-line Vietnamese meaning.

This skill advises. It never uploads, replies, renders, starts Factory jobs or edits episode files. A change to an existing draft goes to the user as text for **Factory → Yêu cầu sửa có chọn lọc**. The checks only read Studio data, so they are safe while a job runs.

```bash
node .agents/skills/youtube-lab/scripts/youtube.mjs episodes
```

An episode can be named by part of its ID. The Studio is this repository; use `--studio <folder>` for another copy.

## The channel

- Animated history, politics and technology for English speakers. Host with a white head, voice Ryan, no real person on camera.
- Every episode opens with `What—WHAT?!` and contains `Alright, let's cure that brain rot.` Both are locked. Improve what stands around them, never the lines themselves.
- Every number, quote and claim must already be in the verified ledger of the episode (`factory/evidence.json`). If it is not there, write the line without it. An allegation stays an allegation in the title and thumbnail too.
- On deaths and disasters use a sober title and no joke.

## Choose the mode

The user may name the mode first, as in `/youtube-lab package battleship`: `topic`, `package`, `opening`, `retention`, `shorts`, `description`, `comments`, `audit`. With no mode and no clear request, show these eight with one line each in Vietnamese and ask which one.

| The user wants | Do |
|---|---|
| a topic | [Topic](#topic) |
| a title or thumbnail | [Package](#package) |
| a stronger opening | [Opening](#opening) |
| to know why viewers leave | [Retention](#retention) |
| Shorts | [Shorts](#shorts) |
| a description | [Description](#description) |
| comment replies | [Comments](#comments) |
| "what should I fix?" | [Audit](#audit) |

If the request fits several, do the one closest to the viewer's click first: package, then opening, then retention.

### Topic

Run `youtube.mjs outliers`. It compares each video with the middle of its own channel, so a big channel does not win by size. If the figures are older than a week, ask the user to press “Cập nhật” in Studio → Đề tài → Video bùng nổ. That page shows the strongest ones of the last 30 days as cards.

Give three topics. For each one: the video that suggests it and its multiple, the question it answers, the episode this channel could make from it without copying title, joke or artwork, and which existing characters and backgrounds fit. A multiple shows that a video did well. It does not show why. Say so once.

### Package

1. Run `youtube.mjs package <episode>` and **open the image it prints**. Judge the small copy: can you read the text and name the subject? If not, that is the first fix.
2. Write ten titles from [hooks.md](references/hooks.md), at least four different shapes. Drop any that the episode does not take up, and any that states one of its theories as a fact.
3. Check the best ones with `--title "…" --thumb "…"`. Keep three pairs.
4. For each pair give: title, thumbnail words (three, at most four), and a brief of one line each for face, single large object, and empty area behind the words. The thumbnail adds what the title leaves out, such as the consequence or the contradiction.

The current thumbnail is a frame cut from the video, so its text is scene-title size. Say this when it is unreadable, and give the brief as an image to draw. Do not claim that length, numbers or a question raise views: on the 75 reference videos of 2026-12-22 none of these had a clear link with the multiple.

### Opening

Run `youtube.mjs hook <episode>`. The viewer clicked because of the title, so within 15 seconds they need three things: the subject they clicked on, a question they cannot answer yet, and a sign that clues are coming.

- Subject or question later than 15 seconds: move it before the signature line. Offer two rewritten openings, each no longer than the current one.
- The first real sentence after `What—WHAT?!` should be the contradiction itself, not background.
- A pause of 0.8 seconds or more is a finding only if it does not serve a joke. Ask the user to listen before changing it.
- New episodes stay open. The last scene returns to the question of the opening: what the evidence settles, then one open question to the viewer. A theory (`script.story.theories`) is always named as one. Scripts without theories answer the question instead.

### Retention

The user exports it: YouTube Studio → video → Analytics → Engagement → audience retention → download. Then run `youtube.mjs retention <episode> <file.csv>`.

Name **one** leak, the scene, what was said and shown there, and one change. Read them in this order:

1. The first 30 seconds lose more than the user's other episodes: fix the opening.
2. A cliff: something at that moment failed. Look at the still of that scene and the words. Typical causes are a change of subject without a link, a list of figures, or an answer given too early.
3. A steady loss with no cliff: the middle is too long. Cut a group, do not rewrite it.

If the curve is healthy but views are low, the problem is the package. Compare only with this channel's own videos of similar length. With few views the curve is noise, so say that instead of reading it.

### Shorts

Run `youtube.mjs shorts <episode>`. It lists parts of 20–55 seconds that start and end with a complete narration group. Keep a part only if it makes sense to someone who never saw the episode, turns on a "but", and ends on a finished line.

For each one give: timecodes, a **new** first line, on-screen words for the first two seconds that differ from the spoken line, and what a vertical crop would lose. Say plainly that Studio V3 renders 16:9 only, so a Short needs a separate vertical version.

### Description

Factory already writes chapters and sources. Improve the rest:

- The first two lines show before "...more". Put the question and what the viewer will understand there, in words people search for.
- Then sources and chapters, unchanged.
- Write the three searches this video should answer. If the title and first two lines do not contain those words, fix the title first.
- Up to 15 tags, only for spellings and names. They matter little. Do not sell them as growth.

### Comments

Sort first and give the counts: **questions**, **corrections**, **praise**, **bait**.

- Corrections come first on a factual channel. Check the claim against the episode ledger. If the viewer is right, say so, thank them and propose a pinned correction. If it cannot be checked, say that. Never argue from memory.
- Questions: answer in the first sentence, under 30 words. Repeated questions are the next topics, so list them.
- Praise: a few replies that mention something specific. Bait: no reply.
- Name one comment to pin: the question most viewers share.

### Audit

Look in this order and stop at the first serious problem: thumbnails at phone size, the titles read as one list, the first 15 seconds of the newest three, the upload rhythm, retention if the user has it.

End with **one fix** for this week, up to three things that work and must stay, and one thing not to do yet. No list of twenty problems.

## Before handing over

- Each claim about the video points to a scene, a time or a source.
- No invented figures, no promise about views, no numeric score.
- End with one question: use it, or change it?

Method adapted from an MIT-licensed project; see [NOTICE.md](NOTICE.md).
