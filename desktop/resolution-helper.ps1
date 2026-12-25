param(
  [Parameter(Mandatory=$true)][ValidateSet('displays','modes','current','test','set','hold','restore','watch')]
  [string]$Action,
  [string]$Device = '',
  [int]$Width = 0,
  [int]$Height = 0,
  [int]$Refresh = 0,
  [int]$Bits = 32,
  [int]$WatchPid = 0,
  [string]$RecoveryPath = ''
)

$ErrorActionPreference = 'Stop'

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;

[StructLayout(LayoutKind.Sequential, CharSet = CharSet.Ansi)]
public struct DISPLAY_DEVICE {
    public int cb;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string DeviceName;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string DeviceString;
    public int StateFlags;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string DeviceID;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string DeviceKey;
}

[StructLayout(LayoutKind.Sequential, CharSet = CharSet.Ansi)]
public struct DEVMODE {
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string dmDeviceName;
    public short dmSpecVersion;
    public short dmDriverVersion;
    public short dmSize;
    public short dmDriverExtra;
    public int dmFields;
    public int dmPositionX;
    public int dmPositionY;
    public int dmDisplayOrientation;
    public int dmDisplayFixedOutput;
    public short dmColor;
    public short dmDuplex;
    public short dmYResolution;
    public short dmTTOption;
    public short dmCollate;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string dmFormName;
    public short dmLogPixels;
    public int dmBitsPerPel;
    public int dmPelsWidth;
    public int dmPelsHeight;
    public int dmDisplayFlags;
    public int dmDisplayFrequency;
    public int dmICMMethod;
    public int dmICMIntent;
    public int dmMediaType;
    public int dmDitherType;
    public int dmReserved1;
    public int dmReserved2;
    public int dmPanningWidth;
    public int dmPanningHeight;
}

public static class PharmacyResolutionNative {
    [DllImport("user32.dll", CharSet = CharSet.Ansi)]
    public static extern bool EnumDisplayDevices(string device, uint index, ref DISPLAY_DEVICE displayDevice, uint flags);

    // Enumerating adapters requires a real NULL device name. PowerShell
    // converts $null to "" for a string parameter, and EnumDisplayDevices("")
    // finds nothing -- that was the "no attached display found" failure on a
    // real Windows machine. An IntPtr overload lets us pass true NULL.
    [DllImport("user32.dll", CharSet = CharSet.Ansi)]
    public static extern bool EnumDisplayDevices(IntPtr device, uint index, ref DISPLAY_DEVICE displayDevice, uint flags);

    [DllImport("user32.dll", CharSet = CharSet.Ansi)]
    public static extern bool EnumDisplaySettings(string device, int mode, ref DEVMODE devMode);

    [DllImport("user32.dll", CharSet = CharSet.Ansi)]
    public static extern int ChangeDisplaySettingsEx(string device, ref DEVMODE devMode, IntPtr hwnd, uint flags, IntPtr param);

    [DllImport("user32.dll", CharSet = CharSet.Ansi)]
    public static extern int ChangeDisplaySettingsEx(string device, IntPtr devMode, IntPtr hwnd, uint flags, IntPtr param);
}
"@

function New-DevMode {
  $m = New-Object DEVMODE
  $m.dmSize = [System.Runtime.InteropServices.Marshal]::SizeOf($m)
  return $m
}

function Mode-Object($m) {
  return [ordered]@{
    width = [int]$m.dmPelsWidth
    height = [int]$m.dmPelsHeight
    bits = [int]$m.dmBitsPerPel
    refresh = [int]$m.dmDisplayFrequency
    flags = [int]$m.dmDisplayFlags
    interlaced = (($m.dmDisplayFlags -band 2) -ne 0)
    x = [int]$m.dmPositionX
    y = [int]$m.dmPositionY
  }
}

function Get-Displays {
  $out = @()
  $unflagged = @()
  for ($i = 0; $i -lt 64; $i++) {
    $d = New-Object DISPLAY_DEVICE
    $d.cb = [System.Runtime.InteropServices.Marshal]::SizeOf($d)
    if (-not [PharmacyResolutionNative]::EnumDisplayDevices([IntPtr]::Zero, [uint32]$i, [ref]$d, 0)) { break }
    $m = New-DevMode
    $hasMode = [PharmacyResolutionNative]::EnumDisplaySettings($d.DeviceName, -1, [ref]$m)
    $entry = [ordered]@{
      device = [string]$d.DeviceName
      name = [string]$d.DeviceString
      primary = (($d.StateFlags -band 4) -ne 0)
      current = $(if ($hasMode) { Mode-Object $m } else { $null })
    }
    if ((($d.StateFlags -band 1) -ne 0)) { $out += $entry }
    elseif ($hasMode) { $unflagged += $entry }
  }
  if ($out.Count -gt 0) { return $out }

  # Fallback: enumeration found nothing flagged attached (odd driver flags,
  # virtual adapters). Only trust devices that report a live current mode:
  # enumerated-but-unflagged ones first, then the standard adapter names.
  # The controller still refuses to guess between several candidates, so a
  # wrong screen is never changed in a multi-display setup.
  $fallback = @($unflagged)
  $seen = @{}
  foreach ($e in $fallback) { $seen[[string]$e.device] = $true }
  for ($n = 1; $n -le 16; $n++) {
    $name = "\\.\DISPLAY$n"
    if ($seen.ContainsKey($name)) { continue }
    $m = New-DevMode
    if (-not [PharmacyResolutionNative]::EnumDisplaySettings($name, -1, [ref]$m)) { continue }
    $fallback += [ordered]@{
      device = $name
      name = $name
      primary = ($m.dmPositionX -eq 0 -and $m.dmPositionY -eq 0)
      current = Mode-Object $m
    }
  }
  return $fallback
}

function Resolve-Device {
  if ($Device) { return $Device }
  $all = @(Get-Displays)
  $primary = $all | Where-Object { $_.primary } | Select-Object -First 1
  if ($primary) { return [string]$primary.device }
  if ($all.Count -eq 1) { return [string]$all[0].device }
  throw 'primary display not found'
}

function Get-CurrentMode([string]$Dev) {
  $m = New-DevMode
  if (-not [PharmacyResolutionNative]::EnumDisplaySettings($Dev, -1, [ref]$m)) {
    throw "current display mode unavailable for $Dev"
  }
  return $m
}

function Get-Modes([string]$Dev) {
  # القائمة لازم تبقى دقات مجرّبة فعليًا بـCDS_TEST، مش كل ما التعريف يعدّده.
  # بعض الشاشات تعدّ أوضاعًا ممتدة/مقيّسة يرفضها الويندوز عند التطبيق، فكانت
  # تظهر في القائمة وما تشتغلش. هنا نختبر أفضل مرشحين لكل مقاس ونعرض الناجح بس.
  $current = Get-CurrentMode $Dev
  $sizes = @{}
  for ($i = 0; $i -lt 4096; $i++) {
    $m = New-DevMode
    if (-not [PharmacyResolutionNative]::EnumDisplaySettings($Dev, $i, [ref]$m)) { break }
    if ($m.dmPelsWidth -lt 800 -or $m.dmPelsHeight -lt 600 -or $m.dmBitsPerPel -lt 24) { continue }
    $sizes["$($m.dmPelsWidth)x$($m.dmPelsHeight)"] = @([int]$m.dmPelsWidth, [int]$m.dmPelsHeight)
  }
  $out = @()
  foreach ($size in $sizes.Values) {
    $candidates = @(Get-CandidateModes $Dev $size[0] $size[1] 0 32 $current)
    foreach ($mode in @($candidates | Select-Object -First 8)) {
      if ((Set-Mode $Dev $mode $true) -eq 0) {
        $entry = Mode-Object $mode
        $entry['tested'] = $true
        $out += $entry
        break
      }
    }
  }
  return @($out | Sort-Object @{Expression='width';Descending=$true}, @{Expression='height';Descending=$true}, @{Expression='refresh';Descending=$true})
}

function Get-CandidateModes([string]$Dev, [int]$W, [int]$H, [int]$Hz, [int]$Bpp, $Current) {
  # Rank every enumerated W x H mode instead of trusting enumeration order:
  # the first 1920x1080 a driver lists can be an interlaced 25/30Hz TV mode
  # the monitor blacks out on. Prefer progressive, 32bpp, the requested or
  # current refresh, then common desktop refresh rates.
  $pref = @()
  foreach ($r in @($Hz, [int]$Current.dmDisplayFrequency, 60, 59, 50, 75, 72, 70, 85, 120, 144, 30, 25, 24)) {
    if ($r -gt 0 -and $pref -notcontains $r) { $pref += $r }
  }
  $seen = @{}
  $out = @()
  for ($i = 0; $i -lt 4096; $i++) {
    $m = New-DevMode
    if (-not [PharmacyResolutionNative]::EnumDisplaySettings($Dev, $i, [ref]$m)) { break }
    if ($m.dmPelsWidth -ne $W -or $m.dmPelsHeight -ne $H) { continue }
    if ($m.dmBitsPerPel -lt 24 -or $m.dmDisplayFrequency -le 0) { continue }
    $interlaced = (($m.dmDisplayFlags -band 2) -ne 0)
    $key = "$($m.dmBitsPerPel)x$($m.dmDisplayFrequency)x$interlaced"
    if ($seen.ContainsKey($key)) { continue }
    $seen[$key] = $true
    $score = 0
    if ($interlaced) { $score += 10000 }
    if ($m.dmBitsPerPel -ne 32) { $score += 5000 }
    if ($Bpp -gt 0 -and $m.dmBitsPerPel -ne $Bpp) { $score += 1000 }
    $idx = [Array]::IndexOf($pref, [int]$m.dmDisplayFrequency)
    if ($idx -ge 0) { $score += $idx * 100 }
    else { $score += 2000 + [Math]::Abs([int]$m.dmDisplayFrequency - [int]$Current.dmDisplayFrequency) }
    $out += [pscustomobject]@{ Mode = $m; Score = $score }
  }
  # بدائل مبنية من الوضع الحالي لو التعريف ما عدّش المقاس أو رفض كل المعدلات
  # المعدودة: بعض الدقات المقيّسة يقبلها الويندوز رغم غيابها من التعداد.
  foreach ($r in $pref) {
    $key = "32x${r}xFalse"
    if ($seen.ContainsKey($key)) { continue }
    $seen[$key] = $true
    $m = $Current
    $m.dmPelsWidth = $W; $m.dmPelsHeight = $H
    $m.dmBitsPerPel = 32; $m.dmDisplayFrequency = $r; $m.dmDisplayFlags = 0
    $out += [pscustomobject]@{ Mode = $m; Score = 30000 + ([Array]::IndexOf($pref, $r) * 100) }
  }
  return @($out | Sort-Object Score | ForEach-Object { $_.Mode })
}

function Find-Mode([string]$Dev, [int]$W, [int]$H, [int]$Hz, [int]$Bpp) {
  $current = Get-CurrentMode $Dev
  $candidates = @(Get-CandidateModes $Dev $W $H $Hz $Bpp $current)
  if ($candidates.Count -eq 0) { return $null }
  return $candidates[0]
}

function Set-Mode([string]$Dev, $Mode, [bool]$TestOnly) {
  $m = $Mode
  # DM_BITSPERPEL | DM_PELSWIDTH | DM_PELSHEIGHT | DM_DISPLAYFREQUENCY
  $m.dmFields = 0x40000 -bor 0x80000 -bor 0x100000 -bor 0x400000
  # CDS_FULLSCREEN is temporary and is not written as the permanent Windows mode.
  # CDS_TEST validates first without changing the screen.
  $flags = [uint32]4
  if ($TestOnly) { $flags = $flags -bor [uint32]2 }
  return [PharmacyResolutionNative]::ChangeDisplaySettingsEx($Dev, [ref]$m, [IntPtr]::Zero, $flags, [IntPtr]::Zero)
}

function Try-SetMode([string]$Dev, [int]$W, [int]$H, [int]$Hz, [int]$Bpp, [bool]$TestOnly) {
  $beforeMode = Get-CurrentMode $Dev
  $before = Mode-Object $beforeMode
  $candidates = @(Get-CandidateModes $Dev $W $H $Hz $Bpp $beforeMode)
  $requested = [ordered]@{ width = $W; height = $H; refresh = $Hz; bits = $Bpp }
  if ($candidates.Count -eq 0) {
    return [ordered]@{
      ok = $false; supported = $false; device = $Dev; before = $before
      requested = $requested; chosen = $null; after = $before; code = -2
      attempts = @(); error = 'unsupported resolution'
    }
  }
  $attempts = @()
  $lastCode = -2
  $lastChosen = $null
  $anyTestPassed = $false
  foreach ($mode in @($candidates | Select-Object -First 14)) {
    $chosen = Mode-Object $mode
    $lastChosen = $chosen
    $attempt = [ordered]@{
      refresh = [int]$mode.dmDisplayFrequency; bits = [int]$mode.dmBitsPerPel
      interlaced = (($mode.dmDisplayFlags -band 2) -ne 0)
      testCode = $null; setCode = $null; after = $null
    }
    $testCode = Set-Mode $Dev $mode $true
    $attempt.testCode = $testCode
    $lastCode = $testCode
    if ($testCode -ne 0) { $attempts += $attempt; continue }
    $anyTestPassed = $true
    if ($TestOnly) {
      $attempts += $attempt
      return [ordered]@{
        ok = $true; supported = $true; device = $Dev; before = $before
        requested = $requested; chosen = $chosen; after = $before; code = 0
        attempts = $attempts; error = ''
      }
    }
    $code = Set-Mode $Dev $mode $false
    $attempt.setCode = $code
    $lastCode = $code
    $after = $null
    try { $after = Mode-Object (Get-CurrentMode $Dev) } catch {}
    $attempt.after = $after
    $attempts += $attempt
    if ($code -eq 0 -and $after -and $after.width -eq $W -and $after.height -eq $H) {
      return [ordered]@{
        ok = $true; supported = $true; device = $Dev; before = $before
        requested = $requested; chosen = $chosen; after = $after; code = 0
        attempts = $attempts; error = ''
      }
    }
    if ($code -eq 0) {
      # Driver claimed success but the screen is not in the requested mode:
      # reset the temporary mode before trying the next refresh candidate.
      [void][PharmacyResolutionNative]::ChangeDisplaySettingsEx($Dev, [IntPtr]::Zero, [IntPtr]::Zero, [uint32]4, [IntPtr]::Zero)
    }
  }
  $afterNow = $before
  try { $afterNow = Mode-Object (Get-CurrentMode $Dev) } catch {}
  return [ordered]@{
    ok = $false; supported = $anyTestPassed; device = $Dev; before = $before
    requested = $requested; chosen = $lastChosen; after = $afterNow; code = $lastCode
    attempts = $attempts; error = 'display mode change failed'
  }
}

function Emit($Value) {
  [Console]::Out.WriteLine(($Value | ConvertTo-Json -Compress -Depth 8))
  [Console]::Out.Flush()
}

try {
  if ($Action -eq 'displays') {
    Emit ([ordered]@{ ok = $true; displays = @(Get-Displays) })
    exit 0
  }

  if ($Action -eq 'watch') {
    if ($WatchPid -le 0 -or -not $RecoveryPath) { throw 'watch pid and recovery path are required' }
    while (Get-Process -Id $WatchPid -ErrorAction SilentlyContinue) { Start-Sleep -Milliseconds 500 }
    if (Test-Path -LiteralPath $RecoveryPath) {
      $r = Get-Content -LiteralPath $RecoveryPath -Raw | ConvertFrom-Json
      if ([int]$r.pid -eq $WatchPid -and $r.device -and $r.original -and $r.applied) {
        $cur = Mode-Object (Get-CurrentMode ([string]$r.device))
        if ($cur.width -eq [int]$r.applied.width -and $cur.height -eq [int]$r.applied.height) {
          $mode = Find-Mode ([string]$r.device) ([int]$r.original.width) ([int]$r.original.height) ([int]$r.original.refresh) ([int]$r.original.bits)
          if ($mode) { [void](Set-Mode ([string]$r.device) $mode $false) }
        }
        Remove-Item -LiteralPath $RecoveryPath -Force -ErrorAction SilentlyContinue
      }
    }
    Emit ([ordered]@{ ok = $true; watched = $WatchPid })
    exit 0
  }

  $dev = Resolve-Device

  if ($Action -eq 'current') {
    Emit ([ordered]@{ ok = $true; device = $dev; current = Mode-Object (Get-CurrentMode $dev) })
    exit 0
  }

  if ($Action -eq 'modes') {
    Emit ([ordered]@{ ok = $true; device = $dev; current = Mode-Object (Get-CurrentMode $dev); modes = @(Get-Modes $dev) })
    exit 0
  }

  if ($Width -le 0 -or $Height -le 0) { throw 'width and height are required' }

  if ($Action -eq 'hold') {
    # CDS_FULLSCREEN is a temporary mode owned by this process: Windows
    # restores the original mode automatically when the process that set it
    # exits. The previous one-shot helper applied the mode and exited at
    # once, so the screen blacked out and silently reverted. Hold the mode
    # here until Electron asks to restore (stdin line) or dies (stdin EOF).
    $result = Try-SetMode $dev $Width $Height $Refresh $Bits $false
    Emit $result
    if (-not $result.ok) { exit 0 }
    [void][Console]::In.ReadLine()
    $orig = $result.before
    $restore = Try-SetMode $dev ([int]$orig.width) ([int]$orig.height) ([int]$orig.refresh) ([int]$orig.bits) $false
    if (-not $restore.ok) {
      $resetCode = [PharmacyResolutionNative]::ChangeDisplaySettingsEx($dev, [IntPtr]::Zero, [IntPtr]::Zero, [uint32]4, [IntPtr]::Zero)
      if ($resetCode -eq 0) { $restore.ok = $true; $restore.code = 0; $restore.error = '' }
    }
    $restore['restored'] = [bool]$restore.ok
    Emit $restore
    exit 0
  }

  $result = Try-SetMode $dev $Width $Height $Refresh $Bits ($Action -eq 'test')
  if (-not $result.ok -and $Action -eq 'restore') {
    # Last-resort temporary-mode reset; never writes a permanent registry mode.
    $resetCode = [PharmacyResolutionNative]::ChangeDisplaySettingsEx($dev, [IntPtr]::Zero, [IntPtr]::Zero, [uint32]4, [IntPtr]::Zero)
    if ($resetCode -eq 0) { $result.ok = $true; $result.code = 0; $result.error = '' }
  }
  Emit $result
} catch {
  Emit ([ordered]@{ ok = $false; error = $_.Exception.Message })
  exit 1
}
