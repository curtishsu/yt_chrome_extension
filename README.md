# YouTube Friction Blocker

YouTube Friction Blocker is a Manifest V3 Chrome extension that adds a friction screen when you directly type a supported YouTube URL into the Chrome address bar.

## What it does

- Detects top-level YouTube navigations that Chrome classifies as typed or address-bar initiated
- Redirects the tab to an internal blocking page
- Shows two daily counters stored in `chrome.storage.local`
- Requires a real mouse click on `Proceed to YouTube`
- Returns the tab to the originally requested YouTube URL

## What it does not do in V1

- No database or backend
- No popup or options page
- No analytics or account system
- No blocking of other sites
- No interception of clicked links, internal YouTube browsing, autoplay, or search-result clicks

## Storage

All data is stored locally in the browser with `chrome.storage.local`.

Stored keys:
- `dailyStats`
- `pendingNavigations`
- `resumeBypasses`

## Known limitation

Chrome exposes typed-navigation metadata on `chrome.webNavigation.onCommitted`, not `onBeforeNavigate`. That means the extension identifies typed navigations at commit time and then immediately redirects the tab to the blocking page. In practice this is the closest strict typed-only implementation available through the extension APIs.

## Load unpacked in Chrome

1. Open `chrome://extensions`
2. Enable `Developer mode`
3. Click `Load unpacked`
4. Select this folder: `/Users/curtishsu/Desktop/yt_chrome_ext`

## Manual test checklist

1. Type `youtube.com` into the Chrome address bar and press Enter.
2. Confirm the blocking page appears with the message `Do you need to lock in?`
3. Confirm the attempt counter increases.
4. Click `Proceed to YouTube` with the mouse and confirm the original URL opens.
5. Confirm the proceed counter increases.
6. Type a full watch URL and a Shorts URL and confirm both are intercepted.
7. Click a YouTube link from another site and confirm the extension does not trigger.
8. Open two blocked YouTube tabs and confirm each tab resumes to its own stored URL.
9. Focus the proceed button and press `Enter` or `Space`; confirm keyboard activation does not continue.
10. Reload the blocking page several times and confirm the button position changes while staying fully visible.

## Development notes

- The background service worker lives at [src/background.js](/Users/curtishsu/Desktop/yt_chrome_ext/src/background.js)
- Shared storage helpers live at [src/storage.js](/Users/curtishsu/Desktop/yt_chrome_ext/src/storage.js)
- URL validation helpers live at [src/url-utils.js](/Users/curtishsu/Desktop/yt_chrome_ext/src/url-utils.js)
- The blocking page is implemented in [pages/block.html](/Users/curtishsu/Desktop/yt_chrome_ext/pages/block.html), [pages/block.css](/Users/curtishsu/Desktop/yt_chrome_ext/pages/block.css), and [pages/block.js](/Users/curtishsu/Desktop/yt_chrome_ext/pages/block.js)
