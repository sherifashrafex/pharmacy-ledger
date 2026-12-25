'use strict';

// Window bounds/maximized state across temporary display-resolution switches.
// Sherif (fix3, real Windows): the screen became 1920x1080 but the window
// stayed at its old 1024x768 size in the corner instead of filling the new
// screen the way the maximized window did before. Windows does not resize a
// maximized Electron window to the new work area by itself here, so the trial
// must carry the window state across the switch explicitly:
//   before apply   -> remember bounds + maximized on the original resolution
//   after apply    -> maximized fills the new work area; a manual window is
//                     scaled proportionally, keeping its relative place/size
//   before restore -> remember the state the user left on the wide screen
//   after restore  -> original bounds/maximized come back exactly, without
//                     stealing focus from the program the user switched to
// A manual size chosen on the original resolution is recaptured before every
// apply, so it is never overwritten by a stale saved state.

function cloneBounds(b) {
  if (!b) return null;
  return {
    x: Math.round(Number(b.x) || 0), y: Math.round(Number(b.y) || 0),
    width: Math.round(Number(b.width) || 0), height: Math.round(Number(b.height) || 0),
  };
}
function sameBounds(a, b) {
  return !!a && !!b && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}
function sameState(a, b) {
  return !!a && !!b && a.maximized === b.maximized && sameBounds(a.bounds, b.bounds);
}
// Scale bounds from one work area to another, keeping relative position/size.
function scaleBounds(bounds, fromWa, toWa) {
  if (!bounds || !fromWa || !toWa || !fromWa.width || !fromWa.height) return cloneBounds(bounds);
  const rx = (bounds.x - fromWa.x) / fromWa.width;
  const ry = (bounds.y - fromWa.y) / fromWa.height;
  const rw = bounds.width / fromWa.width;
  const rh = bounds.height / fromWa.height;
  const width = Math.max(320, Math.round(rw * toWa.width));
  const height = Math.max(240, Math.round(rh * toWa.height));
  return {
    x: Math.round(toWa.x + rx * toWa.width),
    y: Math.round(toWa.y + ry * toWa.height),
    width: Math.min(width, toWa.width),
    height: Math.min(height, toWa.height),
  };
}

function createWindowResolutionState(options) {
  const opts = options || {};
  const getWindow = opts.getWindow || (() => null);
  const getDisplay = opts.getDisplay || (() => null);
  const schedule = opts.schedule || ((fn, ms) => setTimeout(fn, ms));
  const now = opts.now || (() => Date.now());
  const retryDelays = opts.retryDelays || [0, 150, 400, 900];

  let originalState = null;   // {bounds, normalBounds, maximized, workArea}
  let previousOriginalState = null;
  let appliedState = null;    // state user left on the applied resolution
  let appliedMode = null;
  let pending = null;         // 'applied' | 'original' waiting for display metrics
  let adjustingUntil = 0;
  let generation = 0;

  function win() {
    const w = getWindow();
    return w && !(typeof w.isDestroyed === 'function' && w.isDestroyed()) ? w : null;
  }
  function display() {
    try { return getDisplay() || null; } catch (e) { return null; }
  }
  function workArea() {
    const d = display();
    return d && d.workArea ? cloneBounds(d.workArea) : null;
  }
  // Electron display bounds are DIP; resolution modes are physical pixels.
  function displayMatchesMode(mode) {
    if (!mode) return true;
    const d = display();
    if (!d || !d.bounds) return false;
    const scale = Number(d.scaleFactor || 1) || 1;
    return Math.abs(Math.round(d.bounds.width * scale) - mode.width) <= 2 &&
      Math.abs(Math.round(d.bounds.height * scale) - mode.height) <= 2;
  }
  function capture() {
    const w = win();
    if (!w || w.isMinimized() || (typeof w.isVisible === 'function' && !w.isVisible())) return null;
    return {
      bounds: cloneBounds(w.getBounds()),
      normalBounds: typeof w.getNormalBounds === 'function' ? cloneBounds(w.getNormalBounds()) : cloneBounds(w.getBounds()),
      maximized: !!w.isMaximized(),
      fullScreen: typeof w.isFullScreen === 'function' ? !!w.isFullScreen() : false,
      workArea: workArea(),
    };
  }
  function markAdjusting() { adjustingUntil = now() + 1200; }
  function isAdjusting() { return now() < adjustingUntil; }

  function applyBounds(w, bounds) {
    if (!bounds || sameBounds(cloneBounds(w.getBounds()), bounds)) return;
    markAdjusting();
    try { w.setBounds(bounds); } catch (e) {}
  }
  function applyMaximized(w, wa) {
    // Fill the work area first, then maximize: on Windows the window may
    // have been unmaximized by the mode change with stale normal bounds,
    // and maximize() alone can restore to the old size in the corner.
    if (wa) applyBounds(w, wa);
    if (!w.isMaximized()) {
      markAdjusting();
      try { w.maximize(); } catch (e) {}
    }
  }

  function targetAppliedBounds(wa) {
    if (appliedState && sameState(originalState, previousOriginalState) && !appliedState.maximized) {
      return cloneBounds(appliedState.bounds);
    }
    if (!originalState) return wa;
    return scaleBounds(originalState.bounds, originalState.workArea, wa);
  }
  function wantAppliedMaximized() {
    if (appliedState && sameState(originalState, previousOriginalState)) return !!appliedState.maximized;
    return !!(originalState && originalState.maximized);
  }

  function doApplyApplied(finalAttempt) {
    const w = win();
    if (!w || !appliedMode) return true;
    if (w.isMinimized() || (typeof w.isVisible === 'function' && !w.isVisible())) { pending = 'applied'; return true; }
    if (typeof w.isFullScreen === 'function' && w.isFullScreen()) { pending = null; return true; }
    if (!finalAttempt && !displayMatchesMode(appliedMode)) return false;
    const wa = workArea();
    if (!wa) return finalAttempt;
    if (wantAppliedMaximized()) {
      if (w.isFocused && w.isFocused()) applyMaximized(w, wa);
      else applyBounds(w, wa); // never steal focus to maximize
    } else {
      if (w.isMaximized()) { markAdjusting(); try { w.unmaximize(); } catch (e) {} }
      applyBounds(w, targetAppliedBounds(wa));
    }
    pending = null;
    return true;
  }
  function doApplyOriginal(finalAttempt, originalMode) {
    const w = win();
    if (!w || !originalState) return true;
    if (w.isMinimized() || (typeof w.isVisible === 'function' && !w.isVisible())) { pending = 'original'; return true; }
    if (typeof w.isFullScreen === 'function' && w.isFullScreen()) { pending = null; return true; }
    if (!finalAttempt && originalMode && !displayMatchesMode(originalMode)) return false;
    if (originalState.maximized) {
      // Bounds first (full original work area). maximize() can activate the
      // window on Windows, so only call it while we already have focus;
      // after Alt+Tab away the full-size bounds sit behind the other program
      // and onWindowShown() maximizes when the user comes back.
      applyBounds(w, originalState.bounds);
      if (w.isFocused && w.isFocused() && !w.isMaximized()) {
        markAdjusting();
        try { w.maximize(); } catch (e) {}
      } else if (!w.isMaximized()) {
        pending = 'original-maximize';
      }
    } else {
      if (w.isMaximized()) { markAdjusting(); try { w.unmaximize(); } catch (e) {} }
      applyBounds(w, originalState.bounds);
    }
    if (pending !== 'original-maximize') pending = null;
    return true;
  }
  function runWithRetries(kind, mode) {
    const gen = ++generation;
    pending = kind;
    retryDelays.forEach((delay, i) => {
      schedule(() => {
        if (gen !== generation) return;
        const finalAttempt = i === retryDelays.length - 1;
        const done = kind === 'applied' ? doApplyApplied(finalAttempt) : doApplyOriginal(finalAttempt, mode);
        if (done) generation++; // stop later retries once settled
      }, delay);
    });
  }

  return {
    // Called by the resolution controller around real mode switches.
    beforeApply() {
      const captured = capture();
      if (captured && !captured.fullScreen) {
        previousOriginalState = originalState;
        originalState = captured;
      }
      markAdjusting();
    },
    afterApply(mode) {
      appliedMode = mode ? { width: mode.width, height: mode.height } : appliedMode;
      runWithRetries('applied', appliedMode);
    },
    beforeRestore() {
      // Only trust the capture while the screen is still in the applied
      // mode; after a silent revert the bounds may already be clamped to
      // the original screen and must not overwrite the wide-screen state.
      if (appliedMode && displayMatchesMode(appliedMode)) {
        const captured = capture();
        if (captured && !captured.fullScreen) appliedState = captured;
      }
      generation++; // cancel pending apply retries
      markAdjusting();
    },
    afterRestore(originalMode) {
      appliedMode = null;
      runWithRetries('original', originalMode || null);
    },
    applyFailed() {
      // The screen may have blacked out and come back; put the window back
      // to the state it had on the original resolution.
      appliedMode = null;
      runWithRetries('original', null);
    },
    // Focus/show/restore: finish a deferred maximize/bounds once visible.
    onWindowShown() {
      const w = win();
      if (!w || w.isMinimized()) return;
      if (pending === 'applied' && appliedMode) { runWithRetries('applied', appliedMode); return; }
      if (pending === 'original' || pending === 'original-maximize') {
        if (originalState && originalState.maximized && !w.isMaximized()) {
          applyBounds(w, originalState.bounds);
          markAdjusting();
          try { w.maximize(); } catch (e) {}
        } else if (pending === 'original') {
          doApplyOriginal(true, null);
        }
        pending = null;
      }
    },
    onDisplayMetricsChanged() {
      if (pending === 'applied' && appliedMode) runWithRetries('applied', appliedMode);
      else if (pending === 'original') runWithRetries('original', null);
    },
    // User pressed restore-down while on the wide screen: normal bounds are
    // still the small original-resolution size, so scale them up instead of
    // dropping a 1024 window into the 1920 corner. Returns true if handled.
    handleUnmaximize() {
      const w = win();
      if (!w || isAdjusting()) return false;
      if (!appliedMode || !originalState) return false;
      const wa = workArea();
      if (!wa) return false;
      const normal = typeof w.getNormalBounds === 'function' ? cloneBounds(w.getNormalBounds()) : null;
      const stale = normal && originalState.normalBounds &&
        Math.abs(normal.width - originalState.normalBounds.width) <= 4 &&
        Math.abs(normal.height - originalState.normalBounds.height) <= 4;
      if (!stale) return false;
      const scaled = scaleBounds(originalState.normalBounds, originalState.workArea, wa);
      // Center the scaled restored window in the wide work area.
      scaled.x = wa.x + Math.round((wa.width - scaled.width) / 2);
      scaled.y = wa.y + Math.round((wa.height - scaled.height) / 2);
      applyBounds(w, scaled);
      return true;
    },
    isAdjusting,
    _test: {
      get originalState() { return originalState; },
      get appliedState() { return appliedState; },
      get pending() { return pending; },
    },
  };
}

module.exports = { createWindowResolutionState, scaleBounds, sameBounds };
