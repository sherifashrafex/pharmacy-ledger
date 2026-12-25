'use strict';

const fs = require('fs');
const path = require('path');

function normalizeMode(mode) {
  if (!mode) return null;
  const width = Number(mode.width), height = Number(mode.height);
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 640 || height < 480) return null;
  const refresh = Number(mode.refresh || 0), bits = Number(mode.bits || 32);
  return {
    width, height,
    refresh: Number.isInteger(refresh) && refresh > 0 ? refresh : 0,
    bits: Number.isInteger(bits) && bits >= 24 ? bits : 32,
  };
}

function sameSize(a, b) {
  return !!a && !!b && Number(a.width) === Number(b.width) && Number(a.height) === Number(b.height);
}

const DISP_CHANGE_TEXT = {
  0: 'نجاح', 1: 'محتاج إعادة تشغيل', '-1': 'تعريف الشاشة رفض الوضع',
  '-2': 'وضع غير مدعوم', '-3': 'ما قدرش يكتب الإعدادات', '-4': 'أعلام غير صالحة',
  '-5': 'معامل غير صالح', '-6': 'وضع الشاشتين غير صالح',
};
function codeText(code) {
  if (code == null) return '';
  return 'كود ' + code + ' (' + (DISP_CHANGE_TEXT[String(code)] || 'سبب غير معروف من الويندوز') + ')';
}
function modeText(m) {
  if (!m) return 'غير معروف';
  let t = m.width + '×' + m.height;
  if (m.refresh) t += ' بمعدل ' + m.refresh + 'Hz';
  if (m.bits) t += ' و' + m.bits + 'bit';
  return t;
}
// Arabic diagnostic built from the helper's structured result: device,
// before/chosen/after modes, every refresh candidate tried, and the exact
// ChangeDisplaySettingsEx return codes. Never a silent failure again.
function diagnosticText(result, wanted) {
  const r = result || {};
  const device = r.device || 'الشاشة';
  const target = wanted || r.requested || r.chosen;
  const attempts = Array.isArray(r.attempts) ? r.attempts : [];
  const tried = attempts.map(a => {
    let t = a.refresh + 'Hz/' + a.bits + 'bit' + (a.interlaced ? ' متداخل' : '');
    if (a.testCode != null) t += ': اختبار ' + codeText(a.testCode);
    if (a.setCode != null) t += '، تطبيق ' + codeText(a.setCode);
    if (a.setCode === 0 && a.after && target &&
        (Number(a.after.width) !== Number(target.width) || Number(a.after.height) !== Number(target.height))) {
      t += '، لكن الشاشة فضلت ' + modeText(a.after);
    }
    return t;
  }).join('؛ ');
  if (r.ok) {
    return 'اتطبقت ' + modeText(r.after || r.chosen || target) + ' على ' + device +
      '، وكود الويندوز ' + codeText(r.code == null ? 0 : r.code) +
      (tried ? '. المحاولات: ' + tried : '') + '.';
  }
  return 'ما اتطبقتش ' + modeText(target) + ' على ' + device +
    (r.before ? '؛ قبلها كانت ' + modeText(r.before) : '') +
    (tried ? '. جرّبنا: ' + tried : '. الشاشة ما عرضتش الوضع ده أصلًا') +
    '؛ الشاشة دلوقتي ' + modeText(r.after || r.before) + '.';
}

function sameMode(a, b) {
  return sameSize(a, b) &&
    (!a.refresh || !b.refresh || Number(a.refresh) === Number(b.refresh)) &&
    (!a.bits || !b.bits || Number(a.bits) === Number(b.bits));
}

function createResolutionController(options) {
  const opts = options || {};
  const helper = opts.helper;
  const recoveryPath = opts.recoveryPath;
  const platform = opts.platform || process.platform;
  const pid = opts.pid || process.pid;
  const getDisplay = opts.getDisplay || (() => null);
  const onStatus = opts.onStatus || (() => {});
  const startWatchdog = opts.startWatchdog || (() => null);
  // Window-state hooks (trial fix4): carry bounds/maximized across switches.
  // A hook failure must never break the resolution switch itself.
  const hook = (name, ...args) => { try { if (opts[name]) opts[name](...args); } catch (e) {} };
  const debounceMs = opts.debounceMs == null ? 120 : opts.debounceMs;
  const verifyDelayMs = opts.verifyDelayMs == null ? 1500 : opts.verifyDelayMs;

  let desired = null;
  let focused = false;
  let suppressed = 0;
  let applied = null;
  let appliedDevice = '';
  let original = null;
  let originalDevice = '';
  let lastError = '';
  let lastDiagnostic = '';
  let verifyTimer = null;
  let holderGuard = null; // {key, at, message}: no flicker loop after a silent revert
  let unsupported = false;
  let queue = Promise.resolve();
  let timer = null;
  let waiters = [];
  let watchdog = null;
  let closed = false;

  function status() {
    return {
      supported: platform === 'win32',
      desired, focused, applied, original,
      device: appliedDevice || originalDevice || '',
      unsupported, error: lastError, diagnostic: lastDiagnostic,
    };
  }

  function emit() {
    try { onStatus(status()); } catch (e) {}
    return status();
  }

  function writeRecovery() {
    if (!recoveryPath || !applied || !original || !appliedDevice) return;
    fs.mkdirSync(path.dirname(recoveryPath), { recursive: true });
    const tmp = recoveryPath + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify({
      version: 1, pid, device: appliedDevice, original, applied, at: Date.now(),
    }));
    fs.renameSync(tmp, recoveryPath);
  }

  function clearRecovery() {
    if (!recoveryPath) return;
    try { fs.unlinkSync(recoveryPath); } catch (e) {}
    try { fs.unlinkSync(recoveryPath + '.tmp'); } catch (e) {}
  }

  function stopWatchdog() {
    if (watchdog && typeof watchdog.kill === 'function') {
      try { watchdog.kill(); } catch (e) {}
    }
    watchdog = null;
  }

  function ensureWatchdog() {
    if (watchdog || !applied) return;
    try { watchdog = startWatchdog({ pid, recoveryPath, device: appliedDevice, original, applied }); }
    catch (e) { watchdog = null; }
  }

  async function chooseDevice() {
    const r = await helper('displays', {});
    const displays = (r && r.displays) || [];
    if (!displays.length) {
      // Last-resort fallback: Electron itself sees exactly one screen, so
      // there is no other screen we could change by mistake. The standard
      // primary adapter name is validated by the helper's current/set calls
      // before anything changes; if it does not answer, nothing is applied.
      const d = getDisplay() || {};
      if (Number(d.displayCount) === 1) {
        const bounds = d.bounds || {};
        const scale = Number(d.scaleFactor || 1) || 1;
        return {
          device: '\\\\.\\DISPLAY1', primary: true,
          current: {
            x: Math.round(Number(bounds.x || 0) * scale),
            y: Math.round(Number(bounds.y || 0) * scale),
            width: Math.round(Number(bounds.width || 0) * scale),
            height: Math.round(Number(bounds.height || 0) * scale),
          },
        };
      }
      throw new Error('ما قدرناش نتعرف على الشاشة اللي البرنامج مفتوح عليها');
    }
    if (displays.length === 1) return displays[0];

    const d = getDisplay() || {};
    const bounds = d.bounds || {};
    const scale = Number(d.scaleFactor || 1) || 1;
    const px = Math.round(Number(bounds.x || 0) * scale);
    const py = Math.round(Number(bounds.y || 0) * scale);
    const exact = displays.filter(x => x.current &&
      Math.abs(Number(x.current.x || 0) - px) <= 2 &&
      Math.abs(Number(x.current.y || 0) - py) <= 2);
    if (exact.length === 1) return exact[0];

    const primary = displays.filter(x => x.primary);
    const windowOnPrimary = primary.length === 1 && primary[0].current &&
      px >= Number(primary[0].current.x || 0) &&
      py >= Number(primary[0].current.y || 0) &&
      px < Number(primary[0].current.x || 0) + Number(primary[0].current.width || 0) &&
      py < Number(primary[0].current.y || 0) + Number(primary[0].current.height || 0);
    if (windowOnPrimary) return primary[0];
    throw new Error('في أكتر من شاشة وما قدرناش نحدد شاشة البرنامج بثقة');
  }

  async function restoreApplied(reason) {
    if (!applied) return true;
    const device = appliedDevice;
    const target = original;
    hook('onBeforeRestore', applied, target);
    let result = null;
    try {
      result = await helper('restore', { device, ...target });
    } catch (e) {
      lastError = String((e && e.message) || e);
    }
    if (!result || !result.ok) {
      lastDiagnostic = result ? diagnosticText(result, target) : lastDiagnostic;
      lastError = lastDiagnostic || 'ما قدرناش نرجّع الدقة الأصلية ' + modeText(target) + ' على ' + device + '؛ جرّب تقفل البرنامج أو تغيّرها من إعدادات الويندوز.';
      emit();
      return false;
    }
    applied = null;
    appliedDevice = '';
    original = null;
    originalDevice = '';
    hook('onAfterRestore', target);
    lastError = '';
    lastDiagnostic = result ? diagnosticText(result, target) : lastDiagnostic;
    unsupported = false;
    stopWatchdog();
    clearRecovery();
    emit();
    return true;
  }

  function scheduleVerify(device, wanted) {
    if (verifyTimer) clearTimeout(verifyTimer);
    if (!(verifyDelayMs > 0)) return;
    verifyTimer = setTimeout(async () => {
      verifyTimer = null;
      if (closed || !focused || suppressed > 0 || !applied || appliedDevice !== device || !sameSize(desired, wanted)) return;
      let current = null;
      try {
        const r = await helper('current', { device });
        current = normalizeMode(r && r.current);
      } catch (e) { return; }
      if (!current || sameSize(current, wanted)) return;
      // The screen silently reverted after reporting success (the fix2
      // failure: black screen, then back to the original with no error).
      const message = 'الشاشة رجعت لوحدها لـ' + modeText(current) + ' على ' + device +
        ' بعد ما اتطبقت ' + modeText(wanted) + '؛ وقفنا المحاولة عشان ما تومضش كل شوية. ' +
        'اختار الدقة من جديد أو بدّل لبرنامج تاني وارجع عشان نحاول تاني.';
      holderGuard = { key: device + ':' + wanted.width + 'x' + wanted.height, at: Date.now(), message };
      try { await restoreApplied('verify-reverted'); } catch (e) {}
      applied = null; appliedDevice = '';
      lastError = message;
      lastDiagnostic = message;
      emit();
    }, verifyDelayMs);
    if (verifyTimer.unref) verifyTimer.unref();
  }

  async function applyDesired() {
    const display = await chooseDevice();
    const device = display.device;

    if (applied && appliedDevice !== device) {
      const restored = await restoreApplied('display-changed');
      if (!restored) return false;
    }
    if (applied && sameMode(applied, desired)) return true;
    if (applied && !sameMode(applied, desired)) {
      const restored = await restoreApplied('desired-changed');
      if (!restored) return false;
    }

    const guardKey = device + ':' + desired.width + 'x' + desired.height;
    if (holderGuard && holderGuard.key === guardKey && Date.now() - holderGuard.at < 30000) {
      throw new Error(holderGuard.message);
    }
      const currentResult = await helper('current', { device });
    if (!currentResult || !currentResult.ok || !currentResult.current) {
      throw new Error((currentResult && currentResult.error) || 'current resolution unavailable');
    }
    const current = normalizeMode(currentResult.current);
    if (!original || originalDevice !== device) {
      original = current;
      originalDevice = device;
    }

    if (sameSize(current, desired)) {
      hook('onBeforeApply', desired, current);
      applied = { ...desired, refresh: current.refresh, bits: current.bits };
      appliedDevice = device;
      unsupported = false;
      lastError = '';
      lastDiagnostic = 'الشاشة أصلًا على ' + modeText(current) + ' على ' + device + '، فما احتاجناش نبدّل.';
      writeRecovery();
      ensureWatchdog();
      hook('onAfterApply', applied, original);
      emit();
      return true;
    }

    // Record the intended temporary mode before changing it. If the process dies
    // during the switch, the watchdog/startup guard knows what to undo.
    applied = { ...desired };
    appliedDevice = device;
    writeRecovery();
    hook('onBeforeApply', desired, current);

    const result = await helper('set', { device, ...desired });
    const afterMode = result && normalizeMode(result.after);
    if (!result || !result.ok || (afterMode && !sameSize(afterMode, desired))) {
      applied = null;
      appliedDevice = '';
      original = null;
      originalDevice = '';
      hook('onApplyFailed', desired, original);
      unsupported = !!(result && result.supported === false);
      lastDiagnostic = result ? diagnosticText(result, desired)
        : 'ما اتطبقتش ' + modeText(desired) + ' على ' + device + '؛ مساعد الدقة ما ردش، والشاشة فضلت على أصلها.';
      lastError = lastDiagnostic;
      clearRecovery();
      emit();
      return false;
    }

    applied = normalizeMode(result.after || result.chosen || desired);
    appliedDevice = device;
    unsupported = false;
    lastError = '';
    lastDiagnostic = diagnosticText(result, desired);
    writeRecovery();
    ensureWatchdog();
    hook('onAfterApply', applied, original);
    scheduleVerify(device, { ...desired });
    emit();
    return true;
  }

  async function reconcileNow() {
    if (platform !== 'win32') { emit(); return status(); }
    try {
      const shouldApply = !closed && focused && !!desired;
      if (shouldApply) await applyDesired();
      else if (applied && suppressed === 0) await restoreApplied(closed ? 'closed' : 'not-focused');
      else emit();
    } catch (e) {
      lastError = String((e && e.message) || e);
      // A failed identification/helper call must not leave a known applied mode behind.
      if (applied && (!focused || closed)) {
        try { await restoreApplied('error'); } catch (x) {}
      }
      emit();
    }
    return status();
  }

  function enqueue(immediate) {
    // Coalesce rapid focus/desired changes (a native Windows <select> can blur
    // and refocus around onchange), but never orphan an earlier caller: every
    // waiter is resolved with the status produced by the coalesced reconcile.
    // Orphaning one left Electron's invoke() with "reply was never sent".
    const promise = new Promise(resolve => { waiters.push(resolve); });
    if (timer) { clearTimeout(timer); timer = null; }
    const run = () => {
      const pending = waiters;
      waiters = [];
      queue = queue.then(reconcileNow, reconcileNow);
      queue.then(
        st => pending.forEach(resolve => resolve(st)),
        () => { const st = status(); pending.forEach(resolve => resolve(st)); }
      );
      return queue;
    };
    if (immediate || debounceMs <= 0) run();
    else timer = setTimeout(() => { timer = null; run(); }, debounceMs);
    return promise;
  }

  async function recoverOnStartup() {
    if (platform !== 'win32' || !recoveryPath) return { recovered: false, reason: 'not-windows' };
    let record = null;
    try { record = JSON.parse(fs.readFileSync(recoveryPath, 'utf8')); }
    catch (e) { return { recovered: false, reason: 'no-recovery-record' }; }
    try {
      const device = String(record.device || '');
      const originalMode = normalizeMode(record.original);
      const appliedMode = normalizeMode(record.applied);
      if (!device || !originalMode || !appliedMode) {
        clearRecovery();
        return { recovered: false, reason: 'invalid-recovery-record' };
      }
      const currentResult = await helper('current', { device });
      const current = normalizeMode(currentResult && currentResult.current);
      if (sameSize(current, originalMode)) {
        clearRecovery();
        return { recovered: false, reason: 'already-original' };
      }
      if (!sameSize(current, appliedMode)) {
        // The user or another program changed it after the crash. Do not override them.
        clearRecovery();
        return { recovered: false, reason: 'changed-by-something-else' };
      }
      const result = await helper('restore', { device, ...originalMode });
      if (result && result.ok) {
        clearRecovery();
        return { recovered: true, reason: 'restored-original' };
      }
      lastError = (result && result.error) || 'startup resolution recovery failed';
      emit();
      return { recovered: false, reason: 'restore-failed', error: lastError };
    } catch (e) {
      lastError = String((e && e.message) || e);
      emit();
      return { recovered: false, reason: 'recovery-error', error: lastError };
    }
  }

  async function listModes() {
    if (platform !== 'win32') return { ok: false, supported: false, modes: [], error: 'Windows only' };
    const display = await chooseDevice();
    return helper('modes', { device: display.device });
  }

  return {
    status,
    recoverOnStartup,
    listModes,
    setDesired(mode) {
      holderGuard = null;
      desired = normalizeMode(mode);
      unsupported = false;
      lastError = '';
      return enqueue(false);
    },
    setFocused(value) {
      if (value) holderGuard = null;
      focused = !!value;
      return enqueue(false);
    },
    setSuppressed(value) {
      suppressed = Math.max(0, suppressed + (value ? 1 : -1));
      if (suppressed === 0) return enqueue(false);
      return Promise.resolve(status());
    },
    reconcile() { return enqueue(true); },
    invalidateApplied(message) {
      // The holder process that owned the temporary CDS_FULLSCREEN mode
      // died, so Windows already restored the original. Say so in Arabic
      // and do not immediately re-apply into a black-screen flicker loop.
      if (desired && appliedDevice) {
        holderGuard = { key: appliedDevice + ':' + desired.width + 'x' + desired.height, at: Date.now(), message };
      }
      const orig = original;
      applied = null;
      appliedDevice = '';
      original = null;
      originalDevice = '';
      hook('onAfterRestore', orig);
      lastError = message;
      lastDiagnostic = message;
      stopWatchdog();
      clearRecovery();
      emit();
      return status();
    },
    async close() {
      if (verifyTimer) { clearTimeout(verifyTimer); verifyTimer = null; }
      closed = true;
      focused = false;
      if (timer) { clearTimeout(timer); timer = null; }
      const pending = waiters;
      waiters = [];
      queue = queue.then(reconcileNow, reconcileNow);
      const st = await queue.catch(() => status());
      pending.forEach(resolve => resolve(st));
      return st;
    },
    _test: { normalizeMode, sameMode },
  };
}

module.exports = { createResolutionController, normalizeMode, sameMode, diagnosticText };
