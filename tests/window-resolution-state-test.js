'use strict';

// Regression (Sherif, fix3 on real Windows): resolution became 1920x1080 but
// the window stayed at its old 1024x768 size in the corner instead of
// filling the new screen like the maximized window did before. The window
// bounds/maximized state must travel across every resolution switch.

const assert = require('assert');
const { createWindowResolutionState } = require('../desktop/window-resolution-state');
const { createResolutionController } = require('../desktop/resolution-controller');

const WA_1024 = { x: 0, y: 0, width: 1024, height: 728 };
const WA_1920 = { x: 0, y: 0, width: 1920, height: 1040 };
const MODE_1024 = { width: 1024, height: 768, refresh: 60, bits: 32 };
const MODE_1920 = { width: 1920, height: 1080, refresh: 60, bits: 32 };

function fixture(winOpts) {
  const display = { bounds: { x: 0, y: 0, width: 1024, height: 768 }, workArea: { ...WA_1024 }, scaleFactor: 1 };
  const timers = [];
  let clock = 100000;
  const win = {
    bounds: { ...WA_1024 }, normalBounds: { x: 128, y: 84, width: 768, height: 560 },
    maximized: true, minimized: false, visible: true, focused: true, fullScreen: false,
    calls: [],
    isDestroyed: () => false,
    isMinimized() { return this.minimized; },
    isVisible() { return this.visible; },
    isMaximized() { return this.maximized; },
    isFullScreen() { return this.fullScreen; },
    isFocused() { return this.focused; },
    getBounds() { return { ...this.bounds }; },
    getNormalBounds() { return { ...this.normalBounds }; },
    setBounds(b) { this.calls.push(['setBounds', { ...b }]); this.bounds = { ...b }; },
    maximize() { this.calls.push(['maximize']); this.maximized = true; this.bounds = { ...display.workArea }; },
    unmaximize() { this.calls.push(['unmaximize']); this.maximized = false; this.bounds = { ...this.normalBounds }; },
    ...(winOpts || {}),
  };
  const state = createWindowResolutionState({
    getWindow: () => win,
    getDisplay: () => display,
    schedule: (fn, ms) => { timers.push({ fn, ms }); },
    now: () => clock,
  });
  return {
    win, display, state,
    advance(ms) { clock += ms; },
    runTimers(upToMs) {
      const due = timers.filter(t => upToMs == null || t.ms <= upToMs)
        .sort((a, b) => a.ms - b.ms);
      due.forEach(t => { timers.splice(timers.indexOf(t), 1); t.fn(); });
    },
    toWide() { display.bounds = { x: 0, y: 0, width: 1920, height: 1080 }; display.workArea = { ...WA_1920 }; },
    toOriginal() { display.bounds = { x: 0, y: 0, width: 1024, height: 768 }; display.workArea = { ...WA_1024 }; },
  };
}

(async () => {
  // 1) Maximized on 1024 -> fills 1920 -> Alt+Tab away restores original
  //    bounds without stealing focus -> returning maximizes again.
  {
    const f = fixture();
    f.state.beforeApply();
    f.toWide();
    // Windows left the window at its old size, unmaximized (Sherif's photo).
    f.win.maximized = false;
    f.win.bounds = { x: 0, y: 0, width: 1024, height: 768 };
    f.state.afterApply(MODE_1920);
    f.runTimers();
    assert.strictEqual(f.win.maximized, true, 'window maximizes on the wide screen');
    assert.deepStrictEqual(f.win.bounds, WA_1920, 'window fills the 1920 work area');

    f.advance(5000);
    f.state.beforeRestore();
    f.toOriginal();
    f.win.focused = false; // user switched to another program
    f.win.maximized = false;
    f.win.bounds = { x: 0, y: 0, width: 1024, height: 768 };
    const callsBefore = f.win.calls.length;
    f.state.afterRestore(MODE_1024);
    f.runTimers();
    assert.deepStrictEqual(f.win.bounds, WA_1024, 'original bounds restored behind the other program');
    assert.ok(!f.win.calls.slice(callsBefore).some(c => c[0] === 'maximize'),
      'restore must not maximize (activate) while unfocused');
    assert.strictEqual(f.state._test.pending, 'original-maximize');

    f.win.focused = true;
    f.state.onWindowShown();
    assert.strictEqual(f.win.maximized, true, 'returning focus completes the maximize');
    assert.deepStrictEqual(f.win.bounds, WA_1024);
  }

  // 2) Manual window scales proportionally to the wide screen and returns
  //    to its exact manual bounds on the original resolution.
  {
    const f = fixture({ maximized: false, bounds: { x: 100, y: 80, width: 700, height: 500 },
      normalBounds: { x: 100, y: 80, width: 700, height: 500 } });
    f.state.beforeApply();
    f.toWide();
    f.state.afterApply(MODE_1920);
    f.runTimers();
    assert.strictEqual(f.win.maximized, false, 'manual window stays manual');
    assert.ok(f.win.bounds.width > 1200 && f.win.bounds.height > 650,
      'manual window scaled up with the screen: ' + JSON.stringify(f.win.bounds));
    assert.ok(f.win.bounds.x + f.win.bounds.width <= 1920, 'scaled window inside wide work area');

    f.advance(5000);
    f.state.beforeRestore();
    f.toOriginal();
    f.state.afterRestore(MODE_1024);
    f.runTimers();
    assert.deepStrictEqual(f.win.bounds, { x: 100, y: 80, width: 700, height: 500 },
      'exact manual bounds restored');
    assert.strictEqual(f.win.maximized, false);
  }

  // 3) A manual size chosen on the original resolution while away is
  //    recaptured, never overwritten by the previous cycle's state.
  {
    const f = fixture({ maximized: false, bounds: { x: 100, y: 80, width: 700, height: 500 },
      normalBounds: { x: 100, y: 80, width: 700, height: 500 } });
    f.state.beforeApply(); f.toWide(); f.state.afterApply(MODE_1920); f.runTimers();
    f.advance(5000);
    f.state.beforeRestore(); f.toOriginal(); f.state.afterRestore(MODE_1024); f.runTimers();
    // User resizes on the original screen before returning.
    f.win.bounds = { x: 50, y: 50, width: 600, height: 400 };
    f.win.normalBounds = { ...f.win.bounds };
    f.state.beforeApply(); f.toWide(); f.state.afterApply(MODE_1920); f.runTimers();
    assert.ok(Math.abs(f.win.bounds.width - Math.round(600 / 1024 * 1920)) <= 2,
      'scaled from the new manual size, not the stale one: ' + JSON.stringify(f.win.bounds));
    f.advance(5000);
    f.state.beforeRestore(); f.toOriginal(); f.state.afterRestore(MODE_1024); f.runTimers();
    assert.deepStrictEqual(f.win.bounds, { x: 50, y: 50, width: 600, height: 400 },
      'new manual size survives the round trip');
  }

  // 4) A manual state left on the wide screen is restored on return when
  //    the original state did not change in between.
  {
    const f = fixture();
    f.state.beforeApply(); f.toWide();
    f.win.maximized = false; f.win.bounds = { x: 0, y: 0, width: 1024, height: 768 };
    f.state.afterApply(MODE_1920); f.runTimers();
    assert.strictEqual(f.win.maximized, true);
    f.advance(5000);
    // User unmaximizes on the wide screen: stale normal bounds scale up.
    f.win.unmaximize();
    assert.strictEqual(f.state.handleUnmaximize(), true, 'stale normal bounds handled');
    assert.ok(f.win.bounds.width > 1000, 'restored window scaled to wide screen');
    f.win.bounds = { x: 200, y: 150, width: 1200, height: 800 };
    f.win.normalBounds = { ...f.win.bounds };
    f.state.beforeRestore(); f.toOriginal();
    f.win.focused = false; f.win.maximized = false;
    f.state.afterRestore(MODE_1024); f.runTimers();
    assert.deepStrictEqual(f.win.bounds, WA_1024, 'original maximized bounds behind other program');
    f.win.focused = true;
    f.state.onWindowShown();
    assert.strictEqual(f.win.maximized, true);
    f.state.beforeApply(); f.toWide(); f.state.afterApply(MODE_1920); f.runTimers();
    assert.strictEqual(f.win.maximized, false, 'wide manual state returns, not forced maximize');
    assert.deepStrictEqual(f.win.bounds, { x: 200, y: 150, width: 1200, height: 800 });
  }

  // 5) Display metrics lagging behind the mode change: retries wait for the
  //    1920 work area instead of maximizing into the old 1024 area.
  {
    const f = fixture();
    f.state.beforeApply();
    f.win.maximized = false;
    f.win.bounds = { x: 0, y: 0, width: 1024, height: 768 };
    f.state.afterApply(MODE_1920);
    f.runTimers(150); // metrics not updated yet
    assert.strictEqual(f.win.maximized, false, 'no maximize into stale work area');
    f.toWide();
    f.state.onDisplayMetricsChanged();
    f.runTimers();
    assert.strictEqual(f.win.maximized, true, 'fills once metrics arrive');
    assert.deepStrictEqual(f.win.bounds, WA_1920);
  }

  // 6) Minimize on the wide screen: restore defers until the window is
  //    shown again, then original bounds/maximized come back.
  {
    const f = fixture();
    f.state.beforeApply(); f.toWide();
    f.win.maximized = false; f.win.bounds = { x: 0, y: 0, width: 1024, height: 768 };
    f.state.afterApply(MODE_1920); f.runTimers();
    assert.strictEqual(f.win.maximized, true);
    f.advance(5000);
    f.win.minimized = true; f.win.focused = false;
    f.state.beforeRestore(); f.toOriginal(); f.state.afterRestore(MODE_1024); f.runTimers();
    assert.strictEqual(f.state._test.pending, 'original', 'bounds deferred while minimized');
    f.win.minimized = false; f.win.focused = true; f.win.maximized = false;
    f.win.bounds = { x: 0, y: 0, width: 1024, height: 768 };
    f.state.onWindowShown();
    assert.strictEqual(f.win.maximized, true, 'shown again -> maximized on original');
    assert.deepStrictEqual(f.win.bounds, WA_1024);
  }

  // 7) Controller fires the window hooks around real switches, in order.
  {
    const order = [];
    let current = { ...MODE_1024, x: 0, y: 0 };
    const helper = async (action, payload) => {
      if (action === 'displays') return { ok: true, displays: [{ device: '\\\\.\\DISPLAY1', primary: true, current }] };
      if (action === 'current') return { ok: true, device: payload.device, current };
      if (action === 'set') { current = { ...payload, x: 0, y: 0 }; return { ok: true, device: payload.device, before: MODE_1024, chosen: payload, after: current, code: 0, attempts: [] }; }
      if (action === 'restore') { current = { ...payload, x: 0, y: 0 }; return { ok: true, device: payload.device, chosen: payload, after: current }; }
      throw new Error('unexpected ' + action);
    };
    const c = createResolutionController({
      helper, platform: 'win32', debounceMs: 0, verifyDelayMs: 0,
      getDisplay: () => ({ bounds: { x: 0, y: 0, width: 1024, height: 768 }, scaleFactor: 1, displayCount: 1 }),
      onBeforeApply: () => order.push('beforeApply'),
      onAfterApply: () => order.push('afterApply'),
      onBeforeRestore: () => order.push('beforeRestore'),
      onAfterRestore: () => order.push('afterRestore'),
      onApplyFailed: () => order.push('applyFailed'),
    });
    await c.setFocused(true);
    await c.setDesired(MODE_1920);
    await c.setFocused(false);
    await c.setFocused(true);
    assert.deepStrictEqual(order,
      ['beforeApply', 'afterApply', 'beforeRestore', 'afterRestore', 'beforeApply', 'afterApply'],
      'hooks wrap apply/restore/reapply');
    await c.close();
  }

  console.log('window-resolution-state-test: PASS');
})().catch(err => {
  console.error(err);
  process.exit(1);
});
