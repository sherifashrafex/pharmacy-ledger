package com.sherif.pharmacyledger;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.Environment;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.DownloadListener;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

/**
 * غلاف أندرويد ل«دفتر الصيدلية»: بيفتح صفحة الويب نفسها
 * (https://sherifashrafex.github.io/pharmacy-ledger/) فالبيانات والمزامنة
 * ومفاتيح التخزين ledger- هي هي بتاعة الويب، والجهاز الجديد بيتبنى
 * البيانات من المزامنة أول تشغيل من غير استرجاع يدوي.
 */
public class MainActivity extends Activity {
    private static final String APP_URL = "https://sherifashrafex.github.io/pharmacy-ledger/";
    private static final int FILE_CHOOSER = 1001;

    // نفس ثيمات البرنامج العشرة لصفحة البدء: id, deep, deep2, sideInk, sideMuted,
    // light bg/surface2/ink/muted/accent, dark accent
    private static final String[][] SPLASH_THEMES = {
        {"violet-gold", "#24054d", "#4c1296", "#f5efff", "#d9c8f5", "#f7f1e5", "#f1e8d8", "#241536", "#665a7d", "#b8911f", "#d9b23c"},
        {"ocean", "#04263b", "#075985", "#eef9ff", "#bae6fd", "#eef7fb", "#dff1f8", "#0b2a3a", "#3f6274", "#0284c7", "#38bdf8"},
        {"burgundy-rose", "#3b0714", "#881337", "#fff1f2", "#fecdd3", "#fff5f6", "#ffe4e6", "#3d0a18", "#754354", "#e11d48", "#fb7185"},
        {"petrol-mint", "#042f2e", "#0d6a61", "#ecfdf5", "#99f6e4", "#effaf7", "#d9f2ec", "#07332f", "#3d6862", "#14b8a6", "#2dd4bf"},
        {"emerald-lime", "#052e16", "#116b32", "#f0fdf4", "#bbf7d0", "#f4fbf0", "#e2f5d8", "#12351d", "#49684f", "#65a30d", "#a3e635"},
        {"sunset-violet", "#31135e", "#9a3412", "#fff7ed", "#fed7aa", "#fff7ed", "#ffedd5", "#3b1d12", "#73503f", "#ea580c", "#fb923c"},
        {"charcoal-gold", "#111827", "#374151", "#f9fafb", "#e7d9a8", "#f5f3ee", "#e9e4d8", "#1c1917", "#5c554b", "#b8911f", "#d4af37"},
        {"royal-turquoise", "#172554", "#1d4ed8", "#eff6ff", "#a5f3fc", "#eef6ff", "#dbeafe", "#172554", "#43597a", "#0891b2", "#22d3ee"},
        {"berry-cream", "#4a044e", "#86198f", "#fdf4ff", "#f5d0fe", "#fdf4f8", "#fae3ee", "#43102f", "#71455e", "#db2777", "#f472b6"},
        {"pharmacy-green", "#052e22", "#036b4e", "#ecfdf5", "#f5d97e", "#f2f8f1", "#e0efe0", "#123528", "#466556", "#b8911f", "#d4af37"}
    };
    private WebView web;
    private FrameLayout splash;
    private ValueCallback<Uri[]> fileCallback;


    private String[] splashTheme() {
        SharedPreferences p = getSharedPreferences("theme", MODE_PRIVATE);
        String palette = p.getString("palette", null);
        String mode = p.getString("mode", null);
        String[] t = SPLASH_THEMES[0];
        for (String[] x : SPLASH_THEMES) if (x[0].equals(palette)) t = x;
        boolean dark;
        if ("dark".equals(mode)) dark = true;
        else if ("light".equals(mode)) dark = false;
        else if (palette == null) dark = true; // مفيش اختيار محفوظ: بنفسجي ليلي وذهبي
        else dark = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                == Configuration.UI_MODE_NIGHT_YES;
        // bg1, bg2, ink, muted, logo, accent
        return dark
            ? new String[]{t[2], t[1], t[3], t[4], t[3], t[10], "dark"}
            : new String[]{t[5], t[6], t[7], t[8], t[1], t[9], "light"};
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private FrameLayout makeSplash(String[] c) {
        FrameLayout root = new FrameLayout(this);
        GradientDrawable bg = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{Color.parseColor(c[0]), Color.parseColor(c[1])});
        root.setBackground(bg);
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setGravity(Gravity.CENTER);
        col.setPadding(dp(24), dp(24), dp(24), dp(24));
        Typeface font = null;
        try { font = Typeface.createFromAsset(getAssets(), "ShamelSans.ttf"); } catch (Exception ignored) {}
        ImageView icon = new ImageView(this);
        icon.setImageResource(R.mipmap.ic_launcher);
        col.addView(icon, new LinearLayout.LayoutParams(dp(96), dp(96)));
        TextView title = new TextView(this);
        title.setText("دفتر الصيدلية");
        title.setTextSize(34);
        title.setTextColor(Color.parseColor(c[2]));
        title.setGravity(Gravity.CENTER);
        if (font != null) title.setTypeface(font, Typeface.BOLD);
        LinearLayout.LayoutParams tp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        tp.topMargin = dp(14);
        col.addView(title, tp);
        TextView sub = new TextView(this);
        sub.setText("بيفتح…");
        sub.setTextSize(15);
        sub.setTextColor(Color.parseColor(c[3]));
        sub.setGravity(Gravity.CENTER);
        if (font != null) sub.setTypeface(font);
        LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        sp.topMargin = dp(8);
        col.addView(sub, sp);
        ProgressBar bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        bar.setIndeterminate(true);
        bar.getIndeterminateDrawable().setTint(Color.parseColor(c[5]));
        LinearLayout.LayoutParams bp = new LinearLayout.LayoutParams(dp(180), dp(6));
        bp.topMargin = dp(16);
        col.addView(bar, bp);
        root.addView(col, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        return root;
    }

    private void hideSplash() {
        if (splash != null) { splash.setVisibility(View.GONE); splash = null; }
    }

    public class ThemeBridge {
        @JavascriptInterface
        public void save(String palette, String mode) {
            boolean ok = false;
            for (String[] x : SPLASH_THEMES) if (x[0].equals(palette)) ok = true;
            if (!ok) palette = "violet-gold";
            if (!"light".equals(mode) && !"dark".equals(mode)) mode = "auto";
            getSharedPreferences("theme", MODE_PRIVATE).edit()
                    .putString("palette", palette).putString("mode", mode).apply();
        }
    }

    public class FullscreenBridge {
        private boolean on = false;
        @JavascriptInterface
        public boolean toggle() {
            on = !on;
            runOnUiThread(() -> {
                View decor = getWindow().getDecorView();
                if (on) {
                    decor.setSystemUiVisibility(
                            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
                } else {
                    decor.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
                }
            });
            return on;
        }
    }


    // التحديث المباشر من GitHub جوه البرنامج (2.2.0): تنزيل APK، تحقق حجم وبصمة،
    // وبعدين فتح تأكيد تثبيت أندرويد. مفيش تثبيت صامت.
    public class UpdateBridge {
        @JavascriptInterface
        public void downloadInstall(final String url, final String name,
                                    final long size, final String digest) {
            new Thread(() -> {
                String err = null;
                try {
                    if (url == null || !url.startsWith(
                            "https://github.com/sherifashrafex/pharmacy-ledger/releases/download/"))
                        throw new Exception("رابط التحديث مش من GitHub الرسمي");
                    if (name == null || !name.matches("PharmacyLedger-[0-9.]+\\.apk"))
                        throw new Exception("اسم ملف التحديث مش مظبوط");
                    if (size <= 0 || digest == null || !digest.matches("[0-9a-f]{64}"))
                        throw new Exception("بيانات التحقق من الملف ناقصة");
                    File dir = new File(getCacheDir(), "update");
                    if (!dir.exists()) dir.mkdirs();
                    File part = new File(dir, name + ".part");
                    File dest = new File(dir, name);
                    MessageDigest md = MessageDigest.getInstance("SHA-256");
                    long got = 0; int lastPct = -1;
                    String cur = url;
                    InputStream in = null;
                    for (int hop = 0; hop <= 5; hop++) {
                        HttpURLConnection c = (HttpURLConnection) new URL(cur).openConnection();
                        c.setInstanceFollowRedirects(false);
                        c.setRequestProperty("User-Agent", "PharmacyLedger-Updater");
                        int code = c.getResponseCode();
                        if (code >= 300 && code < 400) {
                            String loc = c.getHeaderField("Location");
                            c.disconnect();
                            if (loc == null || !loc.startsWith("https://"))
                                throw new Exception("رابط غير آمن");
                            cur = loc; continue;
                        }
                        if (code != 200) throw new Exception("التنزيل وقف (" + code + ")");
                        in = c.getInputStream(); break;
                    }
                    if (in == null) throw new Exception("تعذر التنزيل");
                    try (FileOutputStream out = new FileOutputStream(part)) {
                        byte[] buf = new byte[65536]; int n;
                        while ((n = in.read(buf)) > 0) {
                            out.write(buf, 0, n); md.update(buf, 0, n); got += n;
                            int pct = (int) Math.min(99, got * 100 / size);
                            if (pct != lastPct) { lastPct = pct; jsProgress(pct); }
                        }
                    }
                    in.close();
                    if (got != size) { part.delete(); throw new Exception("حجم الملف اللي نزل مش زي المعلن"); }
                    StringBuilder hex = new StringBuilder();
                    for (byte b : md.digest()) hex.append(String.format("%02x", b));
                    if (!hex.toString().equals(digest)) {
                        part.delete(); throw new Exception("بصمة الملف مش مطابقة، فوقفنا التثبيت");
                    }
                    if (dest.exists()) dest.delete();
                    if (!part.renameTo(dest)) throw new Exception("تعذر تجهيز ملف التحديث");
                    jsProgress(100);
                    Uri uri = Uri.parse("content://" + getPackageName()
                            + ".fileprovider/" + dest.getName());
                    Intent intent = new Intent(Intent.ACTION_VIEW);
                    intent.setDataAndType(uri, "application/vnd.android.package-archive");
                    intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
                            | Intent.FLAG_ACTIVITY_NEW_TASK);
                    runOnUiThread(() -> {
                        try { startActivity(intent); }
                        catch (ActivityNotFoundException e) {
                            Toast.makeText(MainActivity.this,
                                    "مش لاقي مثبت يفتح ملف التحديث", Toast.LENGTH_LONG).show();
                        }
                    });
                } catch (Exception e) {
                    err = e.getMessage() != null ? e.getMessage() : "تعذر التنزيل";
                }
                final String ferr = err;
                runOnUiThread(() -> web.evaluateJavascript(
                        "window.__updDone&&window.__updDone(" + (ferr == null) + ","
                        + org.json.JSONObject.quote(ferr == null ? "" : ferr) + ")", null));
            }).start();
        }
        private void jsProgress(final int pct) {
            runOnUiThread(() -> web.evaluateJavascript(
                    "window.__updProgress&&window.__updProgress(" + pct + ")", null));
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        String[] sc = splashTheme();
        getWindow().setStatusBarColor(Color.parseColor(sc[1]));
        getWindow().setNavigationBarColor(Color.parseColor(sc[1]));
        if ("light".equals(sc[6])) {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor(sc[1]));
        FrameLayout root = new FrameLayout(this);
        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        splash = makeSplash(sc);
        root.addView(splash, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        new Handler(Looper.getMainLooper()).postDelayed(this::hideSplash, 8000);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setSupportMultipleWindows(true);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        // UA من غير علامة WebView عشان تسجيل دخول Google ما يرفضش المتصفح المدمج
        String ua = s.getUserAgentString();
        if (ua != null) s.setUserAgentString(ua.replace("; wv", ""));

        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);

        web.addJavascriptInterface(new ThemeBridge(), "PharmacyAndroidTheme");
        web.addJavascriptInterface(new FullscreenBridge(), "PharmacyAndroidFullscreen");
        web.addJavascriptInterface(new UpdateBridge(), "PharmacyAndroidUpdate");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                hideSplash();
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.startsWith("https://sherifashrafex.github.io/")
                        || url.startsWith("https://accounts.google.com/")
                        || url.startsWith("https://www.googleapis.com/")) {
                    return false;
                }
                // أي رابط خارجي (واتساب وغيره) يفتح بره البرنامج
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (ActivityNotFoundException e) {
                    Toast.makeText(MainActivity.this, "مش لاقي برنامج يفتح الرابط ده", Toast.LENGTH_SHORT).show();
                }
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            // نافذة تسجيل دخول Google (GIS) بتتفتح في نفس الـWebView
            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture,
                                          android.os.Message resultMsg) {
                WebView popup = new WebView(MainActivity.this);
                popup.getSettings().setJavaScriptEnabled(true);
                popup.getSettings().setDomStorageEnabled(true);
                String pua = popup.getSettings().getUserAgentString();
                if (pua != null) popup.getSettings().setUserAgentString(pua.replace("; wv", ""));
                CookieManager.getInstance().setAcceptThirdPartyCookies(popup, true);
                popup.setWebViewClient(new WebViewClient());
                popup.setWebChromeClient(new WebChromeClient() {
                    @Override
                    public void onCloseWindow(WebView window) {
                        web.removeView(window);
                    }
                });
                web.addView(popup, new android.view.ViewGroup.LayoutParams(
                        android.view.ViewGroup.LayoutParams.MATCH_PARENT,
                        android.view.ViewGroup.LayoutParams.MATCH_PARENT));
                WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
                transport.setWebView(popup);
                resultMsg.sendToTarget();
                return true;
            }

            // اختيار ملف (استرجاع نسخة)
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                try {
                    startActivityForResult(Intent.createChooser(intent, "اختار ملف النسخة"), FILE_CHOOSER);
                } catch (ActivityNotFoundException e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });

        // تنزيل النسخ الاحتياطية وPDF لفولدر التنزيلات
        web.setDownloadListener(new DownloadListener() {
            @Override
            public void onDownloadStart(String url, String userAgent, String contentDisposition,
                                        String mimeType, long contentLength) {
                if (url != null && url.startsWith("blob:")) {
                    Toast.makeText(MainActivity.this,
                            "التنزيل ده مش مدعوم هنا، جرّب من الإعدادات ← النسخ الاحتياطي",
                            Toast.LENGTH_LONG).show();
                    return;
                }
                try {
                    DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
                    req.setMimeType(mimeType);
                    req.addRequestHeader("User-Agent", userAgent);
                    String name = URLUtil.guessFileName(url, contentDisposition, mimeType);
                    req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name);
                    req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                    DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
                    if (dm != null) dm.enqueue(req);
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "تعذر التنزيل", Toast.LENGTH_SHORT).show();
                }
            }
        });

        if (savedInstanceState != null) {
            web.restoreState(savedInstanceState);
        } else {
            web.loadUrl(APP_URL);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER && fileCallback != null) {
            Uri[] result = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                result = new Uri[]{data.getData()};
            }
            fileCallback.onReceiveValue(result);
            fileCallback = null;
        }
    }

    @Override
    public void onBackPressed() {
        // قفل نافذة منبثقة الأول لو مفتوحة، بعدين رجوع في الصفحة، بعدين خروج
        if (web.getChildCount() > 0) {
            View child = web.getChildAt(web.getChildCount() - 1);
            if (child instanceof WebView) {
                web.removeView(child);
                return;
            }
        }
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }
}
