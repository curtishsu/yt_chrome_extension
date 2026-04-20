# Chrome Extension Product Spec

## 1. Overview
- **Working title:** YouTube Friction Blocker
- **One-sentence summary:** A Chrome extension that intercepts direct typed navigation to YouTube and forces the user to pass through a friction screen before continuing.
- **Primary user:** A user trying to reduce impulsive YouTube visits.
- **Core problem to solve:** The user reflexively opens YouTube and wants a forced pause before entering the site.
- **Why a Chrome extension instead of a web app:** The intervention must happen at the moment the user navigates to YouTube in Chrome.

## 2. Goal
Add meaningful friction whenever the user directly types a YouTube destination into the address bar so they have a chance to stop themselves before entering the site.

## 3. Non-Goals
- Blocking other distracting websites in V1
- Blocking YouTube navigations that occur from links, in-page clicks, autoplay, or internal YouTube browsing in V1
- Providing deep analytics beyond simple daily counts in V1
- Syncing data across browsers or devices in V1
- Requiring user accounts or cloud storage in V1

## 4. Primary Use Cases
### Use Case 1
- **Trigger:** User directly types `youtube.com` or another supported YouTube URL into the Chrome address bar and presses Enter.
- **User action:** Chrome begins navigating to YouTube.
- **Expected result:** The extension shows an intermediate blocking screen before the user reaches YouTube.

### Use Case 2
- **Trigger:** The blocking screen is shown.
- **User action:** User views the screen.
- **Expected result:** The screen shows the text `Do you need to lock in?` and displays two daily counters: attempts to go to YouTube and completed entries to YouTube.

### Use Case 3
- **Trigger:** The user decides to continue.
- **User action:** User clicks `Proceed to YouTube`.
- **Expected result:** The extension increments the `gone to YouTube` counter and forwards the user to the originally requested YouTube URL.

### Use Case 4
- **Trigger:** The blocking screen is shown again later.
- **User action:** User looks for the proceed button.
- **Expected result:** The `Proceed to YouTube` button appears in a different random position each time the screen loads.

## 5. User Flow
1. User enters a YouTube URL in Chrome
2. Extension detects navigation to YouTube
3. Extension replaces the current tab with an internal extension blocking page
4. Blocking page shows lock-in message and today’s counters in styled cards
5. User either closes the tab / navigates away or clicks `Proceed to YouTube`
6. If the user clicks proceed, the extension sends them to the original YouTube destination

## 6. UX Requirements
### Entry points
- Auto-run on supported YouTube URLs

### UI surfaces
- Full-page extension blocking screen

### UX details
- **Main text:** `Do you need to lock in?`
- **Stats shown as styled cards:**
  - `Number of times you've tried to go to YouTube today`
  - `Number of times you've gone to YouTube today`
- **Primary action:** `Proceed to YouTube`
- **Interaction rule:** Proceed works immediately with no added delay, but it must require an actual mouse click
- **Button behavior:** Randomize button position on each page load; the button may appear anywhere on screen as long as the entire button remains visible
- **Visual style:** Minimal
- **Loading states:** Counters should render immediately from local storage or show a brief placeholder if needed
- **Empty states:** First use should show zero counts
- **Error states:** If counts cannot load, show zeros and continue functioning
- **Accessibility notes:** Button must remain visible and clickable even when randomized; keyboard activation should not bypass the mouse-click requirement

## 7. Functional Requirements
### Core functionality
- [ ] Detect direct typed navigation attempts to supported YouTube domains and URLs
- [ ] Replace the current tab with an internal extension blocking page before YouTube loads when the navigation was initiated by direct typed entry
- [ ] Increment `tried to go to YouTube today` each time a blocked direct typed YouTube navigation occurs
- [ ] Display the current day’s attempt count on the blocking page
- [ ] Display the current day’s proceed count on the blocking page
- [ ] Include a `Proceed to YouTube` button that requires a mouse click to activate
- [ ] Increment `gone to YouTube today` when the user clicks proceed with a mouse click
- [ ] Forward the user to the originally requested YouTube URL after clicking proceed
- [ ] Randomize the proceed button position on each blocking page load
- [ ] Reset counts each new local calendar day

### Settings
- [ ] No settings in V1

### Data/storage
- **What data is stored locally:** Daily attempt count, daily proceed count, current local date, and most recent intended YouTube destination URL; data should persist across browser restarts within the same day
- **What data is sent to an API:** None in V1
- **Whether user auth is required:** No

## 8. Technical Architecture
### Chrome extension components
- **Manifest version:** MV3
- **Popup:** None required in V1
- **Content script:** Likely not needed in V1
- **Background/service worker:** Intercepts YouTube navigations and redirects to blocking page
- **Options page:** None in V1
- **Blocking page:** Internal extension page that renders the friction UI and proceed button

### Permissions
- `storage`
- Likely `webNavigation` or equivalent navigation detection capability suitable for identifying direct typed top-level navigations
- Minimal permissions only

### Host permissions
- YouTube domains, including at minimum:
  - `*://www.youtube.com/*`
  - `*://youtube.com/*`
  - `*://m.youtube.com/*`
  - `*://youtu.be/*`
  - Shorts URLs under supported YouTube domains

### External services
- **API provider:** None
- **Database:** None
- **Analytics:** None
- **Auth:** None

## 9. Data Model
### Stored entities
#### DailyStats
- `date_key` - local date string such as `2026-04-15`
- `attempt_count`
- `proceed_count`

#### PendingNavigation
- `target_url`
- `created_at`

## 10. Edge Cases
- User opens different YouTube URL variants directly
- User types a YouTube URL in a new tab
- User reaches YouTube through a clicked link and the extension should not trigger
- User clicks a Google search result that leads to YouTube and the extension should not trigger
- User is already on YouTube and navigates internally to another video or Shorts page
- User refreshes the blocking page
- User closes the tab instead of proceeding
- User clicks proceed multiple times
- User attempts keyboard activation instead of mouse click
- Button randomization places the button partly off-screen
- Date rolls over at local midnight
- Local storage is missing or corrupted
- User navigates to a YouTube short URL like `youtu.be`
- User types a Shorts URL directly

## 11. Security and Privacy
- **What user data is accessed:** Only attempted navigation targets for YouTube URLs
- **What user data is stored:** Local daily counters and pending YouTube target URL
- **Whether data leaves the browser:** No
- **Retention policy:** Local only; daily counters persist until overwritten/reset by date logic
- **Privacy constraints:** No external transmission, no user account, no tracking beyond local counters

## 12. Success Criteria
- **Primary success metric:** The extension reliably intercepts YouTube navigation attempts before the site loads
- **Secondary success metric:** The user abandons some portion of attempted YouTube visits after seeing the friction page
- **Qualitative success signal:** The user feels the extension creates enough friction to reduce impulsive YouTube usage

## 13. QA / Acceptance Criteria
- [ ] Typing a supported YouTube URL in the address bar replaces the current tab with the blocking page first
- [ ] Attempt count increments when the blocking page is triggered by direct typed entry only
- [ ] Proceed count increments only when the user clicks `Proceed to YouTube` with a mouse click
- [ ] Clicking proceed opens the originally intended YouTube URL, including Shorts URLs
- [ ] Counts reset correctly on a new local day
- [ ] Proceed button position changes on each blocking page load
- [ ] Button always remains fully visible, usable, and somewhere within the viewport
- [ ] All data is stored locally and persists across browser restarts within the same day

## 14. Build Plan for Codex
### Phase 1
Create a minimal MV3 Chrome extension that intercepts supported direct typed YouTube navigations and redirects to an internal blocking page.

### Phase 2
Implement local daily stats storage, date reset logic, and rendering of both counters on the blocking page.

### Phase 3
Implement randomized proceed button positioning, forwarding to the original target URL, and polish edge case handling.

## 15. Implementation Notes for Codex
- Use Chrome Extension Manifest V3
- Keep permissions minimal
- Use plain JavaScript, HTML, and CSS for V1
- Avoid frameworks unless needed
- Use `chrome.storage.local` for persistence
- Reset daily counters at local midnight based on the user's local date
- Store the originally requested YouTube URL before redirecting
- Do not trigger on YouTube navigations caused by internal site browsing, clicks, autoplay, or other non-typed flows
- Ensure the blocking page can safely navigate to the stored target URL
- Keep the random button position within safe viewport bounds
- Include simple README setup instructions

## 16. Deliverables
Codex should generate:
- Chrome extension source code
- `manifest.json`
- internal blocking page UI with styled stat cards
- typed-navigation-only trigger logic
- background/service worker logic
- local storage logic for daily counters
- README with setup and load-unpacked instructions

