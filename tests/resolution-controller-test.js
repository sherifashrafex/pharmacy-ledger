'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createResolutionController } = require('../desktop/resolution-controller');

const original = { width: 1024, height: 768, refresh: 60, bits: 32, x: 0, y: 0 };
const wide = { width: 1920, height: 1080, refresh: 60, bits: 32 };

function mockHelper(state) {
  return async (action, payload) => {
    state.calls.push([action, payload]);
    if (action === 'displays') {
      return { ok: true, displays: state.displays || [{ device: '\\\\.\\DISPLAY1', primary: true, current: state.current }] };
    }
    if (action === 'current') return { ok: true, device: payload.device, current: state.current };
    if (action === 'modes') return { ok: true, device: payload.device, current: state.current, modes: [original, wide] };
    if (action === 'set') {
      if (state.setResult) return state.setResult;
      if (state.unsupported) return { ok: false, supported: false, error: 'unsupported resolution' };
      state.current = { ...payload, x: 0, y: 0 };
      return { ok: true, supported: true, device: payload.device, before: original, chosen: payload, after: state.current, code: 0,
        attempts: [{ refresh: payload.refresh || 60, bits: payload.bits || 32, interlaced: false, testCode: 0, setCode: 0, after: state.current }] };
    }
    if (action === 'restore') {
      state.current = { ...payload, x: 0, y: 0 };
      return { ok: true, supported: true, device: payload.device, chosen: payload, after: state.current };
    }
    throw new Error('unexpected action ' + action);
  };
}

function fixture(extra, debounceMs, verifyDelayMs) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'resolution-trial-'));
  const recoveryPath = path.join(dir, 'recovery.json');
  const state = { current: { ...original }, calls: [], ...(extra || {}) };
  let watchdogKills = 0;
  const controller = createResolutionController({
    helper: mockHelper(state),
    recoveryPath,
    platform: 'win32',
    pid: 4242,
    debounceMs: debounceMs == null ? 0 : debounceMs,
    verifyDelayMs: verifyDelayMs == null ? 0 : verifyDelayMs,
    getDisplay: () => ({ bounds: { x: 0, y: 0, width: 1024, height: 768 }, scaleFactor: 1 }),
    startWatchdog: () => ({ kill() { watchdogKills++; } }),
  });
  return { controller, state, recoveryPath, watchdogKills: () => watchdogKills };
}

(async () => {
  // Default off: focus alone never changes the screen.
  {
    const f = fixture();
    await f.controller.setFocused(true);
    assert.deepStrictEqual(f.state.current, original);
    assert.strictEqual(f.state.calls.filter(c => c[0] === 'set').length, 0);
  }

  // Focus applies, switching away restores, returning applies again.
  {
    const f = fixture();
    await f.controller.setDesired(wide);
    assert.deepStrictEqual(f.state.current, original, 'unfocused desired mode must not apply');
    await f.controller.setFocused(true);
    assert.strictEqual(f.state.current.width, 1920);
    assert.ok(fs.existsSync(f.recoveryPath), 'recovery record exists while applied');
    await f.controller.setFocused(false);
    assert.deepStrictEqual(
      { width: f.state.current.width, height: f.state.current.height },
      { width: 1024, height: 768 },
      'switching to another program restores 1024x768'
    );
    assert.ok(!fs.existsSync(f.recoveryPath));
    assert.strictEqual(f.watchdogKills(), 1);
    await f.controller.setFocused(true);
    assert.strictEqual(f.state.current.width, 1920, 'returning reapplies 1920');
    await f.controller.close();
    assert.strictEqual(f.state.current.width, 1024, 'close restores original');
  }

  // A different user with no choice restores; choosing again reapplies.
  {
    const f = fixture();
    await f.controller.setFocused(true);
    await f.controller.setDesired(wide);
    assert.strictEqual(f.state.current.width, 1920);
    await f.controller.setDesired(null);
    assert.strictEqual(f.state.current.width, 1024);
    await f.controller.setDesired(wide);
    assert.strictEqual(f.state.current.width, 1920);
  }

  // Unsupported mode leaves the original untouched and reports safely.
  {
    const f = fixture({ unsupported: true });
    await f.controller.setFocused(true);
    const st = await f.controller.setDesired(wide);
    assert.deepStrictEqual(f.state.current, original);
    assert.strictEqual(st.unsupported, true);
    assert.strictEqual(st.applied, null);
  }

  // Startup guard restores only the exact mode left by a crashed trial.
  {
    const f = fixture();
    f.state.current = { ...wide, x: 0, y: 0 };
    fs.writeFileSync(f.recoveryPath, JSON.stringify({
      version: 1, pid: 999, device: '\\\\.\\DISPLAY1', original, applied: wide,
    }));
    const r = await f.controller.recoverOnStartup();
    assert.strictEqual(r.recovered, true);
    assert.strictEqual(f.state.current.width, 1024);
    assert.ok(!fs.existsSync(f.recoveryPath));
  }

  // Startup guard does not override a mode changed by the user/other software.
  {
    const f = fixture();
    f.state.current = { width: 1366, height: 768, refresh: 60, bits: 32, x: 0, y: 0 };
    fs.writeFileSync(f.recoveryPath, JSON.stringify({
      version: 1, pid: 999, device: '\\\\.\\DISPLAY1', original, applied: wide,
    }));
    const r = await f.controller.recoverOnStartup();
    assert.strictEqual(r.recovered, false);
    assert.strictEqual(r.reason, 'changed-by-something-else');
    assert.strictEqual(f.state.current.width, 1366);
  }

  // Ambiguous multi-display mapping fails safe with no change.
  {
    const f = fixture({
      displays: [
        { device: '\\\\.\\DISPLAY1', primary: true, current: original },
        { device: '\\\\.\\DISPLAY2', primary: false, current: { ...wide, x: 1024, y: 0 } },
      ],
    });
    // Window bounds deliberately do not identify either display.
    const c = createResolutionController({
      helper: mockHelper(f.state), recoveryPath: f.recoveryPath, platform: 'win32', debounceMs: 0,
      getDisplay: () => ({ bounds: { x: -5000, y: -5000 }, scaleFactor: 1 }),
    });
    await c.setFocused(true);
    const st = await c.setDesired(wide);
    assert.deepStrictEqual(f.state.current, original);
    assert.match(st.error, /أكتر من شاشة/);
    assert.strictEqual(f.state.calls.filter(x => x[0] === 'set').length, 0);
  }

  // Regression (Sherif, real Windows): helper enumeration returned no
  // displays ("no attached display found") because PowerShell passed ""
  // instead of NULL to EnumDisplayDevices. The helper now passes IntPtr.Zero;
  // guard the source so the $null form never comes back.
  {
    const ps = fs.readFileSync(path.join(__dirname, '..', 'desktop', 'resolution-helper.ps1'), 'utf8');
    assert.ok(!/EnumDisplayDevices\(\$null/.test(ps), 'helper must not pass $null to EnumDisplayDevices');
    assert.match(ps, /EnumDisplayDevices\(\[IntPtr\]::Zero/, 'helper enumerates adapters with true NULL');
  }

  // Empty enumeration + Electron sees exactly one screen: safe fallback to
  // the primary adapter name applies and restores.
  {
    const f = fixture({ displays: [] });
    const c = createResolutionController({
      helper: mockHelper(f.state), recoveryPath: f.recoveryPath, platform: 'win32', debounceMs: 0,
      getDisplay: () => ({ bounds: { x: 0, y: 0, width: 1024, height: 768 }, scaleFactor: 1, displayCount: 1 }),
    });
    await c.setFocused(true);
    const st = await c.setDesired(wide);
    assert.strictEqual(st.error, '');
    assert.strictEqual(f.state.current.width, 1920, 'single-screen fallback applies 1920');
    const setCall = f.state.calls.find(x => x[0] === 'set');
    assert.strictEqual(setCall[1].device, '\\\\.\\DISPLAY1');
    await c.setFocused(false);
    assert.strictEqual(f.state.current.width, 1024, 'single-screen fallback restores 1024');
  }

  // Empty enumeration + several screens (or unknown count): never guess.
  for (const displayCount of [2, undefined]) {
    const f = fixture({ displays: [] });
    const c = createResolutionController({
      helper: mockHelper(f.state), recoveryPath: f.recoveryPath, platform: 'win32', debounceMs: 0,
      getDisplay: () => ({ bounds: { x: 0, y: 0, width: 1024, height: 768 }, scaleFactor: 1, displayCount }),
    });
    await c.setFocused(true);
    const st = await c.setDesired(wide);
    assert.deepStrictEqual(f.state.current, original, 'no guess with displayCount=' + displayCount);
    assert.match(st.error, /ما قدرناش نتعرف على الشاشة/);
    assert.strictEqual(f.state.calls.filter(x => x[0] === 'set').length, 0);
  }

  // Regression (Sherif, real Windows): choosing 1920 in the native select
  // produced "reply was never sent" because a focus/blur enqueue inside the
  // 120ms debounce cleared the timer and orphaned setDesired's promise.
  // Every coalesced caller must reply, in either event order.
  for (const order of ['desired-first', 'focus-first']) {
    const f = fixture(null, 120);
    const calls = order === 'desired-first'
      ? [f.controller.setDesired(wide), f.controller.setFocused(true)]
      : [f.controller.setFocused(true), f.controller.setDesired(wide)];
    const replies = await Promise.race([
      Promise.all(calls),
      new Promise((_, reject) => setTimeout(() => reject(new Error(order + ': IPC reply never sent')), 2000)),
    ]);
    assert.strictEqual(replies.length, 2, order + ': both callers replied');
    assert.strictEqual(f.state.current.width, 1920, order + ': coalesced choice applied');
    assert.strictEqual(replies[1].applied.width, 1920, order + ': reply carries applied mode');
    await f.controller.close();
    assert.strictEqual(f.state.current.width, 1024, order + ': close restores');
  }

  // A pending debounced caller also replies when close() beats its timer.
  {
    const f = fixture(null, 120);
    const pending = f.controller.setDesired(wide);
    const closed = f.controller.close();
    const [st] = await Promise.race([
      Promise.all([pending, closed]),
      new Promise((_, reject) => setTimeout(() => reject(new Error('close orphaned pending reply')), 2000)),
    ]);
    assert.strictEqual(st.applied, null);
    assert.deepStrictEqual(
      { width: f.state.current.width, height: f.state.current.height },
      { width: 1024, height: 768 }
    );
  }


  // Regression (Sherif, fix2 on real Windows): screen blacked out, then the
  // resolution silently reverted with no error. Cause: CDS_FULLSCREEN modes
  // are owned by the setting process and Windows auto-restores them when it
  // exits; the one-shot helper exited immediately. The helper must now hold
  // the mode (hold action + stdin restore) and main must keep it alive.
  {
    const ps = fs.readFileSync(path.join(__dirname, '..', 'desktop', 'resolution-helper.ps1'), 'utf8');
    const main = fs.readFileSync(path.join(__dirname, '..', 'desktop', 'main.js'), 'utf8');
    assert.match(ps, /'hold'/, 'helper has a hold action');
    assert.match(ps, /\[Console\]::In\.ReadLine\(\)/, 'holder waits on stdin instead of exiting');
    assert.match(ps, /Get-CandidateModes/, 'helper ranks refresh candidates');
    assert.match(ps, /attempts/, 'helper reports every candidate attempt');
    assert.match(ps, /tested/, 'mode list contains only CDS_TEST-tested resolutions');
    assert.match(ps, /Set-Mode \$Dev \$mode \$true/, 'listed modes are validated before display');
    assert.match(ps, /بدائل مبنية من الوضع الحالي/, 'synthetic candidates cover unenumerated scaled modes');
    assert.match(main, /resolutionHelperArgs\('hold'/, 'main spawns the holder for set');
    assert.match(main, /child\.stdin\.write\('restore\\n'\)/, 'main restores through the holder stdin');
    assert.match(main, /invalidateApplied/, 'holder death is reported, not silent');
    assert.ok(!/display mode change failed' \}\)/.test(ps), 'no leftover fragment in helper tail');
  }

  // Failure diagnostic is Arabic and carries device, candidates and codes.
  {
    const f = fixture({ setResult: {
      ok: false, supported: false, device: '\\\\.\\DISPLAY1', before: original,
      requested: wide, chosen: wide, after: original, code: -2,
      attempts: [
        { refresh: 60, bits: 32, interlaced: false, testCode: -2, setCode: null, after: null },
        { refresh: 59, bits: 32, interlaced: false, testCode: -1, setCode: null, after: null },
      ],
      error: 'display mode change failed',
    }});
    await f.controller.setFocused(true);
    const st = await f.controller.setDesired(wide);
    assert.strictEqual(st.applied, null);
    assert.match(st.error, /ما اتطبقتش 1920×1080/);
    assert.match(st.error, /DISPLAY1/);
    assert.match(st.error, /60Hz\/32bit: اختبار كود -2 \(وضع غير مدعوم\)/);
    assert.match(st.error, /59Hz\/32bit: اختبار كود -1/);
    assert.match(st.error, /الشاشة دلوقتي 1024×768/);
  }

  // Driver claims success but the screen is not in the requested mode:
  // treated as failure with a diagnostic, never as applied.
  {
    const f = fixture({ setResult: {
      ok: true, supported: true, device: '\\\\.\\DISPLAY1', before: original,
      requested: wide, chosen: wide, after: original, code: 0,
      attempts: [{ refresh: 60, bits: 32, interlaced: false, testCode: 0, setCode: 0, after: original }],
    }});
    await f.controller.setFocused(true);
    const st = await f.controller.setDesired(wide);
    assert.strictEqual(st.applied, null, 'after-mismatch must not count as applied');
    assert.match(st.error, /لكن الشاشة فضلت 1024×768/);
  }

  // Silent revert after a successful apply is caught by delayed verification,
  // reported in Arabic, and does not flicker-loop on reconcile.
  {
    const f = fixture(null, 0, 10);
    await f.controller.setFocused(true);
    const st = await f.controller.setDesired(wide);
    assert.strictEqual(st.applied.width, 1920);
    assert.match(st.diagnostic, /اتطبقت 1920×1080/);
    f.state.current = { ...original }; // Windows reverted behind our back
    await new Promise(r => setTimeout(r, 60));
    const after = f.controller.status();
    assert.strictEqual(after.applied, null);
    assert.match(after.error, /رجعت لوحدها لـ1024×768/);
    const setCalls = f.state.calls.filter(c => c[0] === 'set').length;
    await f.controller.reconcile();
    assert.strictEqual(f.state.calls.filter(c => c[0] === 'set').length, setCalls,
      'guard prevents an immediate re-apply flicker loop');
    assert.match(f.controller.status().error, /رجعت لوحدها/);
  }

  // Holder death invalidates applied state with an Arabic message; a fresh
  // focus event clears the guard and reapplies.
  {
    const f = fixture();
    await f.controller.setFocused(true);
    await f.controller.setDesired(wide);
    assert.strictEqual(f.state.current.width, 1920);
    f.state.current = { ...original };
    const st = f.controller.invalidateApplied('عملية تثبيت الدقة وقفت، فالويندوز رجّع الشاشة لدقتها الأصلية لوحده.');
    assert.strictEqual(st.applied, null);
    assert.match(st.error, /عملية تثبيت الدقة وقفت/);
    await f.controller.setFocused(false);
    await f.controller.setFocused(true);
    assert.strictEqual(f.state.current.width, 1920, 'returning focus reapplies after holder death');
    await f.controller.close();
  }

  console.log('resolution-controller-test: PASS');
})().catch(err => {
  console.error(err);
  process.exit(1);
});
