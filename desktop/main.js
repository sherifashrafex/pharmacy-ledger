const { app, BrowserWindow, Menu, ipcMain, dialog, shell, screen, nativeTheme } = require('electron');
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
const path = require('path');
const fs = require('fs');
const { execFile, spawn } = require('child_process');
let win, splash;
const { splashTheme } = require('./splash-themes');
function themePath(){return path.join(app.getPath('userData'),'theme.json')}
function savedTheme(){try{const t=JSON.parse(fs.readFileSync(themePath(),'utf8'));return t&&typeof t==='object'?t:{}}catch(e){return{}}}
function resolvedSplash(){const t=savedTheme();const mode=t.mode==='light'||t.mode==='dark'?t.mode:(t.palette?(nativeTheme.shouldUseDarkColors?'dark':'light'):'dark');return splashTheme(t.palette||'violet-gold',mode)}
ipcMain.handle('theme:save',(e,palette,mode)=>{try{const t=splashTheme(String(palette||''),mode==='light'?'light':'dark');const m=['light','dark','auto'].includes(mode)?mode:'auto';fs.mkdirSync(path.dirname(themePath()),{recursive:true});const tmp=themePath()+'.tmp';fs.writeFileSync(tmp,JSON.stringify({palette:t.id,mode:m}));fs.renameSync(tmp,themePath());return true}catch(x){return false}});
const ICON = path.join(__dirname, 'icon.png');

// ===== دقة الشاشة المؤقتة والبرنامج في المقدمة (زي اللعبة) =====
const { createResolutionController } = require('./resolution-controller');
const { createWindowResolutionState } = require('./window-resolution-state');
// Carry window bounds/maximized across resolution switches (fix4): without
// this the maximized window stayed 1024x768 in the corner of the 1920 screen.
const windowResolutionState = createWindowResolutionState({
  getWindow: () => win,
  getDisplay: () => {
    try { return win && !win.isDestroyed() ? screen.getDisplayMatching(win.getBounds()) : screen.getPrimaryDisplay(); }
    catch (e) { return screen.getPrimaryDisplay(); }
  },
});
const RESOLUTION_HELPER = path.join(__dirname, 'resolution-helper.ps1');
function resolutionHelperArgs(action, payload) {
  payload = payload || {};
  const args = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', RESOLUTION_HELPER, '-Action', action];
  if (payload.device) args.push('-Device', String(payload.device));
  if (payload.width) args.push('-Width', String(payload.width));
  if (payload.height) args.push('-Height', String(payload.height));
  if (payload.refresh) args.push('-Refresh', String(payload.refresh));
  if (payload.bits) args.push('-Bits', String(payload.bits));
  return args;
}
function resolutionHelperOnce(action, payload) {
  const args = resolutionHelperArgs(action, payload);
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (fn, value) => { if (!settled) { settled = true; clearTimeout(hardTimer); fn(value); } };
    const child = execFile('powershell.exe', args, { windowsHide: true, timeout: 15000, maxBuffer: 1024 * 1024 }, (err, stdout, stderr) => {
      const lines = String(stdout || '').trim().split(/\r?\n/).filter(Boolean);
      let parsed = null;
      for (let i = lines.length - 1; i >= 0 && !parsed; i--) {
        try { parsed = JSON.parse(lines[i]); } catch (e) {}
      }
      if (parsed) return finish(resolve, parsed);
      finish(reject, new Error('مساعد الدقة ما ردش بنتيجة مفهومة' +
        (String(stderr || '').trim() ? ': ' + String(stderr).trim().slice(0, 300) : '') +
        '؛ الشاشة فضلت على دقتها الأصلية.'));
    });
    // execFile's timeout can wait on stdio held by a PowerShell grandchild
    // (Add-Type compiler). Bound the IPC reply regardless and kill the helper.
    const hardTimer = setTimeout(() => {
      try { child.kill(); } catch (e) {}
      finish(reject, new Error('مساعد الدقة أخد وقت طويل وما ردش؛ الشاشة فضلت على دقتها الأصلية.'));
    }, 20000);
  });
}
// CDS_FULLSCREEN modes are owned by the process that set them: Windows
// restores the original mode automatically when that process exits. The
// one-shot helper therefore blacked the screen and silently reverted.
// Keep a holder PowerShell process alive for as long as the mode is applied;
// it restores on our stdin line, and if Electron dies the pipe closes and
// it restores by itself. Killing the holder also auto-restores.
let resolutionHolder = null;
function startResolutionHolder(payload) {
  return (async () => {
    if (resolutionHolder) await stopResolutionHolder();
    const child = spawn('powershell.exe', resolutionHelperArgs('hold', payload),
      { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    const holder = {
      child, buffer: '', stderr: '', result: null,
      intentionalStop: false, firstSettled: false, restoreResolve: null,
    };
    resolutionHolder = holder;
    return await new Promise((resolve, reject) => {
      const hardTimer = setTimeout(() => {
        if (holder.firstSettled) return;
        holder.firstSettled = true;
        holder.intentionalStop = true;
        try { child.kill(); } catch (e) {}
        if (resolutionHolder === holder) resolutionHolder = null;
        reject(new Error('عملية تثبيت الدقة أخدت وقت طويل وما ردتش؛ الشاشة فضلت على دقتها الأصلية.'));
      }, 25000);
      child.stdout.setEncoding('utf8');
      child.stdout.on('data', (chunk) => {
        holder.buffer += chunk;
        let idx;
        while ((idx = holder.buffer.indexOf('\n')) >= 0) {
          const line = holder.buffer.slice(0, idx).trim();
          holder.buffer = holder.buffer.slice(idx + 1);
          if (!line) continue;
          let parsed = null;
          try { parsed = JSON.parse(line); } catch (e) { continue; }
          if (!holder.firstSettled) {
            holder.firstSettled = true;
            holder.result = parsed;
            clearTimeout(hardTimer);
            if (!parsed.ok && resolutionHolder === holder) resolutionHolder = null;
            resolve(parsed);
          } else if (holder.restoreResolve) {
            const done = holder.restoreResolve;
            holder.restoreResolve = null;
            done(parsed);
          }
        }
      });
      child.stderr.setEncoding('utf8');
      child.stderr.on('data', (chunk) => { holder.stderr = (holder.stderr + chunk).slice(-1000); });
      child.on('error', (err) => {
        clearTimeout(hardTimer);
        if (resolutionHolder === holder) resolutionHolder = null;
        if (!holder.firstSettled) {
          holder.firstSettled = true;
          reject(new Error('ما قدرناش نشغّل عملية تثبيت الدقة: ' + String((err && err.message) || err) + '؛ الشاشة فضلت على أصلها.'));
        } else if (holder.restoreResolve) {
          const done = holder.restoreResolve; holder.restoreResolve = null;
          done({ ok: true, holderExited: true });
        } else if (!holder.intentionalStop) {
          try { resolution.invalidateApplied('عملية تثبيت الدقة وقفت، فالويندوز رجّع الشاشة لدقتها الأصلية لوحده. اختار الدقة من جديد أو بدّل وارجع عشان نحاول تاني.'); } catch (e) {}
        }
      });
      child.on('exit', () => {
        clearTimeout(hardTimer);
        const wasCurrent = resolutionHolder === holder;
        if (wasCurrent) resolutionHolder = null;
        if (!holder.firstSettled) {
          holder.firstSettled = true;
          reject(new Error('عملية تثبيت الدقة قفلت قبل ما ترد' +
            (holder.stderr.trim() ? ': ' + holder.stderr.trim().slice(0, 300) : '') +
            '؛ الشاشة فضلت على دقتها الأصلية.'));
        } else if (holder.restoreResolve) {
          const done = holder.restoreResolve; holder.restoreResolve = null;
          done({ ok: true, holderExited: true });
        } else if (wasCurrent && holder.result && holder.result.ok && !holder.intentionalStop) {
          try { resolution.invalidateApplied('عملية تثبيت الدقة وقفت، فالويندوز رجّع الشاشة لدقتها الأصلية لوحده. اختار الدقة من جديد أو بدّل وارجع عشان نحاول تاني.'); } catch (e) {}
        }
      });
    });
  })();
}
function stopResolutionHolder() {
  const holder = resolutionHolder;
  if (!holder) return Promise.resolve(null);
  resolutionHolder = null;
  holder.intentionalStop = true;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => { if (!settled) { settled = true; clearTimeout(timer); resolve(value); } };
    const timer = setTimeout(() => {
      // Killing the holder makes Windows auto-restore the temporary mode.
      try { holder.child.kill(); } catch (e) {}
      finish({ ok: true, holderKilled: true });
    }, 12000);
    holder.restoreResolve = finish;
    try {
      holder.child.stdin.write('restore\n');
      holder.child.stdin.end();
    } catch (e) {
      try { holder.child.kill(); } catch (x) {}
      finish({ ok: true, holderKilled: true });
    }
  });
}
async function resolutionHelper(action, payload) {
  if (action === 'set') return startResolutionHolder(payload);
  if (action === 'restore' && resolutionHolder) {
    const stopped = await stopResolutionHolder();
    if (stopped && stopped.ok) return stopped;
    return resolutionHelperOnce(action, payload);
  }
  return resolutionHelperOnce(action, payload);
}
function startResolutionWatchdog(record) {
  if (process.platform !== 'win32') return null;
  const child = spawn('powershell.exe', [
    '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', RESOLUTION_HELPER,
    '-Action', 'watch', '-WatchPid', String(record.pid), '-RecoveryPath', String(record.recoveryPath)
  ], { detached: true, stdio: 'ignore', windowsHide: true });
  child.unref();
  return child;
}
const resolution = createResolutionController({
  helper: resolutionHelper,
  recoveryPath: path.join(app.getPath('userData'), 'resolution-recovery.json'),
  platform: process.platform,
  pid: process.pid,
  debounceMs: 120,
  getDisplay: () => {
    try {
      const d = win && !win.isDestroyed() ? screen.getDisplayMatching(win.getBounds()) : screen.getPrimaryDisplay();
      // displayCount gates the controller's single-screen fallback: it may
      // only guess the primary adapter when Electron sees exactly one screen.
      return { ...d, displayCount: screen.getAllDisplays().length };
    } catch (e) { return screen.getPrimaryDisplay(); }
  },
  startWatchdog: startResolutionWatchdog,
  onBeforeApply: () => windowResolutionState.beforeApply(),
  onAfterApply: (mode) => windowResolutionState.afterApply(mode),
  onBeforeRestore: () => windowResolutionState.beforeRestore(),
  onAfterRestore: (mode) => windowResolutionState.afterRestore(mode),
  onApplyFailed: () => windowResolutionState.applyFailed(),
  onStatus: (st) => {
    try { if (win && !win.isDestroyed()) win.webContents.send('resolution:status', st); } catch (e) {}
  }
});
// دقة الشاشة: تلقائي يعني بلا أي تغيير ويشتغل على دقة الكمبيوتر الطبيعية؛ التغيير لدقة محددة بس.
function resolutionChoicePath() { return path.join(app.getPath('userData'), 'resolution-choice.json'); }
let resolutionChoice = 'auto';
try {
  const saved = JSON.parse(fs.readFileSync(resolutionChoicePath(), 'utf8')).choice;
  if (saved === 'auto' || /^\d+x\d+$/.test(String(saved || ''))) resolutionChoice = saved;
} catch (e) {}
async function applyResolutionChoice(choice) {
  resolutionChoice = (choice === 'auto' || /^\d+x\d+$/.test(String(choice || ''))) ? choice : 'auto';
  try { fs.writeFileSync(resolutionChoicePath(), JSON.stringify({ choice: resolutionChoice })); } catch (e) {}
  if (win && !win.isDestroyed()) resolution.setFocused(win.isFocused());
  if (resolutionChoice !== 'auto') {
    const [width, height] = resolutionChoice.split('x').map(Number);
    return resolution.setDesired({ width, height });
  }
  // تلقائي: ما نطلبش أي دقة أصلًا، ولو كانت دقة محددة مطبقة نرجع الأصلية.
  return resolution.setDesired(null);
}
applyResolutionChoice(resolutionChoice).catch(() => {});
ipcMain.handle('resolution:getChoice', () => ({ choice: resolutionChoice, status: resolution.status() }));
ipcMain.handle('resolution:setChoice', async (e, choice) => {
  try { return await applyResolutionChoice(choice); }
  catch (err) { return { ...resolution.status(), error: String((err && err.message) || err) }; }
});
ipcMain.handle('resolution:listModes', async () => {
  try { return await resolution.listModes(); }
  catch (e) { return { ok: false, supported: false, modes: [], error: String((e && e.message) || e) }; }
});
ipcMain.handle('resolution:getStatus', () => resolution.status());
async function withResolutionSuppressed(fn) {
  await resolution.setSuppressed(true);
  try { return await fn(); }
  finally { await resolution.setSuppressed(false); }
}
let resolutionCloseStarted = false;
async function closeAfterResolutionRestore() {
  if (resolutionCloseStarted) return;
  resolutionCloseStarted = true;
  try {
    await Promise.race([
      resolution.close(),
      new Promise(resolve => setTimeout(resolve, 4000))
    ]);
  } catch (e) {}
  if (win && !win.isDestroyed()) win.destroy();
  app.quit();
}

function cfgPath() { return path.join(app.getPath('userData'), 'backup-config.json'); }
function getDir() {
  try { const d = JSON.parse(fs.readFileSync(cfgPath(), 'utf8')).dir; if (d) return d; } catch (e) {}
  return path.join(app.getPath('documents'), 'PharmacyLedgerBackups');
}
function ymd(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function hms(d) {
  return String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + String(d.getSeconds()).padStart(2, '0');
}
// Backup files, three kinds, all in the same folder:
//   ledger-backup-YYYY-MM-DD-HHMMSS.json          a snapshot of that moment ("-1", "-2" if the second is taken)
//   ledger-backup-daily-YYYY-MM-DD.json           the last snapshot of each day
//   ledger-backup-before-restore-...-HHMMSS.json  the data exactly as it was before a restore or an import
// The old day-only name (ledger-backup-YYYY-MM-DD.json) counts as a daily, so old files stay listed and pruned.
const BK_RECENT_RE = /^ledger-backup-\d{4}-\d{2}-\d{2}-\d{6}(?:-\d+)?\.json$/;
const BK_DAILY_RE = /^ledger-backup-(?:daily-)?\d{4}-\d{2}-\d{2}\.json$/;
const BK_RESTORE_RE = /^ledger-backup-before-restore-\d{4}-\d{2}-\d{2}-\d{6}(?:-\d+)?\.json$/;
const BKRE = /^ledger-backup-(?:before-restore-|daily-)?\d{4}-\d{2}-\d{2}(?:-\d{6}(?:-\d+)?)?\.json$/;
// Retention, so that a busy day cannot push the whole history away:
//   the 10 newest snapshots (the last few minutes of work),
//   one snapshot per day for 30 days,
//   the 5 newest pre-restore snapshots, kept on their own so a restore can always be undone.
// That is 45 files at most. The newest snapshot of all is never pruned.
const KEEP_RECENT = 10, KEEP_DAILY = 30, KEEP_RESTORE = 5;
function writeBackup(dir, json, d, kind) {
  const prefix = kind === 'restore' ? 'before-restore-' : '';
  const base = 'ledger-backup-' + prefix + ymd(d) + '-' + hms(d);
  for (let n = 0; n < 100; n++) {
    const name = base + (n ? '-' + n : '') + '.json';
    try { fs.writeFileSync(path.join(dir, name), json, { flag: 'wx' }); return name; }
    catch (err) { if (err && err.code === 'EEXIST') continue; throw err; }
  }
  throw new Error('too many backups in the same second');
}
// One file per day, replaced on every save, so the day's daily is always the day's latest state.
function writeDaily(dir, json, d) {
  const name = 'ledger-backup-daily-' + ymd(d) + '.json';
  const tmp = path.join(dir, name + '.tmp');
  fs.writeFileSync(tmp, json);
  fs.renameSync(tmp, path.join(dir, name));
  return name;
}
// Names sort by the date and time inside them, whatever their kind.
function bkSortKey(name) {
  const m = /^ledger-backup-(?:before-restore-|daily-)?(\d{4}-\d{2}-\d{2})(?:-(\d{6}))?(?:-(\d+))?\.json$/.exec(String(name || ''));
  return m ? (m[1] + '-' + (m[2] || '000000') + '-' + String(m[3] || 0).padStart(4, '0')) : String(name || '');
}
function pruneBackups(dir, newest) {
  const all = fs.readdirSync(dir).filter(f => BKRE.test(f));
  // Snapshots are ordered by when they were written, not by name: a name can be reused in the
  // same second once the older file with it was pruned. Dailies are ordered by the date inside
  // the name, because that is exactly what they are.
  const info = all.map(f => { let t = 0; try { t = fs.statSync(path.join(dir, f)).mtimeMs; } catch (x) {} return { f: f, t: t }; });
  const byTime = (a, b) => (a.t !== b.t ? a.t - b.t : (a.f < b.f ? -1 : a.f > b.f ? 1 : 0));
  const byDate = (a, b) => { const x = bkSortKey(a.f), y = bkSortKey(b.f); return x < y ? -1 : x > y ? 1 : 0; };
  const del = new Set();
  const keepNewest = (re, n, cmp) => {
    const list = info.filter(x => re.test(x.f)).sort(cmp);
    list.slice(0, Math.max(0, list.length - n)).forEach(x => del.add(x.f));
  };
  keepNewest(BK_RECENT_RE, KEEP_RECENT, byTime);
  keepNewest(BK_RESTORE_RE, KEEP_RESTORE, byTime);
  keepNewest(BK_DAILY_RE, KEEP_DAILY, byDate);
  if (newest) del.delete(newest);                       // never the one just written
  const newestOfAll = info.slice().sort(byTime).pop();
  if (newestOfAll) del.delete(newestOfAll.f);           // nor the newest snapshot of all
  let n = 0;
  del.forEach(f => { try { fs.unlinkSync(path.join(dir, f)); n++; } catch (x) {} });
  return n;
}

// «عن البرنامج» reads the real build: the packaged version and the Windows it runs on.
function osLabel() {
  if (process.platform !== 'win32') return process.platform;
  let v = '';
  try { v = process.getSystemVersion() || ''; } catch (e) {}
  const b = parseInt(String(v).split('.')[2] || '0', 10);
  const name = b >= 22000 ? 'Windows 11' : 'Windows 10';
  return name + (b ? ' (بناء ' + b + ')' : '');
}
ipcMain.handle('app:info', () => ({ version: app.getVersion(), os: osLabel() }));
ipcMain.handle('app:version', () => app.getVersion());
// ===== التحديث المباشر من GitHub جوه البرنامج (2.2.0) =====
// بينزّل المثبت من Release الريبو الرسمي بس، يتحقق من الحجم وبصمة SHA-256،
// وبعدين يشغّل المثبت. مفيش تحديث صامت: بيبدأ بضغطة المستخدم من الواجهة.
const updHttps = require('https');
const crypto = require('crypto');
let _updBusy = false;
function updDownload(url, dest, size, onPct, redirects) {
  return new Promise((resolve, reject) => {
    if (redirects > 5) return reject(new Error('تحويلات كتير'));
    updHttps.get(url, { headers: { 'User-Agent': 'PharmacyLedger-Updater' } }, (res) => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume();
        const next = new URL(res.headers.location, url);
        if (next.protocol !== 'https:') return reject(new Error('رابط غير آمن'));
        return resolve(updDownload(next.toString(), dest, size, onPct, redirects + 1));
      }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('التنزيل وقف (' + res.statusCode + ')')); }
      const hash = crypto.createHash('sha256');
      const out = fs.createWriteStream(dest);
      let got = 0, lastPct = -1;
      res.on('data', (chunk) => {
        got += chunk.length; hash.update(chunk);
        const pct = size > 0 ? Math.min(99, Math.floor(got * 100 / size)) : 0;
        if (pct !== lastPct) { lastPct = pct; try { onPct(pct); } catch (x) {} }
      });
      res.pipe(out);
      out.on('finish', () => out.close(() => resolve({ bytes: got, sha256: hash.digest('hex') })));
      out.on('error', reject); res.on('error', reject);
    }).on('error', reject);
  });
}
ipcMain.handle('update:downloadInstall', async (e, asset) => {
  if (_updBusy) return { ok: false, error: 'فيه تنزيل شغال بالفعل' };
  try {
    const url = String((asset && asset.url) || '');
    const name = String((asset && asset.name) || '');
    const size = Number((asset && asset.size) || 0);
    const digest = String((asset && asset.digest) || '').toLowerCase();
    if (!url.startsWith('https://github.com/sherifashrafex/pharmacy-ledger/releases/download/'))
      return { ok: false, error: 'رابط التحديث مش من GitHub الرسمي' };
    if (!/^PharmacyLedger-Setup-[0-9.]+\.exe$/.test(name))
      return { ok: false, error: 'اسم ملف المثبت مش مظبوط' };
    if (!(size > 0) || !/^[0-9a-f]{64}$/.test(digest))
      return { ok: false, error: 'بيانات التحقق من الملف ناقصة' };
    _updBusy = true;
    const dir = path.join(app.getPath('temp'), 'PharmacyLedgerUpdate');
    fs.mkdirSync(dir, { recursive: true });
    const part = path.join(dir, name + '.part');
    const dest = path.join(dir, name);
    const r = await updDownload(url, part, size, (pct) => {
      try { e.sender.send('update:progress', { pct }); } catch (x) {}
    }, 0);
    if (r.bytes !== size) { try { fs.unlinkSync(part); } catch (x) {}
      return { ok: false, error: 'حجم الملف اللي نزل مش زي المعلن' }; }
    if (r.sha256 !== digest) { try { fs.unlinkSync(part); } catch (x) {}
      return { ok: false, error: 'بصمة الملف مش مطابقة، فوقفنا التثبيت' }; }
    fs.renameSync(part, dest);
    try { e.sender.send('update:progress', { pct: 100 }); } catch (x) {}
    const child = spawn(dest, [], { detached: true, stdio: 'ignore' });
    child.unref();
    setTimeout(() => { try { app.quit(); } catch (x) {} }, 1200);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String((err && err.message) || err || 'تعذر التنزيل') };
  } finally { _updBusy = false; }
});

ipcMain.handle('backup:info', () => ({ dir: getDir() }));
// تصفير كل البيانات: كل نسخ فولدر النسخ ونسخ ملف البيانات الجانبية
// (.bak/.tmp/.corrupt) تتمسح، فمفيش أثر محلي يرجّع البيانات الممسوحة.
ipcMain.handle('backup:purge', () => {
  let n = 0;
  try {
    const dir = getDir();
    fs.readdirSync(dir).forEach(f => {
      if (BKRE.test(f) || /^ledger-backup-.*\.json\.tmp$/.test(f)) {
        try { fs.unlinkSync(path.join(dir, f)); n++; } catch (x) {}
      }
    });
  } catch (x) {}
  try {
    const p = dbPath(), dir2 = path.dirname(p);
    fs.readdirSync(dir2).forEach(f => {
      if (/^ledger-data\.json(\.bak|\.tmp|\.corrupt-.*)$/.test(f)) {
        try { fs.unlinkSync(path.join(dir2, f)); n++; } catch (x) {}
      }
    });
  } catch (x) {}
  return { ok: true, purged: n };
});
ipcMain.handle('backup:choose', async () => {
  const r = await withResolutionSuppressed(() => dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'] }));
  if (r.canceled || !r.filePaths.length) return null;
  try { fs.writeFileSync(cfgPath(), JSON.stringify({ dir: r.filePaths[0] })); } catch (x) { return null; }
  return r.filePaths[0];
});
// kind: 'restore' for the mandatory snapshot taken before a restore or an import.
ipcMain.handle('backup:save', (e, json, kind) => {
  try {
    const dir = getDir();
    fs.mkdirSync(dir, { recursive: true });
    const now = new Date();
    const name = writeBackup(dir, json, now, kind === 'restore' ? 'restore' : '');
    try { writeDaily(dir, json, now); } catch (x) {}     // the day's own snapshot, kept for a month
    const pruned = pruneBackups(dir, name);
    return { ok: true, dir, name, pruned };
  } catch (err) { return { ok: false, error: String(err) }; }
});
function dbPath() { return path.join(app.getPath('userData'), 'ledger-data.json'); }
function readJson(p) {
  try {
    const text = fs.readFileSync(p, 'utf8');
    const db = JSON.parse(text);
    if (!db || typeof db !== 'object' || Array.isArray(db) || !Array.isArray(db.accounts)) return null;
    if (!db.accounts.every(a => a && typeof a === 'object' && !Array.isArray(a) && Array.isArray(a.tx))) return null;
    return text;
  } catch (x) { return null; }
}
function mtime(p) { try { return fs.statSync(p).mtimeMs; } catch (x) { return -1; } }
// Returns { data, source, corrupt }: source is 'main' | 'tmp' | 'bak' | 'empty' so the window can say which
// copy it opened. A .tmp newer than the main file (a save that never finished renaming) is used before .bak,
// otherwise the newest data would be replaced by an older copy.
ipcMain.on('db:load', (e) => {
  const p = dbPath();
  let s = readJson(p), source = 'main', corrupt = '';
  if (s === null) {
    try {
      if (fs.existsSync(p) && fs.statSync(p).size > 0) {
        corrupt = 'ledger-data.json.corrupt-' + Date.now();
        fs.copyFileSync(p, path.join(path.dirname(p), corrupt));
      }
    } catch (x) { corrupt = ''; }
    const t = readJson(p + '.tmp');
    if (t !== null && mtime(p + '.tmp') > mtime(p)) { s = t; source = 'tmp'; }
    if (s === null) {
      const b = readJson(p + '.bak');
      if (b !== null) { s = b; source = 'bak'; } else { s = ''; source = 'empty'; }
    }
  }
  e.returnValue = { data: s, source: source, corrupt: corrupt };
});
// Every local copy of the data file, newest first. The login screen uses this to find a manager
// record written before a sync replaced the user list, so an old password can be recovered.
ipcMain.on('db:loadAll', (e) => {
  const p = dbPath(), out = [];
  [['main', p], ['tmp', p + '.tmp'], ['bak', p + '.bak']].forEach((pair) => {
    const text = readJson(pair[1]);
    if (text !== null) out.push({ name: pair[0], data: text, mtime: mtime(pair[1]) });
  });
  try {
    fs.readdirSync(path.dirname(p)).forEach((f) => {
      if (!/^ledger-data\.json(\.corrupt-.*)?$/.test(f)) return;
      const full = path.join(path.dirname(p), f);
      const text = readJson(full);
      if (text !== null && !out.some((o) => o.data === text)) out.push({ name: f, data: text, mtime: mtime(full) });
    });
  } catch (x) {}
  out.sort((a, b) => b.mtime - a.mtime);
  e.returnValue = out;
});
ipcMain.on('db:save', (e, json) => {
  try {
    const p = dbPath();
    fs.writeFileSync(p + '.tmp', json);
    // The .bak copy is a convenience only: it must never be able to fail the save itself.
    try { if (readJson(p) !== null) fs.copyFileSync(p, p + '.bak'); } catch (x) {}
    fs.renameSync(p + '.tmp', p);
    e.returnValue = true;
  } catch (x) { e.returnValue = false; }
});

// ===== OneDrive sync (v6) — Microsoft identity (public client, PKCE) + Graph proxy =====
// The tokens never reach the page: they live in userData/sync-auth.json (mode 600) and every
// Graph call is made from here. The renderer only sees status, the account label and responses.
const SYNC_CFG = require(path.join(__dirname, 'sync-config.js'));
// Google's desktop (installed-app) client needs its client secret at token time. It lives in a
// file only this process reads; the page and the web build never see it.
const SYNC_SECRET = (function () { try { return require(path.join(__dirname, 'sync-secret.js')); } catch (e) { return {}; } })();
function syncClientId() { return SYNC_CFG.clientIdDesktop || SYNC_CFG.clientId; }
function syncTokenParams() {
  const p = { client_id: syncClientId() };
  if (SYNC_CFG.provider === 'google' && SYNC_SECRET.desktopSecret) p.client_secret = SYNC_SECRET.desktopSecret;
  return p;
}
// 'google' (Drive, drive.file) or 'microsoft' (OneDrive app folder). Public client either way.
const SYNC_PROVIDER = SYNC_CFG.provider === 'google' ? {
  authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
  token: 'https://oauth2.googleapis.com/token',
  extra: { access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true' },
  me: 'https://www.googleapis.com/oauth2/v3/userinfo',
  account: (j) => ({ name: j.name || '', email: j.email || '' })
} : {
  authorize: 'https://login.microsoftonline.com/' + (SYNC_CFG.tenant || 'common') + '/oauth2/v2.0/authorize',
  token: 'https://login.microsoftonline.com/' + (SYNC_CFG.tenant || 'common') + '/oauth2/v2.0/token',
  extra: { prompt: 'select_account' },
  me: 'https://graph.microsoft.com/v1.0/me?$select=displayName,userPrincipalName,mail',
  account: (j) => ({ name: j.displayName || '', email: j.mail || j.userPrincipalName || '' })
};
const https = require('https');
const http = require('http');
const nodeCrypto = require('crypto');

function syncConfigured() {
  const id = syncClientId();
  const needsSecret = SYNC_CFG.provider === 'google' && !SYNC_SECRET.desktopSecret;
  return !!id && !/^PENDING/.test(id) && !needsSecret;
}
function syncAuthPath() { return path.join(app.getPath('userData'), 'sync-auth.json'); }
function syncLoadAuth() { try { return JSON.parse(fs.readFileSync(syncAuthPath(), 'utf8')); } catch (e) { return null; } }
function syncSaveAuth(t) {
  try {
    fs.mkdirSync(path.dirname(syncAuthPath()), { recursive: true });
    fs.writeFileSync(syncAuthPath(), JSON.stringify(t), { mode: 0o600 });
    try { fs.chmodSync(syncAuthPath(), 0o600); } catch (e) {}
  } catch (e) {}
}
function syncClearAuth() { try { fs.unlinkSync(syncAuthPath()); } catch (e) {} }

function syncB64Url(buf) { return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function syncPkce() {
  const verifier = syncB64Url(nodeCrypto.randomBytes(32));
  const challenge = syncB64Url(nodeCrypto.createHash('sha256').update(verifier).digest());
  return { verifier: verifier, challenge: challenge };
}

// one HTTPS call: { status, headers, text }. A dead network rejects with err.network = true.
function syncHttps(method, url, opts) {
  opts = opts || {};
  return new Promise(function (resolve, reject) {
    let u;
    try { u = new URL(url); } catch (e) { return reject(e); }
    const req = https.request({
      method: method, hostname: u.hostname, path: u.pathname + u.search,
      headers: opts.headers || {}, timeout: 30000
    }, function (res) {
      const chunks = [];
      res.on('data', function (c) { chunks.push(c); });
      res.on('end', function () {
        resolve({ status: res.statusCode, headers: res.headers || {}, text: Buffer.concat(chunks).toString('utf8') });
      });
    });
    req.on('timeout', function () { const e = new Error('timeout'); e.network = true; req.destroy(e); });
    req.on('error', function (e) { e.network = true; reject(e); });
    if (opts.body != null) req.write(opts.body);
    req.end();
  });
}

function syncTokenUrl() { return SYNC_PROVIDER.token; }

async function syncTokenRequest(params) {
  const body = Object.keys(params).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); }).join('&');
  const r = await syncHttps('POST', syncTokenUrl(), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(body) },
    body: body
  });
  let j = null;
  try { j = JSON.parse(r.text); } catch (e) {}
  if (r.status < 200 || r.status >= 300 || !j || !j.access_token) {
    const msg = (j && (j.error_description || j.error)) || ('HTTP ' + r.status);
    const err = new Error(String(msg).split('\r\n')[0]);
    err.code = 'auth';
    throw err;
  }
  return j;
}

function syncStoreTokens(j, prev) {
  const t = {
    access_token: j.access_token,
    refresh_token: j.refresh_token || (prev && prev.refresh_token) || null,
    expires_at: Date.now() + ((j.expires_in || 3600) - 120) * 1000,
    scope: j.scope || (prev && prev.scope) || null,
    account: (prev && prev.account) || null
  };
  syncSaveAuth(t);
  return t;
}

async function syncAccessToken(force) {
  const t = syncLoadAuth();
  if (!t) { const e = new Error('not connected'); e.code = 'auth'; throw e; }
  if (!force && t.access_token && t.expires_at && t.expires_at > Date.now()) return t.access_token;
  if (!t.refresh_token) { const e = new Error('the sign-in expired'); e.code = 'auth'; throw e; }
  const j = await syncTokenRequest(Object.assign(syncTokenParams(), {
    grant_type: 'refresh_token',
    refresh_token: t.refresh_token, scope: SYNC_CFG.scopes
  }));
  return syncStoreTokens(j, t).access_token;
}

async function syncMe(token) {
  try {
    const r = await syncHttps('GET', SYNC_PROVIDER.me, { headers: { Authorization: 'Bearer ' + token } });
    return SYNC_PROVIDER.account(JSON.parse(r.text));
  } catch (e) { return null; }
}

let syncConnecting = false;
// Loopback sign-in (RFC 8252): a one-shot HTTP server on 127.0.0.1 catches the redirect,
// the system browser does the sign-in. No secret is involved: PKCE only.
async function syncConnect(extraOverride) {
  if (!syncConfigured()) return { ok: false, error: 'app registration missing' };
  if (syncConnecting) return { ok: false, error: 'sign-in already open' };
  syncConnecting = true;
  let server = null;
  try {
    const pk = syncPkce();
    const state = syncB64Url(nodeCrypto.randomBytes(16));
    let redirectUri = '';
    const code = await new Promise(function (resolve, reject) {
      let settled = false;
      const finish = function (fn, v) { if (settled) return; settled = true; try { if (server) server.close(); } catch (e) {} fn(v); };
      const timer = setTimeout(function () {
        finish(reject, Object.assign(new Error('sign-in timed out'), { code: 'auth' }));
      }, 5 * 60 * 1000);

      server = http.createServer(function (req, res) {
        const u = new URL(req.url, 'http://localhost');
        if (u.pathname !== '/callback') { res.writeHead(404); res.end(); return; }
        const gotCode = u.searchParams.get('code');
        const err = u.searchParams.get('error');
        const gotState = u.searchParams.get('state');
        const good = !!gotCode && gotState === state;
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<!doctype html><meta charset="utf-8"><title>دفتر الصيدلية</title>' +
          '<body style="font-family:system-ui,sans-serif;text-align:center;padding:70px 20px;direction:rtl">' +
          (good ? '<h2>تم تسجيل الدخول</h2><p>ارجع لبرنامج دفتر الصيدلية.</p>' : '<h2>تعذر تسجيل الدخول</h2><p>ارجع للبرنامج وجرب تاني.</p>') +
          '<script>setTimeout(function(){window.close()},1500)<\/script></body>');
        clearTimeout(timer);
        if (good) finish(resolve, gotCode);
        else finish(reject, Object.assign(new Error(err || 'sign-in was refused'), { code: 'auth' }));
      });

      const ports = (SYNC_CFG.loopbackPorts && SYNC_CFG.loopbackPorts.length) ? SYNC_CFG.loopbackPorts.slice() : [SYNC_CFG.loopbackPort || 47821];
      let attempt = 0;
      const listen = function (port) {
        server.once('error', function (e) {
          // only ports registered as redirect URIs work, so a busy port moves to the next one
          if (e && e.code === 'EADDRINUSE' && attempt < ports.length) { listen(ports[attempt++]); return; }
          clearTimeout(timer);
          finish(reject, e);
        });
        server.listen(port, '127.0.0.1', function () {
          const redirect = 'http://localhost:' + server.address().port + '/callback';
          redirectUri = redirect;
          const q = [
            'client_id=' + encodeURIComponent(syncClientId()),
            'response_type=code',
            'redirect_uri=' + encodeURIComponent(redirect),
            'response_mode=query',
            'scope=' + encodeURIComponent(SYNC_CFG.scopes),
            'state=' + encodeURIComponent(state),
            'code_challenge=' + encodeURIComponent(pk.challenge),
            'code_challenge_method=S256'
          ];
          const extra = Object.assign({}, SYNC_PROVIDER.extra, extraOverride || {});
          Object.keys(extra).forEach(function (k) { q.push(encodeURIComponent(k) + '=' + encodeURIComponent(extra[k])); });
          try { shell.openExternal(SYNC_PROVIDER.authorize + '?' + q.join('&')); }
          catch (e) { clearTimeout(timer); finish(reject, e); }
        });
      };
      listen(ports[attempt++]);
    });

    // the redirect_uri must be the exact one that was sent, port included
    const j = await syncTokenRequest(Object.assign(syncTokenParams(), {
      grant_type: 'authorization_code', code: code,
      redirect_uri: redirectUri, code_verifier: pk.verifier, scope: SYNC_CFG.scopes
    }));
    const t = syncStoreTokens(j, null);
    t.account = await syncMe(t.access_token);
    syncSaveAuth(t);
    return { ok: true, account: t.account };
  } catch (e) {
    return { ok: false, error: (e && e.message) || String(e) };
  } finally {
    syncConnecting = false;
    try { if (server) server.close(); } catch (e) {}
  }
}

ipcMain.handle('sync:status', async () => {
  const t = syncLoadAuth();
  return {
    configured: syncConfigured(),
    connected: !!(t && t.refresh_token),
    account: (t && t.account) || null
  };
});
ipcMain.handle('sync:connect', () => syncConnect());
// Recovery: a sign-in that must go through the Google password again (prompt=login), so a
// machine left signed in cannot be used to take the account over. Returns the account it got.
ipcMain.handle('sync:reauth', async () => {
  const r = await syncConnect({ prompt: 'login consent' });
  if (!r || !r.ok) return { ok: false, error: (r && r.error) || 'sign-in failed' };
  return { ok: true, account: r.account || null };
});
ipcMain.handle('sync:disconnect', () => { syncClearAuth(); return { ok: true }; });
ipcMain.handle('sync:graph', async (e, req) => {
  const method = String((req && req.method) || 'GET').toUpperCase();
  const url = String((req && req.url) || '');
  // allowed hosts: Microsoft Graph for the OneDrive provider, Google APIs for the Drive provider.
  // Anything else is refused, so a compromised renderer cannot use this as a general proxy.
  const SYNC_ALLOWED = /^https:\/\/(graph\.microsoft\.com|www\.googleapis\.com)\//;
  if (!SYNC_ALLOWED.test(url)) return { status: 0, error: 'blocked: host not allowed' };
  if (!['GET', 'PUT', 'POST', 'DELETE', 'PATCH'].includes(method)) return { status: 0, error: 'blocked: method' };
  const headers = Object.assign({}, (req && req.headers) || {});
  const body = req && req.body != null ? String(req.body) : null;
  try {
    let token = await syncAccessToken(false);
    headers.Authorization = 'Bearer ' + token;
    if (body != null) headers['Content-Length'] = Buffer.byteLength(body);
    let r = await syncHttps(method, url, { headers: headers, body: body });
    if (r.status === 401) {                       // token died early: refresh once and repeat the call
      token = await syncAccessToken(true);
      headers.Authorization = 'Bearer ' + token;
      r = await syncHttps(method, url, { headers: headers, body: body });
    }
    return { status: r.status, headers: r.headers, text: r.text };
  } catch (err) {
    if (err && err.code === 'auth') return { status: 0, error: 'auth' };
    return { status: 0, error: (err && err.message) || 'request failed' };
  }
});

ipcMain.handle('pdf:save', async (e, name) => {
  try {
    const safe = String(name || 'document').replace(/[\\/:*?"<>|]/g, '-').slice(0, 120);
    const r = await withResolutionSuppressed(() => dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), safe + '.pdf'), filters: [{ name: 'PDF', extensions: ['pdf'] }] }));
    if (r.canceled || !r.filePath) return { ok: false, canceled: true };
    const buf = await win.webContents.printToPDF({ preferCSSPageSize: true, printBackground: true });
    fs.writeFileSync(r.filePath, buf);
    shell.showItemInFolder(r.filePath);
    return { ok: true, path: r.filePath };
  } catch (err) { return { ok: false, error: String(err) }; }
});
ipcMain.on('refocus', () => { if (win) { win.blur(); win.focus(); } });

ipcMain.handle('backup:list', () => {
  try { const dir = getDir(); return fs.readdirSync(dir).filter(f => BKRE.test(f)).sort().reverse().map(f => { const st = fs.statSync(path.join(dir, f)); return { name: f, size: st.size }; }); }
  catch (e) { return []; }
});
ipcMain.handle('backup:read', (e, name) => {
  if (!BKRE.test(String(name))) return null;
  try { return fs.readFileSync(path.join(getDir(), name), 'utf8'); } catch (x) { return null; }
});
// ===== عرض يدوي بس: عامل محفوظ على الجهاز، من غير حجم تلقائي أو اختيارات جاهزة =====
let manualZoom = 1;
function zoomCfgPath() { return path.join(app.getPath('userData'), 'zoom-config.json'); }
try {
  const zc = JSON.parse(fs.readFileSync(zoomCfgPath(), 'utf8'));
  if (zc.v === 4 && zc.manual >= 0.5 && zc.manual <= 1.5) manualZoom = Math.round(zc.manual * 20) / 20;
} catch (e) {}
function applyZoom(assumeW) {
  if (!win || win.isDestroyed()) return;
  const wc = win.webContents;
  // شكل الكمبيوتر ثابت: العرض الفعّال ما ينزلش تحت حد التخطيط (1100)
  // مهما كانت الدقة لحظة الفتح أو التبديل، فما يظهرش شكل الموبايل لحظة.
  // النسبة اللي اختارها المستخدم محفوظة زي ما هي وبترجع كاملة عند 1920.
  const w = assumeW || win.getContentBounds().width || 1920;
  const cap = Math.max(0.5, Math.floor((w / 1180) * 20) / 20);
  const eff = Math.min(manualZoom, cap);
  if (Math.abs(wc.getZoomFactor() - eff) > 0.001) wc.setZoomFactor(eff);
}
ipcMain.handle('fullscreen:toggle', () => {
  if (!win || win.isDestroyed()) return { on: false };
  win.setFullScreen(!win.isFullScreen());
  return { on: win.isFullScreen() };
});
ipcMain.handle('zoom:get', () => ({ factor: manualZoom }));
ipcMain.handle('zoom:set', (e, f) => {
  if (typeof f === 'number' && f >= 0.5 && f <= 1.5) {
    manualZoom = Math.round(f * 20) / 20;
    try { fs.writeFileSync(zoomCfgPath(), JSON.stringify({ manual: manualZoom, v: 4 })); } catch (x) {}
  }
  applyZoom();
  return { factor: manualZoom };
});

let splashAt = 0;
let userSized = false;
// restored (non-maximized) size = proportional to the screen the window is on, so it fits any resolution
function normalBounds(wa) {
  const W = Math.min(wa.width, Math.max(Math.min(760, wa.width), Math.round(wa.width * 0.75)));
  const H = Math.min(wa.height, Math.max(Math.min(520, wa.height), Math.round(wa.height * 0.78)));
  return { x: wa.x + Math.round((wa.width - W) / 2), y: wa.y + Math.round((wa.height - H) / 2), width: W, height: H };
}
function createSplash() {
  const th = resolvedSplash();
  const b = screen.getPrimaryDisplay().bounds;
  splashAt = Date.now();
  splash = new BrowserWindow({
    x: b.x, y: b.y, width: b.width, height: b.height, frame: false, resizable: false, movable: false, skipTaskbar: true, alwaysOnTop: true, focusable: false,
    backgroundColor: th.bg2, icon: ICON,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false, backgroundThrottling: false }
  });
  splash.setMenuBarVisibility(false);
  splash.loadFile(path.join(__dirname, 'splash.html'), { query: { palette: th.id, mode: th.mode } });
}
function closeSplash() { if (splash && !splash.isDestroyed()) splash.destroy(); splash = null; }
let mainShown = false;
function showMain(now) {
  if (mainShown || !win || win.isDestroyed()) return;
  mainShown = true;
  const go = () => {
    if (!win || win.isDestroyed()) return;
    if (win.isMinimized()) win.restore();
    win.setAlwaysOnTop(true);
    win.show(); win.focus(); win.moveTop();
    closeSplash();
    setTimeout(() => { if (win && !win.isDestroyed()) { win.setAlwaysOnTop(false); win.focus(); } }, 400);
  };
  // the loading screen stays up for at least a second, and until the chosen
  // resolution is actually applied, so the first visible frame is the final form
  const waitRes = () => {
    const st = resolution.status();
    if (now || !st.desired || st.applied || st.error || Date.now() - splashAt > 3500) go();
    else setTimeout(waitRes, 120);
  };
  setTimeout(waitRes, Math.max(0, 1000 - (Date.now() - splashAt)));
}
function createWindow() {
  Menu.setApplicationMenu(null);
  createSplash();
  const wa = screen.getPrimaryDisplay().workArea;
  win = new BrowserWindow({
    ...normalBounds(wa), minWidth: Math.min(760, wa.width), minHeight: Math.min(520, wa.height),
    title: 'دفتر الصيدلية', icon: ICON, autoHideMenuBar: true, show: false, backgroundColor: resolvedSplash().bg2,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, backgroundThrottling: false }
  });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\/wa\.me\/\d+/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (ev, url) => { if (!url.startsWith('file:')) ev.preventDefault(); });
  win.on('focus', () => { windowResolutionState.onWindowShown(); applyZoom(); resolution.setFocused(true); });
  win.on('blur', () => { const st = resolution.status(); applyZoom(st.applied && st.original ? st.original.width : 0); resolution.setFocused(false); });
  win.on('minimize', () => { resolution.setFocused(false); });
  win.on('hide', () => { resolution.setFocused(false); });
  win.on('restore', () => { windowResolutionState.onWindowShown(); if (win.isFocused()) resolution.setFocused(true); });
  win.on('show', () => { windowResolutionState.onWindowShown(); if (win.isFocused()) resolution.setFocused(true); });
  win.on('move', () => { resolution.reconcile(); });
  win.on('close', (ev) => {
    if (!resolutionCloseStarted) { ev.preventDefault(); closeAfterResolutionRestore(); }
  });
  ['enter-full-screen', 'leave-full-screen'].forEach(ev => win.on(ev, () => { applyZoom(); if (!win.isDestroyed()) win.webContents.send('fullscreen:changed', win.isFullScreen()); }));
  win.on('resized', () => { applyZoom(); if (!windowResolutionState.isAdjusting() && !win.isMaximized() && !win.isFullScreen()) userSized = true; });
  win.on('unmaximize', () => {
    if (windowResolutionState.isAdjusting()) return;
    if (windowResolutionState.handleUnmaximize()) return;
    if (resolution.status().applied) return;
    if (userSized) return;
    try { win.setBounds(normalBounds(screen.getDisplayMatching(win.getBounds()).workArea)); } catch (e) {}
  });
  win.webContents.setVisualZoomLevelLimits(1, 1);
  win.webContents.on('dom-ready', applyZoom);
  ['display-metrics-changed', 'display-added', 'display-removed'].forEach(ev => screen.on(ev, () => { windowResolutionState.onDisplayMetricsChanged(); applyZoom(); resolution.reconcile(); }));
  win.maximize();
  win.once('ready-to-show', () => showMain(false));
  win.webContents.once('did-finish-load', () => setTimeout(() => showMain(false), 1500));
  setTimeout(() => showMain(true), 8000); // never stay stuck on the splash
  setTimeout(closeSplash, 20000);
  win.loadFile(path.join(__dirname, 'index.html'));
}
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (win) { if (!mainShown) showMain(true); if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });
  app.whenReady().then(async () => {
    try { await resolution.recoverOnStartup(); } catch (e) {}
    createWindow();
  });
}
app.on('before-quit', (ev) => {
  if (!resolutionCloseStarted && win && !win.isDestroyed()) {
    ev.preventDefault();
    closeAfterResolutionRestore();
  }
});
app.on('window-all-closed', () => app.quit());
