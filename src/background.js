importScripts("storage.js", "url-utils.js");

const BLOCK_PAGE_PATH = "pages/block.html";

function isTypedAddressBarNavigation(details) {
  return details.transitionType === "typed"
    || Array.isArray(details.transitionQualifiers)
      && details.transitionQualifiers.includes("from_address_bar");
}

async function handleCommittedNavigation(details) {
  if (details.frameId !== 0 || typeof details.tabId !== "number" || details.tabId < 0) {
    return;
  }

  if (details.url.startsWith("chrome-extension://")) {
    return;
  }

  if (!YouTubeUrlUtils.isSupportedYouTubeUrl(details.url)) {
    return;
  }

  if (!isTypedAddressBarNavigation(details)) {
    return;
  }

  const shouldBypass = await YouTubeStorage.consumeResumeBypass(details.tabId);
  if (shouldBypass) {
    return;
  }

  const normalizedUrl = YouTubeUrlUtils.normalizeYouTubeUrl(details.url);
  const blockPageUrl = chrome.runtime.getURL(BLOCK_PAGE_PATH + "?tabId=" + encodeURIComponent(details.tabId));

  await Promise.all([
    YouTubeStorage.cleanupExpiredPendingNavigations(),
    YouTubeStorage.cleanupExpiredResumeBypasses(),
    YouTubeStorage.incrementAttemptCount(),
    YouTubeStorage.setPendingNavigation(details.tabId, normalizedUrl)
  ]);

  await chrome.tabs.update(details.tabId, { url: blockPageUrl });
}

chrome.runtime.onInstalled.addListener(async function onInstalled() {
  await Promise.all([
    YouTubeStorage.ensureDailyStatsCurrent(),
    YouTubeStorage.cleanupExpiredPendingNavigations(),
    YouTubeStorage.cleanupExpiredResumeBypasses()
  ]);
});

chrome.runtime.onStartup.addListener(async function onStartup() {
  await Promise.all([
    YouTubeStorage.ensureDailyStatsCurrent(),
    YouTubeStorage.cleanupExpiredPendingNavigations(),
    YouTubeStorage.cleanupExpiredResumeBypasses()
  ]);
});

chrome.tabs.onRemoved.addListener(async function onRemoved(tabId) {
  await Promise.all([
    YouTubeStorage.clearPendingNavigation(tabId),
    YouTubeStorage.consumeResumeBypass(tabId)
  ]);
});

chrome.webNavigation.onCommitted.addListener(function onCommitted(details) {
  handleCommittedNavigation(details).catch(function onError(error) {
    console.error("Failed to handle YouTube navigation", error);
  });
});
