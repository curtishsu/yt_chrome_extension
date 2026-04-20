const SAFE_MARGIN_PX = 16;
const BUTTON_ARM_ATTR = "data-pointer-armed";
const MAX_DIFFICULTY_COUNT = 10;

const attemptCountNode = document.getElementById("attempt-count");
const proceedCountNode = document.getElementById("proceed-count");
const proceedButton = document.getElementById("proceed-button");

let isProceeding = false;

function getTabIdFromQuery() {
  const url = new URL(window.location.href);
  const tabId = Number.parseInt(url.searchParams.get("tabId"), 10);
  return Number.isInteger(tabId) && tabId >= 0 ? tabId : null;
}

function renderStats(stats) {
  attemptCountNode.textContent = String(stats.attemptCount || 0);
  proceedCountNode.textContent = String(stats.proceedCount || 0);
}

function interpolate(start, end, ratio) {
  return start + ((end - start) * ratio);
}

function applyProceedDifficulty(stats) {
  const proceedCount = Number.isFinite(stats.proceedCount) ? stats.proceedCount : 0;
  const ratio = clamp(proceedCount, 0, MAX_DIFFICULTY_COUNT) / MAX_DIFFICULTY_COUNT;

  const minWidth = interpolate(144, 98, ratio);
  const paddingY = interpolate(8, 5, ratio);
  const paddingX = interpolate(11, 7, ratio);
  const borderAlpha = interpolate(0.12, 0.05, ratio);
  const backgroundAlpha = interpolate(0.34, 0.12, ratio);
  const textAlpha = interpolate(0.58, 0.2, ratio);
  const shadowAlpha = interpolate(0.05, 0.015, ratio);
  const blurPx = interpolate(3, 1, ratio);
  const opacity = interpolate(0.48, 0.24, ratio);
  const hoverBackgroundAlpha = interpolate(0.52, 0.22, ratio);
  const hoverOpacity = interpolate(0.72, 0.4, ratio);
  const focusOpacity = interpolate(0.82, 0.48, ratio);
  const radialAccentAlpha = interpolate(0.45, 0.18, ratio);
  const secondaryAccentAlpha = interpolate(0.18, 0.34, ratio);
  const topLightness = Math.round(interpolate(247, 232, ratio));
  const bottomLightness = Math.round(interpolate(239, 214, ratio));

  proceedButton.style.setProperty("--button-min-width", minWidth + "px");
  proceedButton.style.setProperty("--button-padding-y", paddingY + "px");
  proceedButton.style.setProperty("--button-padding-x", paddingX + "px");
  proceedButton.style.setProperty("--button-border-color", "rgba(95, 78, 58, " + borderAlpha.toFixed(3) + ")");
  proceedButton.style.setProperty("--button-bg", "rgba(255, 251, 244, " + backgroundAlpha.toFixed(3) + ")");
  proceedButton.style.setProperty("--button-text", "rgba(41, 33, 23, " + textAlpha.toFixed(3) + ")");
  proceedButton.style.setProperty("--button-shadow", "0 4px 14px rgba(58, 44, 28, " + shadowAlpha.toFixed(3) + ")");
  proceedButton.style.setProperty("--button-blur", blurPx.toFixed(2) + "px");
  proceedButton.style.setProperty("--button-opacity", opacity.toFixed(3));
  proceedButton.style.setProperty("--button-hover-bg", "rgba(255, 251, 244, " + hoverBackgroundAlpha.toFixed(3) + ")");
  proceedButton.style.setProperty("--button-hover-opacity", hoverOpacity.toFixed(3));
  proceedButton.style.setProperty("--button-focus-opacity", focusOpacity.toFixed(3));
  document.documentElement.style.setProperty("--page-radial-accent", "rgba(255, 214, 102, " + radialAccentAlpha.toFixed(3) + ")");
  document.documentElement.style.setProperty("--page-secondary-accent", "rgba(206, 166, 117, " + secondaryAccentAlpha.toFixed(3) + ")");
  document.documentElement.style.setProperty("--page-bg-top", "rgb(" + topLightness + ", " + (topLightness - 3) + ", " + (topLightness - 12) + ")");
  document.documentElement.style.setProperty("--page-bg-bottom", "rgb(" + bottomLightness + ", " + (bottomLightness - 5) + ", " + (bottomLightness - 16) + ")");
}

function randomInt(maxExclusive) {
  return Math.floor(Math.random() * Math.max(1, maxExclusive));
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function randomEdgeBiasedPosition(availableSpace) {
  if (availableSpace <= 0) {
    return 0;
  }

  const edgeBand = Math.max(36, Math.floor(availableSpace * 0.16));
  const nearEdgeBand = Math.max(edgeBand, Math.floor(availableSpace * 0.08));
  const useLeadingEdge = Math.random() < 0.5;
  const useOuterRim = Math.random() < 0.82;
  const band = useOuterRim
    ? Math.min(availableSpace, edgeBand)
    : Math.min(availableSpace, Math.max(edgeBand, Math.floor(availableSpace * 0.4)));
  const offset = useOuterRim
    ? randomInt(Math.min(availableSpace, nearEdgeBand))
    : randomInt(band);

  if (useLeadingEdge) {
    return offset;
  }

  return availableSpace - offset;
}

function positionProceedButton() {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const buttonRect = proceedButton.getBoundingClientRect();

  const availableWidth = Math.max(0, viewportWidth - buttonRect.width - (SAFE_MARGIN_PX * 2));
  const availableHeight = Math.max(0, viewportHeight - buttonRect.height - (SAFE_MARGIN_PX * 2));

  const left = SAFE_MARGIN_PX + randomEdgeBiasedPosition(availableWidth);
  const top = SAFE_MARGIN_PX + randomEdgeBiasedPosition(availableHeight);
  const rotation = clamp((Math.random() * 10) - 5, -4, 4);

  proceedButton.style.left = left + "px";
  proceedButton.style.top = top + "px";
  proceedButton.style.setProperty("--button-rotation", rotation + "deg");
}

async function loadAndRenderStats() {
  try {
    const stats = await YouTubeStorage.getDailyStats();
    renderStats(stats);
    applyProceedDifficulty(stats);
  } catch (_error) {
    const fallbackStats = { attemptCount: 0, proceedCount: 0 };
    renderStats(fallbackStats);
    applyProceedDifficulty(fallbackStats);
  }
}

async function resumeYouTubeNavigation() {
  if (isProceeding) {
    return;
  }

  isProceeding = true;
  proceedButton.disabled = true;

  const tabId = getTabIdFromQuery();
  const fallbackUrl = YouTubeUrlUtils.getDefaultYouTubeUrl();

  try {
    const pendingNavigation = tabId === null
      ? null
      : await YouTubeStorage.getPendingNavigation(tabId);
    const targetUrl = pendingNavigation && YouTubeUrlUtils.isSafeRedirectTarget(pendingNavigation.targetUrl)
      ? YouTubeUrlUtils.normalizeYouTubeUrl(pendingNavigation.targetUrl)
      : fallbackUrl;

    if (tabId !== null) {
      await Promise.all([
        YouTubeStorage.incrementProceedCount(),
        YouTubeStorage.clearPendingNavigation(tabId),
        YouTubeStorage.setResumeBypass(tabId)
      ]);

      await chrome.tabs.update(tabId, { url: targetUrl });
    } else {
      await YouTubeStorage.incrementProceedCount();
      window.location.href = targetUrl;
    }
  } catch (error) {
    console.error("Failed to continue to YouTube", error);
    window.location.href = fallbackUrl;
  }
}

function armProceedFromPointer(event) {
  if (!event.isTrusted || event.pointerType !== "mouse") {
    proceedButton.setAttribute(BUTTON_ARM_ATTR, "false");
    return;
  }

  proceedButton.setAttribute(BUTTON_ARM_ATTR, "true");
}

function clearProceedArm() {
  proceedButton.setAttribute(BUTTON_ARM_ATTR, "false");
}

function handleProceedClick(event) {
  const isArmed = proceedButton.getAttribute(BUTTON_ARM_ATTR) === "true";

  if (!event.isTrusted || event.detail === 0 || !isArmed) {
    event.preventDefault();
    return;
  }

  clearProceedArm();
  resumeYouTubeNavigation();
}

function blockKeyboardProceed(event) {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
  }
}

document.addEventListener("DOMContentLoaded", async function onDomContentLoaded() {
  proceedButton.setAttribute(BUTTON_ARM_ATTR, "false");
  proceedButton.addEventListener("pointerdown", armProceedFromPointer);
  proceedButton.addEventListener("pointerleave", clearProceedArm);
  proceedButton.addEventListener("pointercancel", clearProceedArm);
  proceedButton.addEventListener("click", handleProceedClick);
  proceedButton.addEventListener("keydown", blockKeyboardProceed);
  proceedButton.addEventListener("keyup", blockKeyboardProceed);

  await loadAndRenderStats();
  positionProceedButton();
});

window.addEventListener("resize", positionProceedButton);
