(function attachStorageUtils(globalScope) {
  const STORAGE_KEYS = {
    DAILY_STATS: "dailyStats",
    PENDING_NAVIGATIONS: "pendingNavigations",
    RESUME_BYPASSES: "resumeBypasses"
  };
  const DEFAULT_PENDING_TTL_MS = 24 * 60 * 60 * 1000;
  const DEFAULT_BYPASS_TTL_MS = 30 * 1000;

  function storageGet(keys) {
    return chrome.storage.local.get(keys);
  }

  function storageSet(items) {
    return chrome.storage.local.set(items);
  }

  function getLocalDateKey() {
    const now = new Date();
    const year = String(now.getFullYear());
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
  }

  function getDefaultDailyStats() {
    return {
      dateKey: getLocalDateKey(),
      attemptCount: 0,
      proceedCount: 0
    };
  }

  function sanitizeDailyStats(rawStats) {
    const defaults = getDefaultDailyStats();

    if (!rawStats || typeof rawStats !== "object") {
      return defaults;
    }

    const attemptCount = Number.isFinite(rawStats.attemptCount) && rawStats.attemptCount >= 0
      ? Math.floor(rawStats.attemptCount)
      : 0;
    const proceedCount = Number.isFinite(rawStats.proceedCount) && rawStats.proceedCount >= 0
      ? Math.floor(rawStats.proceedCount)
      : 0;
    const dateKey = typeof rawStats.dateKey === "string" ? rawStats.dateKey : defaults.dateKey;

    return {
      dateKey,
      attemptCount,
      proceedCount
    };
  }

  async function ensureDailyStatsCurrent() {
    const result = await storageGet(STORAGE_KEYS.DAILY_STATS);
    const currentDateKey = getLocalDateKey();
    const sanitized = sanitizeDailyStats(result[STORAGE_KEYS.DAILY_STATS]);

    if (sanitized.dateKey !== currentDateKey) {
      const resetStats = {
        dateKey: currentDateKey,
        attemptCount: 0,
        proceedCount: 0
      };
      await storageSet({ [STORAGE_KEYS.DAILY_STATS]: resetStats });
      return resetStats;
    }

    await storageSet({ [STORAGE_KEYS.DAILY_STATS]: sanitized });
    return sanitized;
  }

  async function getDailyStats() {
    try {
      return await ensureDailyStatsCurrent();
    } catch (_error) {
      const defaults = getDefaultDailyStats();
      await storageSet({ [STORAGE_KEYS.DAILY_STATS]: defaults });
      return defaults;
    }
  }

  async function incrementCounter(counterName) {
    const stats = await ensureDailyStatsCurrent();
    const updatedStats = {
      ...stats,
      [counterName]: stats[counterName] + 1
    };
    await storageSet({ [STORAGE_KEYS.DAILY_STATS]: updatedStats });
    return updatedStats;
  }

  async function incrementAttemptCount() {
    return incrementCounter("attemptCount");
  }

  async function incrementProceedCount() {
    return incrementCounter("proceedCount");
  }

  function sanitizePendingNavigations(rawPending) {
    if (!rawPending || typeof rawPending !== "object" || Array.isArray(rawPending)) {
      return {};
    }

    const sanitized = {};

    for (const [tabId, entry] of Object.entries(rawPending)) {
      if (!entry || typeof entry !== "object") {
        continue;
      }

      if (typeof entry.targetUrl !== "string" || !Number.isFinite(entry.createdAt)) {
        continue;
      }

      sanitized[tabId] = {
        targetUrl: entry.targetUrl,
        createdAt: entry.createdAt
      };
    }

    return sanitized;
  }

  async function getPendingNavigations() {
    const result = await storageGet(STORAGE_KEYS.PENDING_NAVIGATIONS);
    const sanitized = sanitizePendingNavigations(result[STORAGE_KEYS.PENDING_NAVIGATIONS]);
    await storageSet({ [STORAGE_KEYS.PENDING_NAVIGATIONS]: sanitized });
    return sanitized;
  }

  async function getPendingNavigation(tabId) {
    const pendingNavigations = await getPendingNavigations();
    const tabKey = String(tabId);
    return pendingNavigations[tabKey] || null;
  }

  async function setPendingNavigation(tabId, targetUrl) {
    const pendingNavigations = await getPendingNavigations();
    pendingNavigations[String(tabId)] = {
      targetUrl,
      createdAt: Date.now()
    };
    await storageSet({ [STORAGE_KEYS.PENDING_NAVIGATIONS]: pendingNavigations });
  }

  async function clearPendingNavigation(tabId) {
    const pendingNavigations = await getPendingNavigations();
    delete pendingNavigations[String(tabId)];
    await storageSet({ [STORAGE_KEYS.PENDING_NAVIGATIONS]: pendingNavigations });
  }

  async function cleanupExpiredPendingNavigations(maxAgeMs = DEFAULT_PENDING_TTL_MS) {
    const pendingNavigations = await getPendingNavigations();
    const cutoff = Date.now() - maxAgeMs;
    let changed = false;

    for (const [tabId, entry] of Object.entries(pendingNavigations)) {
      if (entry.createdAt < cutoff) {
        delete pendingNavigations[tabId];
        changed = true;
      }
    }

    if (changed) {
      await storageSet({ [STORAGE_KEYS.PENDING_NAVIGATIONS]: pendingNavigations });
    }

    return pendingNavigations;
  }

  function sanitizeResumeBypasses(rawBypasses) {
    if (!rawBypasses || typeof rawBypasses !== "object" || Array.isArray(rawBypasses)) {
      return {};
    }

    const sanitized = {};

    for (const [tabId, expiresAt] of Object.entries(rawBypasses)) {
      if (Number.isFinite(expiresAt)) {
        sanitized[tabId] = expiresAt;
      }
    }

    return sanitized;
  }

  async function getResumeBypasses() {
    const result = await storageGet(STORAGE_KEYS.RESUME_BYPASSES);
    const sanitized = sanitizeResumeBypasses(result[STORAGE_KEYS.RESUME_BYPASSES]);
    await storageSet({ [STORAGE_KEYS.RESUME_BYPASSES]: sanitized });
    return sanitized;
  }

  async function setResumeBypass(tabId, ttlMs = DEFAULT_BYPASS_TTL_MS) {
    const bypasses = await getResumeBypasses();
    bypasses[String(tabId)] = Date.now() + ttlMs;
    await storageSet({ [STORAGE_KEYS.RESUME_BYPASSES]: bypasses });
  }

  async function consumeResumeBypass(tabId) {
    const bypasses = await getResumeBypasses();
    const tabKey = String(tabId);
    const expiresAt = bypasses[tabKey];

    if (!Number.isFinite(expiresAt)) {
      return false;
    }

    delete bypasses[tabKey];
    await storageSet({ [STORAGE_KEYS.RESUME_BYPASSES]: bypasses });

    return expiresAt > Date.now();
  }

  async function cleanupExpiredResumeBypasses() {
    const bypasses = await getResumeBypasses();
    const now = Date.now();
    let changed = false;

    for (const [tabId, expiresAt] of Object.entries(bypasses)) {
      if (expiresAt <= now) {
        delete bypasses[tabId];
        changed = true;
      }
    }

    if (changed) {
      await storageSet({ [STORAGE_KEYS.RESUME_BYPASSES]: bypasses });
    }

    return bypasses;
  }

  globalScope.YouTubeStorage = {
    cleanupExpiredPendingNavigations,
    cleanupExpiredResumeBypasses,
    clearPendingNavigation,
    consumeResumeBypass,
    ensureDailyStatsCurrent,
    getDailyStats,
    getLocalDateKey,
    getPendingNavigation,
    incrementAttemptCount,
    incrementProceedCount,
    setPendingNavigation,
    setResumeBypass
  };
})(typeof self !== "undefined" ? self : window);
