package app.xiaowo.terminalclass;

import android.app.Activity;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.IntentFilter;
import android.content.pm.PackageInstaller;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.MediaStore;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.util.HashMap;
import java.util.Map;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/** 一个只装着网页的外壳：页面放在安装包里，断网也能打开。 */
public class MainActivity extends Activity {
    private static final String HOME = "file:///android_asset/index.html";
    private static final String ACTION_INSTALL = "app.xiaowo.terminalclass.INSTALL_RESULT";
    private static final int REQ_PICK = 41;
    private volatile String pickId;

    /** 系统装新版本时的回话：需要用户点确认，就把确认窗口弹出来。 */
    private final BroadcastReceiver installRx = new BroadcastReceiver() {
        @Override
        public void onReceive(Context ctx, Intent intent) {
            int st = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent confirm = intent.getParcelableExtra(Intent.EXTRA_INTENT);
                try {
                    if (confirm == null) throw new Exception("系统没有给出确认窗口");
                    confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(confirm);
                    tell("__upState", "confirm");
                } catch (Exception e) {
                    tell("__upState", "fail:" + e.getMessage());
                }
            } else if (st == PackageInstaller.STATUS_SUCCESS) {
                tell("__upState", "done");
            } else {
                String m = intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
                tell("__upState", "fail:" + (m == null ? ("状态 " + st) : m));
            }
        }
    };
    private static final int BG = 0xFF0C0C0C;
    private WebView web;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        web.setBackgroundColor(BG);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);   // 记住学到第几步、设置里填的接口
        s.setTextZoom(100);             // 不跟着系统字号放大，免得排版走样
        web.addJavascriptInterface(new Bridge(), "NativeBridge");
        web.setWebViewClient(new WebViewClient() {
            // Python 引擎的文件装在安装包里。网页用 https://app.local/pyodide/... 这个假地址来要，
            // 这里拦下来，直接从安装包里拿给它，不会真的上网。
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (!"app.local".equals(u.getHost())) return null;
                String path = u.getPath() == null ? "" : u.getPath();
                while (path.startsWith("/")) path = path.substring(1);
                Map<String, String> h = new HashMap<>();
                h.put("Access-Control-Allow-Origin", "*");
                h.put("Cache-Control", "max-age=31536000");
                if (path.contains("..") || !path.startsWith("pyodide/"))
                    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
                String mime = path.endsWith(".js") || path.endsWith(".mjs") ? "text/javascript"
                        : path.endsWith(".wasm") ? "application/wasm"
                        : path.endsWith(".json") ? "application/json"
                        : path.endsWith(".zip") ? "application/zip" : "application/octet-stream";
                try {
                    InputStream in = getAssets().open(path);
                    return new WebResourceResponse(mime, null, 200, "OK", h, in);
                } catch (Exception e) {
                    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                Uri u = req.getUrl();
                if ("file".equals(u.getScheme())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }
        });
        setContentView(web);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(installRx, new IntentFilter(ACTION_INSTALL), Context.RECEIVER_NOT_EXPORTED);
        else registerReceiver(installRx, new IntentFilter(ACTION_INSTALL));
        if (saved == null || web.restoreState(saved) == null) web.loadUrl(HOME);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onDestroy() {
        try { unregisterReceiver(installRx); } catch (Exception ignored) { }
        super.onDestroy();
    }

    private void respond(String id, int status, String text) {
        final String js = "window.__nativeResp&&window.__nativeResp(" + JSONObject.quote(id) + "," + status + "," + JSONObject.quote(text == null ? "" : text) + ")";
        runOnUiThread(() -> web.evaluateJavascript(js, null));
    }

    /** 给页面里的某个函数递一句话（下载进度、安装状态）。 */
    private void tell(String fn, String arg) {
        final String js = "window." + fn + "&&window." + fn + "(" + JSONObject.quote(arg == null ? "" : arg) + ")";
        runOnUiThread(() -> web.evaluateJavascript(js, null));
    }

    /** 选完备份文件回来：把里面的文字读出来交给页面。 */
    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != REQ_PICK) return;
        final String id = pickId;
        pickId = null;
        if (id == null) return;
        if (res != RESULT_OK || data == null || data.getData() == null) { respond(id, 0, "没有选文件"); return; }
        final Uri u = data.getData();
        new Thread(() -> {
            try (InputStream in = getContentResolver().openInputStream(u)) {
                if (in == null) throw new Exception("打不开这个文件");
                ByteArrayOutputStream buf = new ByteArrayOutputStream();
                byte[] chunk = new byte[8192];
                int n;
                while ((n = in.read(chunk)) > 0) {
                    buf.write(chunk, 0, n);
                    if (buf.size() > 8 * 1024 * 1024) throw new Exception("文件太大，不像是备份");
                }
                respond(id, 200, buf.toString("UTF-8"));
            } catch (Exception e) {
                respond(id, -1, "读文件出错：" + e.getMessage());
            }
        }).start();
    }

    /** 返回键：页面里有弹出来的东西就先关掉，没有才退到桌面。 */
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(window.__back&&window.__back())===true", v -> {
            if (!"true".equals(v)) moveTaskToBack(true);
        });
    }

    /** 替页面联网：发问（post）和向服务商要模型清单（get）。由系统直接发，不受网页跨域限制。 */
    private final class Bridge {
        @JavascriptInterface
        public void post(String id, String url, String key, String body) {
            send(id, "POST", url, key, body);
        }

        @JavascriptInterface
        public void get(String id, String url, String key) {
            send(id, "GET", url, key, null);
        }

        /** 让用户从手机里选一个文件（导入备份用），读出里面的文字。 */
        @JavascriptInterface
        public void pickText(final String id) {
            pickId = id;
            final Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("*/*");
            runOnUiThread(() -> {
                try {
                    startActivityForResult(i, REQ_PICK);
                } catch (Exception e) {
                    pickId = null;
                    respond(id, -1, "打不开选文件的界面");
                }
            });
        }

        /** 系统现在允不允许这个软件安装应用（自动更新要用）。 */
        @JavascriptInterface
        public boolean canInstall() {
            return Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls();
        }

        @JavascriptInterface
        public boolean openInstallSetting() {
            return launch(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
        }

        /** 下载新版安装包并交给系统安装。下载进度通过 __upProg 告诉页面。 */
        @JavascriptInterface
        public void update(final String id, final String url, final String token) {
            new Thread(() -> {
                HttpURLConnection c = null;
                PackageInstaller.Session s = null;
                try {
                    URL u = new URL(url);
                    String auth = token;
                    for (int hop = 0; ; hop++) {
                        c = (HttpURLConnection) u.openConnection();
                        c.setInstanceFollowRedirects(false);
                        c.setConnectTimeout(20000);
                        c.setReadTimeout(60000);
                        c.setRequestProperty("Accept", "application/octet-stream");
                        c.setRequestProperty("User-Agent", "terminal-class");
                        if (auth != null && !auth.isEmpty()) c.setRequestProperty("Authorization", "Bearer " + auth);
                        int code = c.getResponseCode();
                        if (code >= 300 && code < 400 && hop < 5) {
                            String loc = c.getHeaderField("Location");
                            c.disconnect();
                            if (loc == null) throw new Exception("跳转地址是空的");
                            u = new URL(u, loc);
                            auth = null;   // 跳到存文件的服务器后不能再带令牌
                            continue;
                        }
                        if (code != 200) throw new Exception("下载失败，服务器回的是 " + code);
                        break;
                    }
                    long total = c.getContentLengthLong();
                    PackageInstaller pi = getPackageManager().getPackageInstaller();
                    PackageInstaller.SessionParams sp = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                    sp.setAppPackageName(getPackageName());
                    int sid = pi.createSession(sp);
                    s = pi.openSession(sid);
                    long got = 0;
                    int last = -2;
                    try (InputStream in = c.getInputStream(); OutputStream o = s.openWrite("base.apk", 0, total > 0 ? total : -1)) {
                        byte[] buf = new byte[65536];
                        int n;
                        while ((n = in.read(buf)) > 0) {
                            o.write(buf, 0, n);
                            got += n;
                            int pct = total > 0 ? (int) (got * 100 / total) : -1;
                            if (pct != last) { last = pct; tell("__upProg", String.valueOf(pct)); }
                        }
                        s.fsync(o);
                    }
                    if (got < 1000000) throw new Exception("下载下来的文件太小，不像安装包");
                    Intent cb = new Intent(ACTION_INSTALL).setPackage(getPackageName());
                    int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                    s.commit(PendingIntent.getBroadcast(MainActivity.this, sid, cb, fl).getIntentSender());
                    s.close();
                    s = null;
                    respond(id, 200, "ok");
                } catch (Exception e) {
                    if (s != null) { try { s.abandon(); } catch (Exception ignored) { } }
                    respond(id, -1, e.getClass().getSimpleName() + ": " + e.getMessage());
                } finally {
                    if (c != null) c.disconnect();
                }
            }).start();
        }

        /** 把全部记录存成一个文本文件，放进手机的 Download/终端小课 里。 */
        @JavascriptInterface
        public void saveText(final String id, final String name, final String text) {
            new Thread(() -> {
                int status = 200;
                String msg;
                try {
                    if (Build.VERSION.SDK_INT < 29) throw new Exception("系统版本太旧，存不了文件");
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                    v.put(MediaStore.MediaColumns.MIME_TYPE, "text/plain");
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, "Download/终端小课");
                    Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (u == null) throw new Exception("系统没有给出保存位置");
                    try (OutputStream o = getContentResolver().openOutputStream(u)) {
                        o.write(text.getBytes(StandardCharsets.UTF_8));
                    }
                    msg = "Download/终端小课/" + name;
                } catch (Exception e) {
                    status = -1;
                    msg = e.getClass().getSimpleName() + ": " + e.getMessage();
                }
                reply(id, status, msg);
            }).start();
        }

        /** 开启内置中转站，返回它的端口和口令。 */
        @JavascriptInterface
        public String relayStart() {
            try {
                RelayCore r = RelayService.ensureCore(getApplicationContext());
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
                    runOnUiThread(() -> requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 1));
                }
                startForegroundService(new Intent(MainActivity.this, RelayService.class));
                return new JSONObject().put("running", true).put("port", r.port()).put("token", r.token()).toString();
            } catch (Exception e) {
                return "{\"running\":false,\"error\":" + JSONObject.quote(e.getClass().getSimpleName() + ": " + e.getMessage()) + "}";
            }
        }

        @JavascriptInterface
        public String relayStop() {
            stopService(new Intent(MainActivity.this, RelayService.class));
            RelayService.stopCore();
            return "{\"running\":false}";
        }

        @JavascriptInterface
        public String relayInfo() {
            try {
                return new JSONObject().put("running", RelayService.isRunning()).put("port", RelayCore.DEFAULT_PORT)
                        .put("token", RelayCore.loadToken(RelayService.dataDir(getApplicationContext()))).toString();
            } catch (Exception e) {
                return "{\"running\":false,\"error\":" + JSONObject.quote(String.valueOf(e.getMessage())) + "}";
            }
        }

        /** 后台常驻的两个条件现在各是什么状态：电池优化有没有放行、通知有没有允许。 */
        @JavascriptInterface
        public String bgStatus() {
            try {
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                return new JSONObject()
                        .put("battery", pm != null && pm.isIgnoringBatteryOptimizations(getPackageName()))
                        .put("notify", nm != null && nm.areNotificationsEnabled())
                        .put("brand", String.valueOf(Build.MANUFACTURER)).toString();
            } catch (Exception e) {
                return "{}";
            }
        }

        /**
         * 一键开启后台常驻：先处理电池优化，再处理通知。
         * 能弹系统的确认窗口就弹；这台手机不支持的话，就跳到最接近的设置页。返回值说明做了哪一种。
         */
        @JavascriptInterface
        public String bgRequest() {
            String pkg = getPackageName();
            Intent details = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg));
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null && !pm.isIgnoringBatteryOptimizations(pkg)) {
                if (launch(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + pkg)))) return "battery-dialog";
                if (launch(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))) return "battery-list";
                return launch(details) ? "details" : "fail";
            }
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null && !nm.areNotificationsEnabled()) {
                if (launch(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, pkg))) return "notify-settings";
                return launch(details) ? "details" : "fail";
            }
            return "done";
        }

        /** 打开系统里这个软件的设置页。各家手机自己的“自启动”“后台运行”开关都在这里面。 */
        @JavascriptInterface
        public boolean openAppSettings() {
            return launch(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
        }

        /** 把一段文字放进剪贴板。 */
        @JavascriptInterface
        public void copy(final String text) {
            runOnUiThread(() -> {
                try {
                    ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                    if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("终端小课", text));
                } catch (Exception ignored) { }
            });
        }

        /** 把一段文字交给系统的分享菜单。 */
        @JavascriptInterface
        public void share(final String text) {
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType("text/plain");
                    i.putExtra(Intent.EXTRA_TEXT, text);
                    startActivity(Intent.createChooser(i, "分享到"));
                } catch (Exception ignored) { }
            });
        }

        private void reply(String id, int status, String text) {
            final String js = "window.__nativeResp&&window.__nativeResp(" + JSONObject.quote(id) + "," + status + "," + JSONObject.quote(text) + ")";
            runOnUiThread(() -> web.evaluateJavascript(js, null));
        }

        /** 通用的联网请求：连外部 MCP 服务、和中转站同步都走这里。回给页面的是 {h: 响应头, b: 正文}。 */
        @JavascriptInterface
        public void http(String id, String method, String url, String headersJson, String body) {
            send(id, method, url, null, body, headersJson == null ? "{}" : headersJson);
        }

        private void send(final String id, final String method, final String url, final String key, final String body) {
            send(id, method, url, key, body, null);
        }

        private void send(final String id, final String method, final String url, final String key, final String body, final String headersJson) {
            new Thread(() -> {
                int status = -1;
                String text;
                HttpURLConnection c = null;
                try {
                    c = (HttpURLConnection) new URL(url).openConnection();
                    c.setRequestMethod(method);
                    c.setConnectTimeout(15000);
                    c.setReadTimeout(90000);
                    if (headersJson != null) {
                        JSONObject hs = new JSONObject(headersJson);
                        java.util.Iterator<String> it = hs.keys();
                        while (it.hasNext()) {
                            String k = it.next();
                            c.setRequestProperty(k, hs.getString(k));
                        }
                    } else {
                        c.setRequestProperty("Accept", "application/json");
                        c.setRequestProperty("Authorization", "Bearer " + key);
                        if (body != null) c.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                    }
                    if (body != null) {
                        c.setDoOutput(true);
                        try (OutputStream o = c.getOutputStream()) {
                            o.write(body.getBytes(StandardCharsets.UTF_8));
                        }
                    }
                    int code = c.getResponseCode();
                    InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
                    String raw = in == null ? "" : readAll(in);
                    if (headersJson != null) {
                        JSONObject h = new JSONObject();
                        String ct = c.getHeaderField("Content-Type");
                        String sid = c.getHeaderField("Mcp-Session-Id");
                        if (ct != null) h.put("content-type", ct);
                        if (sid != null) h.put("mcp-session-id", sid);
                        text = new JSONObject().put("h", h).put("b", raw).toString();
                    } else {
                        text = raw;
                    }
                    status = code;
                } catch (Exception e) {
                    status = -1;
                    text = e.getClass().getSimpleName() + ": " + e.getMessage();
                } finally {
                    if (c != null) c.disconnect();
                }
                reply(id, status, text);
            }).start();
        }
    }

    /** 在主线程上打开一个系统页面，告诉调用的人打没打开。 */
    private boolean launch(final Intent intent) {
        final boolean[] ok = {false};
        final CountDownLatch done = new CountDownLatch(1);
        runOnUiThread(() -> {
            try {
                startActivity(intent);
                ok[0] = true;
            } catch (Exception ignored) {
            } finally {
                done.countDown();
            }
        });
        try { done.await(3, TimeUnit.SECONDS); } catch (InterruptedException ignored) { }
        return ok[0];
    }

    private static String readAll(InputStream in) throws Exception {
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        byte[] chunk = new byte[8192];
        int n;
        while ((n = in.read(chunk)) > 0) buf.write(chunk, 0, n);
        in.close();
        return buf.toString("UTF-8");
    }
}
