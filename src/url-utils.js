(function attachUrlUtils(globalScope) {
  const SUPPORTED_HOSTS = new Set([
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "youtu.be"
  ]);

  const DEFAULT_YOUTUBE_URL = "https://www.youtube.com/";

  function parseUrl(url) {
    if (typeof url !== "string" || url.trim() === "") {
      return null;
    }

    try {
      return new URL(url);
    } catch (_error) {
      return null;
    }
  }

  function isSupportedProtocol(urlObject) {
    return urlObject.protocol === "http:" || urlObject.protocol === "https:";
  }

  function hasSupportedHost(urlObject) {
    return SUPPORTED_HOSTS.has(urlObject.hostname.toLowerCase());
  }

  function isSupportedYouTubeUrl(url) {
    const parsed = parseUrl(url);

    if (!parsed) {
      return false;
    }

    return isSupportedProtocol(parsed) && hasSupportedHost(parsed);
  }

  function normalizeYouTubeUrl(url) {
    const parsed = parseUrl(url);

    if (!parsed || !isSupportedProtocol(parsed) || !hasSupportedHost(parsed)) {
      return DEFAULT_YOUTUBE_URL;
    }

    parsed.hash = "";
    return parsed.toString();
  }

  function isSafeRedirectTarget(url) {
    return normalizeYouTubeUrl(url) !== DEFAULT_YOUTUBE_URL || url === DEFAULT_YOUTUBE_URL;
  }

  function getDefaultYouTubeUrl() {
    return DEFAULT_YOUTUBE_URL;
  }

  globalScope.YouTubeUrlUtils = {
    getDefaultYouTubeUrl,
    isSafeRedirectTarget,
    isSupportedYouTubeUrl,
    normalizeYouTubeUrl
  };
})(typeof self !== "undefined" ? self : window);
