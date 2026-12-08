"""Regenerate test/fixtures.json from the Python reference scorer.

Run from the repo root with the skills repo checked out next to it:
  python3 test/make_fixtures.py ../claude-skills-for-marketers/skills/linkedin-hook-doctor/scripts
"""
import json
import sys
from dataclasses import asdict

sys.path.insert(0, sys.argv[1])
from hook import score_hook  # noqa: E402

POSTS = [
    "We cut our cost per lead by 41% in 6 weeks.\n\nBut not by spending more. Here is what you can copy:\n\n1. Kill the lookalikes.",
    "I'm thrilled to announce that our team has been working on a game-changer product that will revolutionize the industry and I couldn't be prouder of everyone #startup #ai",
    "Hey everyone! Quick update on my journey.",
    "What would you cut first if your budget halved tomorrow?",
    "Comment YES if you want the template https://example.com",
    "I quit my job and my team cried",
    "Your pipeline is lying to you",
    "We raised ₹2 crore. Nobody tells you what comes next.",
    "The button is blue",
    "In today's fast-paced digital world, marketers must leverage AI to unlock seamless growth across every channel and every touchpoint in the funnel today 🚀🚀🚀",
    "word " * 60,
    "\n\n   Three lines.\nSecond line here.\nThird line here.\nFourth line never shows.",
    "Agree?",
    "I'm thrilled to announce our new product launch\n\nIt took us 14 months and three failed betas.",
    "Most founders hire a CMO 18 months too early.\nHere's the mistake I made, and what I'd do instead.",
]

fixtures = []
for post in POSTS:
    r = asdict(score_hook(post))
    fixtures.append({
        "post": post,
        "hook": r["hook"],
        "score": r["score"],
        "grade": r["grade"],
        "points": {c["name"]: c["points"] for c in r["checks"]},
        "fixes": len(r["fixes"]),
    })
with open("test/fixtures.json", "w", encoding="utf-8") as fh:
    json.dump(fixtures, fh, ensure_ascii=False, indent=2)
print(f"wrote {len(fixtures)} fixtures")
