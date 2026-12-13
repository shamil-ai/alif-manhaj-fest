(() => {
  "use strict";

  const TOTAL_FRAMES = Math.max(1, Number(window.LANDSCAPE_FRAMES) || 130);
  const LANDSCAPE_KEYFRAMES = window.LANDSCAPE_KEYFRAMES || [0.041, 0.329, 0.560, 0.971];

  const IS_CONSTRAINED_DEVICE =
    (typeof navigator !== "undefined" && Number(navigator.deviceMemory) > 0 && navigator.deviceMemory <= 4) ||
    (typeof window !== "undefined" && window.matchMedia && window.matchMedia("(pointer: coarse)").matches);

  // Two-tier bounded sliding window: scales cleanly to 500-1,000+ frames without exhausting RAM
  const DEFAULT_DECODE_WINDOW = IS_CONSTRAINED_DEVICE ? 32 : 48;
  const DEFAULT_BLOB_WINDOW = IS_CONSTRAINED_DEVICE ? 96 : 140;

  const FETCH_CONCURRENCY = IS_CONSTRAINED_DEVICE ? 3 : 4;
  const DECODE_CONCURRENCY = IS_CONSTRAINED_DEVICE ? 3 : 4;

  const SUPPORTS_IMAGE_BITMAP = typeof window.createImageBitmap === "function";

  function nowMs() {
    return typeof performance !== "undefined" && typeof performance.now === "function"
      ? performance.now()
      : Date.now();
  }

  function padFrame(index) {
    return String(index).padStart(4, "0");
  }

  function safeReleaseFrame(entry) {
    if (!entry) return;
    if (typeof entry.close === "function") {
      try {
        entry.close();
      } catch (_) {
        // Ignore already-closed bitmaps
      }
    } else if (entry.tagName === "IMG") {
      entry.src = "";
    }
  }

  /**
   * Priority score (lower = higher priority):
   * current frame first, then frames ahead in scroll direction, then frames behind.
   */
  function priorityScore(idx, center, direction) {
    if (idx === center) return 0;
    const dir = direction >= 0 ? 1 : -1;
    if (idx === center + dir) return 0.5;
    const signedDelta = (idx - center) * dir;
    if (signedDelta > 0) return signedDelta;
    return Math.abs(signedDelta) * 2.5 + 0.25;
  }

  function loadImageFallback(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = "async";
      img.src = src;

      const finish = (ok) => {
        if (ok && img.naturalWidth > 0) {
          resolve(img);
        } else {
          resolve(null);
        }
      };

      if (typeof img.decode === "function") {
        img.decode().then(() => finish(true)).catch(() => finish(img.complete && img.naturalWidth > 0));
      } else {
        img.onload = () => finish(true);
        img.onerror = () => finish(false);
      }
    });
  }

  class FrameManager {
    constructor(onFrameReady, onBlobReady, options = {}) {
      this.totalFrames = Math.max(1, Number(options.totalFrames) || TOTAL_FRAMES);
      this.windowSize = Math.min(this.totalFrames, Math.max(4, Number(options.windowSize) || DEFAULT_DECODE_WINDOW));
      this.blobWindowSize = Math.min(
        this.totalFrames,
        Math.max(this.windowSize, Number(options.blobWindowSize) || DEFAULT_BLOB_WINDOW)
      );

      this.aheadCount = Math.max(1, Math.round((this.windowSize - 1) * 0.75));
      this.behindCount = Math.max(0, this.windowSize - this.aheadCount - 1);
      this.blobAheadCount = Math.max(1, Math.round((this.blobWindowSize - 1) * 0.75));
      this.blobBehindCount = Math.max(0, this.blobWindowSize - this.blobAheadCount - 1);

      this.fetchConcurrency = FETCH_CONCURRENCY;
      this.decodeConcurrency = DECODE_CONCURRENCY;

      this.onFrameReady = onFrameReady;
      this.onBlobReady = onBlobReady;

      this.generation = 0;
      this.abortController = new AbortController();

      this.currentFrame = 1;
      this.direction = 1;
      this.lastDecodeMs = 0;

      this.blobCache = new Map();
      this.decodedMap = new Map();
      this.inFlightFetches = new Map();
      this.inFlightDecodes = new Map();
      this.activeWindow = new Set();
      this.blobWindow = new Set();

      this.activeDecodes = 0;
      this.fetchingStarted = false;
      this.fetchWaiters = [];
      this.active = false;
    }

    clampFrame(index) {
      return Math.max(1, Math.min(this.totalFrames, index));
    }

    frameUrl(index) {
      return `assets/frames/landscape/frame_${padFrame(this.clampFrame(index))}.webp`;
    }

    computeWindowSet(center, direction, spanSize, aheadBase, behindBase) {
      const ahead = direction >= 0 ? aheadBase : behindBase;
      const behind = direction >= 0 ? behindBase : aheadBase;

      let start = this.clampFrame(center - behind);
      let end = this.clampFrame(center + ahead);

      const span = end - start + 1;
      if (span < spanSize) {
        if (start === 1) {
          end = this.clampFrame(start + spanSize - 1);
        } else if (end === this.totalFrames) {
          start = this.clampFrame(end - spanSize + 1);
        }
      }

      const set = new Set();
      for (let i = start; i <= end; i++) {
        set.add(i);
      }
      return set;
    }

    evictOutsideWindow() {
      for (const [idx, entry] of this.decodedMap.entries()) {
        if (!this.activeWindow.has(idx)) {
          safeReleaseFrame(entry);
          this.decodedMap.delete(idx);
        }
      }
      for (const idx of this.blobCache.keys()) {
        if (!this.blobWindow.has(idx)) {
          this.blobCache.delete(idx);
        }
      }
    }

    wakeFetchers() {
      if (this.fetchWaiters.length === 0) return;
      const waiters = this.fetchWaiters.splice(0, this.fetchWaiters.length);
      for (let i = 0; i < waiters.length; i++) {
        waiters[i]();
      }
    }

    waitForWindowMove(gen) {
      if (gen !== this.generation || !this.active) return Promise.resolve();
      return new Promise((resolve) => {
        this.fetchWaiters.push(resolve);
      });
    }

    disposeAll() {
      this.active = false;
      this.generation += 1;
      this.abortController.abort();
      this.abortController = new AbortController();
      this.wakeFetchers();

      for (const entry of this.decodedMap.values()) {
        safeReleaseFrame(entry);
      }
      this.decodedMap.clear();
      this.blobCache.clear();
      this.inFlightFetches.clear();
      this.inFlightDecodes.clear();
      this.activeWindow.clear();
      this.blobWindow.clear();
      this.activeDecodes = 0;
      this.fetchingStarted = false;
    }

    async fetchBlob(idx, gen = this.generation) {
      if (gen !== this.generation || !this.active) return null;
      if (this.blobCache.has(idx)) return this.blobCache.get(idx);
      if (this.inFlightFetches.has(idx)) return this.inFlightFetches.get(idx);

      const url = this.frameUrl(idx);
      const signal = this.abortController.signal;

      const promise = fetch(url, { signal, cache: "force-cache" })
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
          return res.blob();
        })
        .then((blob) => {
          if (gen === this.generation && this.active && this.blobWindow.has(idx)) {
            this.blobCache.set(idx, blob);
            if (typeof this.onBlobReady === "function") {
              this.onBlobReady(idx);
            }
            return blob;
          }
          return null;
        })
        .catch(() => null)
        .finally(() => {
          if (gen === this.generation) {
            this.inFlightFetches.delete(idx);
          }
        });

      this.inFlightFetches.set(idx, promise);
      return promise;
    }

    async decodeFrame(idx, gen = this.generation, forceKeep = false) {
      if (gen !== this.generation || !this.active) return null;
      if (this.decodedMap.has(idx)) return this.decodedMap.get(idx);
      if (this.inFlightDecodes.has(idx)) return this.inFlightDecodes.get(idx);

      const promise = (async () => {
        const blob = this.blobCache.has(idx)
          ? this.blobCache.get(idx)
          : await this.fetchBlob(idx, gen);

        if (gen !== this.generation || !this.active) return null;

        try {
          const t0 = nowMs();
          let decoded = null;

          if (blob && SUPPORTS_IMAGE_BITMAP) {
            decoded = await createImageBitmap(blob);
          } else if (blob) {
            const objUrl = URL.createObjectURL(blob);
            decoded = await loadImageFallback(objUrl);
            URL.revokeObjectURL(objUrl);
          } else {
            // Fallback for environments where fetch() fails (e.g., file://)
            decoded = await loadImageFallback(this.frameUrl(idx));
          }

          const dt = nowMs() - t0;

          if (!decoded || gen !== this.generation || !this.active || (!forceKeep && !this.activeWindow.has(idx))) {
            safeReleaseFrame(decoded);
            return null;
          }

          this.lastDecodeMs = dt;
          this.decodedMap.set(idx, decoded);
          this.evictOutsideWindow();

          if (typeof this.onFrameReady === "function") {
            this.onFrameReady(idx);
          }
          return decoded;
        } catch (_) {
          return null;
        }
      })().finally(() => {
        if (gen === this.generation) {
          this.inFlightDecodes.delete(idx);
        }
      });

      this.inFlightDecodes.set(idx, promise);
      return promise;
    }

    pickNextDecodeFrame() {
      let bestIdx = -1;
      let bestScore = Infinity;
      for (const idx of this.activeWindow) {
        if (this.decodedMap.has(idx) || this.inFlightDecodes.has(idx)) continue;
        if (!this.blobCache.has(idx) && SUPPORTS_IMAGE_BITMAP) continue;
        const score = priorityScore(idx, this.currentFrame, this.direction);
        if (score < bestScore) {
          bestScore = score;
          bestIdx = idx;
        }
      }
      return bestIdx;
    }

    pumpDecodeQueue(gen) {
      if (gen !== this.generation || !this.active) return;
      while (this.activeDecodes < this.decodeConcurrency) {
        const idx = this.pickNextDecodeFrame();
        if (idx === -1) break;

        this.activeDecodes += 1;
        this.decodeFrame(idx, gen).finally(() => {
          this.activeDecodes -= 1;
          this.pumpDecodeQueue(gen);
        });
      }
    }

    setPosition(frameIndex, direction = 1) {
      if (!this.active) return;
      const clamped = this.clampFrame(frameIndex);
      const nextDir = direction !== 0 ? (direction > 0 ? 1 : -1) : this.direction;
      if (clamped === this.currentFrame && nextDir === this.direction) return;

      this.currentFrame = clamped;
      this.direction = nextDir;
      this.activeWindow = this.computeWindowSet(
        clamped,
        nextDir,
        this.windowSize,
        this.aheadCount,
        this.behindCount
      );
      this.blobWindow = this.computeWindowSet(
        clamped,
        nextDir,
        this.blobWindowSize,
        this.blobAheadCount,
        this.blobBehindCount
      );
      this.evictOutsideWindow();
      this.wakeFetchers();
      this.pumpDecodeQueue(this.generation);
    }

    getBitmap(index) {
      return this.decodedMap.get(this.clampFrame(index)) || null;
    }

    getNearestDecoded(targetPos) {
      let bestIndex = -1;
      let bestScore = Infinity;
      for (const idx of this.decodedMap.keys()) {
        const dist = Math.abs(idx - targetPos);
        const behindPenalty = (idx - targetPos) * this.direction < 0 ? 0.05 : 0;
        const score = dist + behindPenalty;
        if (score < bestScore) {
          bestScore = score;
          bestIndex = idx;
        }
      }
      if (bestIndex !== -1) {
        return { index: bestIndex, bitmap: this.decodedMap.get(bestIndex) };
      }
      return null;
    }

    getTotalDecodedCount() {
      return this.decodedMap.size;
    }

    getStats() {
      return {
        totalFrames: this.totalFrames,
        currentFrame: this.currentFrame,
        windowSize: this.windowSize,
        blobWindowSize: this.blobWindowSize,
        decodedCount: this.decodedMap.size,
        blobCount: this.blobCache.size,
        inFlightFetches: this.inFlightFetches.size,
        inFlightDecodes: this.inFlightDecodes.size,
        lastDecodeMs: this.lastDecodeMs,
      };
    }

    pickNextUnfetchedFrame() {
      let bestIdx = -1;
      let bestScore = Infinity;

      for (const idx of this.activeWindow) {
        if (this.blobCache.has(idx) || this.inFlightFetches.has(idx)) continue;
        const score = priorityScore(idx, this.currentFrame, this.direction);
        if (score < bestScore) {
          bestScore = score;
          bestIdx = idx;
        }
      }
      if (bestIdx !== -1) return bestIdx;

      for (const idx of this.blobWindow) {
        if (this.blobCache.has(idx) || this.inFlightFetches.has(idx)) continue;
        const score = priorityScore(idx, this.currentFrame, this.direction) + this.windowSize;
        if (score < bestScore) {
          bestScore = score;
          bestIdx = idx;
        }
      }
      return bestIdx;
    }

    startBackgroundFetchers(gen) {
      if (this.fetchingStarted) return;
      this.fetchingStarted = true;

      for (let w = 0; w < this.fetchConcurrency; w++) {
        (async () => {
          while (gen === this.generation && this.active) {
            const idx = this.pickNextUnfetchedFrame();
            if (idx === -1) {
              await this.waitForWindowMove(gen);
              continue;
            }
            const blob = await this.fetchBlob(idx, gen);
            if (blob && gen === this.generation && this.active) {
              this.pumpDecodeQueue(gen);
            }
          }
        })();
      }
    }

    async boot(initialFrame = 1) {
      this.disposeAll();
      this.active = true;
      const gen = this.generation;
      const startFrame = this.clampFrame(initialFrame);

      this.currentFrame = startFrame;
      this.direction = 1;
      this.activeWindow = this.computeWindowSet(
        startFrame,
        1,
        this.windowSize,
        this.aheadCount,
        this.behindCount
      );
      this.blobWindow = this.computeWindowSet(
        startFrame,
        1,
        this.blobWindowSize,
        this.blobAheadCount,
        this.blobBehindCount
      );

      const bootPromises = [this.decodeFrame(startFrame, gen, true)];
      if (startFrame < this.totalFrames) {
        bootPromises.push(this.decodeFrame(startFrame + 1, gen, true));
      }
      await Promise.all(bootPromises);
      if (gen !== this.generation || !this.active) return;

      this.startBackgroundFetchers(gen);
      this.pumpDecodeQueue(gen);
    }
  }

  window.LANDSCAPE_FRAMES = TOTAL_FRAMES;
  window.LANDSCAPE_KEYFRAMES = LANDSCAPE_KEYFRAMES;
  window.FrameManager = FrameManager;
})();
