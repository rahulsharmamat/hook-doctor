/*
 * Hook Doctor scorer: grades the opening of a LinkedIn post, the part readers
 * see before "...see more". A JavaScript port of the linkedin-hook-doctor skill
 * in rahulsharmamat/claude-skills-for-marketers (scripts/hook.py); the two are
 * kept in step by test/parity.test.js.
 *
 * The score is a checklist of craft rules, not a prediction of reach.
 * Runs in the browser (content script, popup) and in Node (tests). No dependencies.
 */
(function (root) {
  "use strict";

  // LinkedIn cuts the feed preview after roughly this many characters or three
  // lines. Mobile shows less than desktop, so we score against mobile.
  const FOLD_CHARS_MOBILE = 140;
  const FOLD_CHARS_DESKTOP = 210;
  const FOLD_LINES = 3;
  const IDEAL_FIRST_LINE_WORDS = 12;

  const WEAK_OPENERS = [
    /i('m| am) (so )?(excited|thrilled|delighted|happy|proud|humbled|honou?red)/,
    /(excited|thrilled|delighted|happy|proud|humbled) to (share|announce)/,
    /i('m| am) pleased to/,
    /hey (everyone|all|folks|linkedin)/,
    /hello (everyone|all|linkedin|connections)/,
    /in today'?s (fast[- ]paced|ever[- ]changing|digital|competitive)/,
    /did you know/,
    /as (we all know|you all know|many of you know)/,
    /it'?s been a while/,
    /quick (update|announcement)/,
    /agree\??$/,
  ];
  const BUZZWORDS = [
    "game-changer", "game changer", "synergy", "synergies", "leverage", "revolutionize",
    "revolutionise", "unlock", "delve", "paradigm", "disrupt", "disruptive", "cutting-edge",
    "next-level", "seamless", "holistic", "thought leader", "rockstar", "ninja",
    "groundbreaking", "transformative", "elevate", "supercharge",
  ];
  const TENSION_WORDS = [
    "but", "instead", "stop", "stopped", "wrong", "mistake", "nobody", "no one", "never",
    "why", "failed", "fired", "quit", "lost", "unpopular", "truth", "myth", "secret",
    "almost", "regret", "nobody tells", "worst",
  ];
  const CTA_BAIT = [/comment (yes|below|\w+) (if|and|to)/, /like (this|if)/, /repost (this|if)/, /tag (someone|a friend)/];

  const WORD_RE = /[A-Za-z0-9'’-]+/g;
  const NUMBER_RE = /(?<![A-Za-z])(\d[\d,.]*\s*(%|x|k|m|cr|lakh|hrs?|hours?|days?|weeks?|months?|years?|yrs?)?|₹\s?\d|\$\s?\d)/i;
  const HASHTAG_RE = /(?<![\p{L}\p{N}_])#[\p{L}\p{N}_]+/u;
  const LINK_RE = /https?:\/\/\S+|www\.\S+/i;
  const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu;
  const YOU_RE = /(?<![a-z])(you|your|you're|you’re)(?![a-z])/;
  const I_RE = /(?<![a-z])(i|i'm|i’m|my|me)(?![a-z])/g;

  function escapeRe(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function hasPhrase(text, phrases) {
    const low = text.toLowerCase();
    return phrases.filter((p) => new RegExp("(?<![a-z])" + escapeRe(p) + "(?![a-z])").test(low));
  }

  // Python's str.strip() and splitlines(), close enough for post text.
  function opening(post) {
    return post.trim().split(/\r\n|\r|\n/).slice(0, FOLD_LINES).map((l) => l.trim()).join("\n");
  }

  function extractHook(post) {
    return opening(post).slice(0, FOLD_CHARS_DESKTOP).trimEnd();
  }

  function check(name, points, maxPoints, note) {
    return { name, points, max_points: maxPoints, note };
  }

  function scoreHook(post) {
    if (!post || !post.trim()) throw new Error("post is empty");
    const hook = extractHook(post);
    const firstLine = hook.split("\n")[0];
    const firstWords = firstLine.match(WORD_RE) || [];
    const lowHook = hook.toLowerCase();
    const checks = [];
    const fixes = [];

    // 1. Fits above the fold on mobile (20). Measure the uncut opening.
    const n = [...opening(post)].length;
    if (n <= FOLD_CHARS_MOBILE) {
      checks.push(check("fits the fold", 20, 20, `${n} characters, fully visible on mobile`));
    } else if (n <= FOLD_CHARS_DESKTOP) {
      checks.push(check("fits the fold", 10, 20, `${n} characters: visible on desktop, cut on mobile`));
      fixes.push(`Trim the opening to under ${FOLD_CHARS_MOBILE} characters so mobile readers see all of it.`);
    } else {
      checks.push(check("fits the fold", 0, 20, `${n} characters: the hook is cut off on every screen`));
      fixes.push("Put the point in the first line. Right now LinkedIn hides it behind 'see more'.");
    }

    // 2. Short first line (15)
    const wc = firstWords.length;
    if (wc === 0) {
      checks.push(check("short first line", 0, 15, "first line has no words"));
    } else if (wc <= IDEAL_FIRST_LINE_WORDS) {
      checks.push(check("short first line", 15, 15, `${wc} words`));
    } else if (wc <= 20) {
      checks.push(check("short first line", 8, 15, `${wc} words`));
      fixes.push(`Cut the first line to ${IDEAL_FIRST_LINE_WORDS} words or fewer, then break the line.`);
    } else {
      checks.push(check("short first line", 0, 15, `${wc} words in one line`));
      fixes.push("Split the first sentence. One short line, then a line break, reads faster in the feed.");
    }

    // 3. Specific (15)
    if (NUMBER_RE.test(hook)) {
      checks.push(check("specific", 15, 15, "has a number, amount or timeframe"));
    } else {
      checks.push(check("specific", 0, 15, "no number, amount or timeframe"));
      fixes.push("Add one concrete detail: a number, a time span or an amount (only if it's true).");
    }

    // 4. Tension or curiosity (15)
    const tension = hasPhrase(hook, TENSION_WORDS);
    if (tension.length || hook.includes("?")) {
      const why = tension.length ? tension.slice(0, 3).join(", ") : "a question";
      checks.push(check("tension", 15, 15, `creates a gap: ${why}`));
    } else {
      checks.push(check("tension", 0, 15, "states a fact with nothing at stake"));
      fixes.push("Open a gap the reader wants closed: a contrast ('but'), a mistake, or a question.");
    }

    // 5. Reader focus (10)
    const iCount = (lowHook.match(I_RE) || []).length;
    if (YOU_RE.test(lowHook)) {
      checks.push(check("reader focus", 10, 10, "speaks to the reader"));
    } else if (iCount <= 1) {
      checks.push(check("reader focus", 6, 10, "neutral voice"));
    } else {
      checks.push(check("reader focus", 3, 10, `'I/my/me' ${iCount} times, no 'you'`));
      fixes.push("Make the reader the subject: what does this story mean for them?");
    }

    // 6. No weak opener (15)
    if (WEAK_OPENERS.some((re) => re.test(lowHook))) {
      checks.push(check("no weak opener", 0, 15, "opens with a phrase people scroll past"));
      fixes.push("Drop the announcement opener. Lead with the result or the surprise, then say what happened.");
    } else {
      checks.push(check("no weak opener", 15, 15, "no stock opener"));
    }

    // 7. Clean (10)
    const problems = [];
    const buzz = hasPhrase(hook, BUZZWORDS);
    if (buzz.length) {
      problems.push("buzzwords: " + buzz.slice(0, 3).join(", "));
      fixes.push("Swap buzzwords for plain words: say what actually changed.");
    }
    if (HASHTAG_RE.test(hook)) {
      problems.push("hashtags");
      fixes.push("Move hashtags to the end of the post.");
    }
    if (LINK_RE.test(hook)) {
      problems.push("a link");
      fixes.push("Move the link out of the hook (or into the first comment).");
    }
    if (CTA_BAIT.some((re) => re.test(lowHook))) {
      problems.push("engagement bait");
      fixes.push("Remove 'comment YES / like if' asks. LinkedIn has said it limits the reach of engagement bait.");
    }
    if ((hook.match(EMOJI_RE) || []).length > 2) {
      problems.push("more than two emoji");
      fixes.push("Keep the hook to two emoji or fewer.");
    }
    checks.push(check("clean", Math.max(0, 10 - 4 * problems.length), 10, problems.length ? problems.join("; ") : "no clutter"));

    const score = checks.reduce((s, c) => s + c.points, 0);
    let grade = score >= 80 ? "strong" : score >= 60 ? "ok" : "weak";
    // No number and no tension can still dodge every penalty and land in the
    // 60s. Avoiding mistakes isn't enough: without a hook, it's weak.
    const hooked = checks.some((c) => (c.name === "specific" || c.name === "tension") && c.points > 0);
    const weakOpener = checks.some((c) => c.name === "no weak opener" && c.points === 0);
    if (!hooked) grade = "weak";
    // "I'm thrilled to announce" is the line readers skip, so it can't be strong.
    else if (grade === "strong" && weakOpener) grade = "ok";
    return { hook, score, grade, checks, fixes };
  }

  const api = { scoreHook, extractHook, FOLD_CHARS_MOBILE, FOLD_CHARS_DESKTOP, FOLD_LINES };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.HookDoctor = api;
})(typeof self !== "undefined" ? self : this);
