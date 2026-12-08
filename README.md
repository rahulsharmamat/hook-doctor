# Hook Doctor

**A Chrome extension that scores the first lines of your LinkedIn post while you write it.**

On LinkedIn, readers see two or three lines and then "…see more". Most decide right there. Hook Doctor shows you exactly what they'll see, gives it a score out of 100 against seven craft rules, and tells you the fix for every point you lose.

![Hook Doctor panel next to a post composer](docs/panel.png)
<sub>The panel scoring a draft. The page in the screenshot is the stand-in composer used by the end-to-end test, not linkedin.com.</sub>

## What it checks

| Check | Points | Passes when |
|-------|-------:|-------------|
| Fits the fold | 20 | The first three lines are under 140 characters, so mobile shows all of it |
| Short first line | 15 | 12 words or fewer before the first line break |
| Specific | 15 | There's a real number, amount or timeframe |
| Tension | 15 | A contrast, a mistake, a stake or a question opens a gap |
| Reader focus | 10 | It speaks to "you", or at least isn't all "I / my / me" |
| No weak opener | 15 | No "I'm thrilled to announce", "Hey everyone", "In today's fast-paced world"… |
| Clean | 10 | No buzzwords, hashtags, links, "comment YES" bait or emoji pile-ups in the hook |

80+ is **strong**, 60–79 **OK**, under 60 **weak**. Two overrides keep the grade honest: a hook with no specific detail and no tension is weak however few mistakes it makes, and a stock announcement opener is never strong.

**What the score is not:** a reach prediction. LinkedIn doesn't publish how its feed ranks posts, so no tool can promise views. This is the checklist a good editor runs, applied the same way every time.

## Install (2 minutes)

It isn't on the Chrome Web Store yet, so you load it yourself:

1. **Code → Download ZIP** on this page, and unzip it.
2. Open `chrome://extensions` and switch on **Developer mode** (top right).
3. Click **Load unpacked** and choose the unzipped `hook-doctor` folder.
4. Open LinkedIn, click **Start a post** and type. The panel appears bottom right.

Works in Chrome, Edge, Brave and other Chromium browsers. You can also click the toolbar icon and paste any post to score it, on any site.

<img src="docs/popup.png" alt="The toolbar popup scoring a pasted post" width="300">

## Privacy

Everything runs in your browser. Hook Doctor makes **no network requests**, stores nothing, and asks for no permissions beyond running on `www.linkedin.com`. It reads the post composer only while you type in it and ignores comment and message boxes. See [PRIVACY.md](PRIVACY.md).

## How it's built

```
manifest.json        Manifest V3, no permissions, content script on linkedin.com only
src/scorer.js        the scoring rules (pure function, runs in browser and Node)
src/render.js        builds the report with textContent only, never innerHTML
src/content.js       watches the composer, debounces input, shows the panel in a Shadow DOM
popup/               paste-and-score page for the toolbar button
test/                unit tests, parity tests and an end-to-end browser test
```

- **One scorer, two languages.** The rules started as a Python script in the [linkedin-hook-doctor Claude skill](https://github.com/rahulsharmamat/claude-skills-for-marketers/tree/main/skills/linkedin-hook-doctor). `test/parity.test.js` checks the JavaScript port gives identical scores on 15 shared fixtures, regenerated with `test/make_fixtures.py`, so the skill and the extension can't drift apart.
- **Loose by design.** LinkedIn changes its markup often. The extension treats any editable box inside a dialog as the composer, rather than depending on class names that break.
- **Isolated UI.** The panel lives in a Shadow DOM, so LinkedIn's styles can't break it and it can't break LinkedIn.

## Develop

```bash
npm test        # unit + parity tests (Node 18+, no dependencies)
npm run e2e     # loads the extension in Chromium against a stand-in composer (needs Playwright)
```

## Built by

[Rahul Sharma](https://github.com/rahulsharmamat), founder of [Instant Production](https://instantproduction.in) and co-founder & CMO of [Hireonix AI](https://hireonixai.com). Thirteen years writing for the feed, now building the tools I wish I'd had. Built with [Claude Code](https://claude.com/product/claude-code).

## Licence

[MIT](LICENSE)
