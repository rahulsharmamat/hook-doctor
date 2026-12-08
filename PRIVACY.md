# Privacy

Hook Doctor does not collect, store or send any data.

- **What it reads:** the text of the LinkedIn post composer while you are typing in it, and the text you paste into the toolbar popup.
- **What it does with it:** scores it in your browser and shows the result. The text is discarded as soon as it changes.
- **Network:** none. The extension makes no requests to any server, including its author's.
- **Storage:** none. No cookies, local storage, sync storage or analytics.
- **Permissions:** it asks for none. Its only access is a content script on `https://www.linkedin.com/*`.

You can check all of this in the source: it's four small files under `src/` and `popup/`.
