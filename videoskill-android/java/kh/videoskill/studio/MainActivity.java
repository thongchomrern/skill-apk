package kh.videoskill.studio;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInfo;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.speech.tts.TextToSpeech;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

public class MainActivity extends Activity implements TextToSpeech.OnInitListener {

    private static final int FILE_CHOOSER_REQUEST = 1001;

    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private String pendingSharedText = "";
    private String pendingSharedVideoJson = "";
    private boolean pageLoaded = false;
    private long activeDownloadId = -1L;
    private BroadcastReceiver downloadReceiver;
    private TextToSpeech tts;
    private boolean ttsReady = false;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        tts = new TextToSpeech(this, this);

        webView = new WebView(this);
        webView.setBackgroundColor(0xFFF7F6F2);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                pageLoaded = true;
                if (!pendingSharedText.isEmpty()) {
                    dispatchSharedText(pendingSharedText);
                }
                if (!pendingSharedVideoJson.isEmpty()) {
                    dispatchSharedVideo(pendingSharedVideoJson);
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                    WebView view,
                    ValueCallback<Uri[]> callback,
                    FileChooserParams params
            ) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;

                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                String[] accepts = params != null ? params.getAcceptTypes() : null;
                boolean wantsJson = false;
                if (accepts != null) {
                    for (String a : accepts) {
                        if (a != null && (a.contains("json") || a.contains(".json"))) {
                            wantsJson = true;
                            break;
                        }
                    }
                }
                if (wantsJson) {
                    intent.setType("*/*");
                    intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/json", "text/plain", "*/*"});
                } else {
                    intent.setType("video/*");
                    intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"video/mp4", "video/quicktime", "video/webm", "video/x-matroska", "video/*"});
                }

                try {
                    startActivityForResult(
                            Intent.createChooser(intent, wantsJson ? "ជ្រើសរើស Backup (.json)" : "ជ្រើសរើសវីដេអូ"),
                            FILE_CHOOSER_REQUEST
                    );
                } catch (Exception e) {
                    filePathCallback.onReceiveValue(null);
                    filePathCallback = null;
                    Toast.makeText(MainActivity.this, "Cannot open video picker", Toast.LENGTH_SHORT).show();
                    return false;
                }
                return true;
            }
        });

        registerDownloadReceiver();
        handleIncomingIntent(getIntent());
        webView.loadUrl("file:///android_asset/www/index.html");
    }

    @Override
    public void onInit(int status) {
        if (status == TextToSpeech.SUCCESS) {
            ttsReady = true;
            int res = tts.setLanguage(new Locale("km", "KH"));
            if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                tts.setLanguage(Locale.US);
            }
        }
    }

    @SuppressLint("UnspecifiedRegisterReceiverFlag")
    private void registerDownloadReceiver() {
        downloadReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                long id = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L);
                if (id != activeDownloadId || id <= 0L) return;

                DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
                if (dm == null) return;

                DownloadManager.Query q = new DownloadManager.Query().setFilterById(id);
                Cursor cursor = dm.query(q);
                boolean succeeded = false;
                if (cursor != null) {
                    try {
                        if (cursor.moveToFirst()) {
                            int statusIdx = cursor.getColumnIndex(DownloadManager.COLUMN_STATUS);
                            if (statusIdx >= 0 && cursor.getInt(statusIdx) == DownloadManager.STATUS_SUCCESSFUL) {
                                succeeded = true;
                            }
                        }
                    } finally {
                        cursor.close();
                    }
                }

                if (succeeded) {
                    Uri apkUri = dm.getUriForDownloadedFile(id);
                    notifyJsUpdateState("downloaded", "ទាញយករួចរាល់! កំពុងបើកផ្ទាំងដំឡើង...");
                    if (apkUri != null) {
                        launchApkInstaller(apkUri);
                    }
                } else {
                    notifyJsUpdateState("error", "ទាញយក Update មិនបានសម្រេច។ សូមពិនិត្យអ៊ីនធឺណិត ឬ Link។");
                }
                activeDownloadId = -1L;
            }
        };

        IntentFilter filter = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
        if (Build.VERSION.SDK_INT >= 33) {
            registerReceiver(downloadReceiver, filter, Context.RECEIVER_EXPORTED);
        } else {
            registerReceiver(downloadReceiver, filter);
        }
    }

    private void launchApkInstaller(Uri apkUri) {
        try {
            Intent install = new Intent(Intent.ACTION_VIEW);
            install.setDataAndType(apkUri, "application/vnd.android.package-archive");
            install.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivity(install);
        } catch (Exception e) {
            Toast.makeText(this, "សូមបើក Downloads ដើម្បីចុចដំឡើង APK", Toast.LENGTH_LONG).show();
            notifyJsUpdateState("error", "សូមបើកកម្មវិធី Files → Downloads ដើម្បីចុចដំឡើង APK។");
        }
    }

    private void notifyJsUpdateState(final String state, final String message) {
        if (webView == null) return;
        final String jsState = JSONObject.quote(state);
        final String jsMsg = JSONObject.quote(message);
        webView.post(() -> webView.evaluateJavascript(
                "if(window.onUpdateDownloadState){window.onUpdateDownloadState(" + jsState + "," + jsMsg + ");}",
                null
        ));
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIncomingIntent(intent);
        if (pageLoaded && !pendingSharedText.isEmpty()) {
            dispatchSharedText(pendingSharedText);
        }
    }

    private void handleIncomingIntent(Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        String type = intent.getType();
        if (!Intent.ACTION_SEND.equals(action) || type == null) return;

        if (type.startsWith("text/")) {
            String shared = intent.getStringExtra(Intent.EXTRA_TEXT);
            if (shared != null && !shared.trim().isEmpty()) {
                pendingSharedText = shared.trim();
            }
        } else if (type.startsWith("video/")) {
            final Uri videoUri = Build.VERSION.SDK_INT >= 33
                    ? intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri.class)
                    : (Uri) intent.getParcelableExtra(Intent.EXTRA_STREAM);
            if (videoUri != null) {
                extractSharedVideoAsync(videoUri);
            }
        }
    }

    private String queryDisplayName(Uri uri) {
        String name = "shared-video.mp4";
        try (Cursor c = getContentResolver().query(uri, null, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                int idx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) {
                    String n = c.getString(idx);
                    if (n != null && !n.trim().isEmpty()) name = n;
                }
            }
        } catch (Exception ignored) { }
        return name;
    }

    private long queryFileSize(Uri uri) {
        try (Cursor c = getContentResolver().query(uri, null, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                int idx = c.getColumnIndex(OpenableColumns.SIZE);
                if (idx >= 0 && !c.isNull(idx)) return c.getLong(idx);
            }
        } catch (Exception ignored) { }
        return 0L;
    }

    private void extractSharedVideoAsync(final Uri videoUri) {
        final String displayName = queryDisplayName(videoUri);
        final long fileSize = queryFileSize(videoUri);
        runOnUiThread(() -> Toast.makeText(this, "កំពុងអានវីដេអូ: " + displayName, Toast.LENGTH_SHORT).show());

        new Thread(() -> {
            JSONObject payload = new JSONObject();
            MediaMetadataRetriever retriever = new MediaMetadataRetriever();
            try {
                retriever.setDataSource(MainActivity.this, videoUri);

                String durStr = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION);
                String wStr = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH);
                String hStr = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT);
                String rotStr = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION);

                long durMs = durStr != null ? Long.parseLong(durStr) : 0L;
                int w = wStr != null ? Integer.parseInt(wStr) : 0;
                int h = hStr != null ? Integer.parseInt(hStr) : 0;
                int rot = rotStr != null ? Integer.parseInt(rotStr) : 0;
                if (rot == 90 || rot == 270) {
                    int tmp = w;
                    w = h;
                    h = tmp;
                }

                JSONArray framesArr = new JSONArray();
                JSONArray paletteArr = new JSONArray();
                if (durMs > 0) {
                    double[] ratios = new double[]{0.08, 0.24, 0.42, 0.60, 0.78, 0.92};
                    int[] samplePalette = new int[5];
                    int palCount = 0;

                    for (double r : ratios) {
                        long timeUs = Math.max(0L, Math.min(durMs * 1000L - 50000L, (long) (durMs * 1000.0 * r)));
                        Bitmap bmp = retriever.getFrameAtTime(timeUs, MediaMetadataRetriever.OPTION_CLOSEST_SYNC);
                        if (bmp == null) continue;

                        int tw = 320;
                        int th = bmp.getWidth() > 0
                                ? Math.max(160, (int) Math.round((double) bmp.getHeight() / bmp.getWidth() * tw))
                                : 180;
                        Bitmap scaled = Bitmap.createScaledBitmap(bmp, tw, th, true);

                        if (palCount < 5) {
                            int px = scaled.getPixel(tw / 2, th / 2);
                            samplePalette[palCount++] = px;
                        }

                        ByteArrayOutputStream baos = new ByteArrayOutputStream();
                        scaled.compress(Bitmap.CompressFormat.JPEG, 70, baos);
                        String b64 = Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP);
                        framesArr.put("data:image/jpeg;base64," + b64);

                        if (scaled != bmp) scaled.recycle();
                        bmp.recycle();
                    }

                    for (int i = 0; i < palCount; i++) {
                        int c = samplePalette[i];
                        String hex = String.format(Locale.US, "#%02X%02X%02X", (c >> 16) & 0xFF, (c >> 8) & 0xFF, c & 0xFF);
                        paletteArr.put(hex);
                    }
                }

                payload.put("filename", displayName);
                payload.put("file_size", fileSize);
                payload.put("duration_sec", Math.round(durMs / 1000.0));
                if (w > 0) payload.put("width", w);
                if (h > 0) payload.put("height", h);
                payload.put("frames", framesArr);
                payload.put("palette", paletteArr);
            } catch (Exception e) {
                try {
                    payload.put("filename", displayName);
                    payload.put("file_size", fileSize);
                    payload.put("duration_sec", 0);
                    payload.put("frames", new JSONArray());
                    payload.put("palette", new JSONArray());
                    payload.put("note", "Imported via Share (" + e.getClass().getSimpleName() + ")");
                } catch (Exception ignored) { }
            } finally {
                try {
                    retriever.release();
                } catch (Exception ignored) { }
            }

            final String jsonStr = payload.toString();
            pendingSharedVideoJson = jsonStr;
            if (pageLoaded && webView != null) {
                dispatchSharedVideo(jsonStr);
            }
        }).start();
    }

    private void dispatchSharedText(final String text) {
        final String escaped = JSONObject.quote(text);
        webView.post(() -> webView.evaluateJavascript(
                "if(window.onSharedLink){window.onSharedLink(" + escaped + ");}",
                null
        ));
    }

    private void dispatchSharedVideo(final String jsonStr) {
        final String escaped = JSONObject.quote(jsonStr);
        webView.post(() -> webView.evaluateJavascript(
                "if(window.onSharedVideo){window.onSharedVideo(" + escaped + ");}",
                null
        ));
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == FILE_CHOOSER_REQUEST) {
            if (filePathCallback == null) return;
            Uri[] results = null;
            if (resultCode == Activity.RESULT_OK && data != null) {
                Uri dataUri = data.getData();
                if (dataUri != null) {
                    results = new Uri[]{dataUri};
                }
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        } else {
            super.onActivityResult(requestCode, resultCode, data);
        }
    }

    @Override
    protected void onDestroy() {
        if (downloadReceiver != null) {
            try {
                unregisterReceiver(downloadReceiver);
            } catch (Exception ignored) { }
        }
        if (tts != null) {
            try {
                tts.stop();
                tts.shutdown();
            } catch (Exception ignored) { }
        }
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    public class AndroidBridge {
        @JavascriptInterface
        public void shareText(final String text, final String title) {
            runOnUiThread(() -> {
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType("text/plain");
                send.putExtra(Intent.EXTRA_SUBJECT, title != null ? title : "VideoSkill Studio");
                send.putExtra(Intent.EXTRA_TEXT, text != null ? text : "");
                startActivity(Intent.createChooser(send, "ចែករំលែក / Share"));
            });
        }

        @JavascriptInterface
        public String saveFileToDownloads(final String content, final String filename, final String mimeType) {
            try {
                String safeName = (filename != null && !filename.trim().isEmpty())
                        ? filename.replaceAll("[^0-9A-Za-z._\\u1780-\\u17FF-]", "_")
                        : "videoskill-export.txt";
                String mime = (mimeType != null && !mimeType.isEmpty()) ? mimeType : "text/plain";
                byte[] bytes = (content != null ? content : "").getBytes(StandardCharsets.UTF_8);

                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Downloads.DISPLAY_NAME, safeName);
                    values.put(MediaStore.Downloads.MIME_TYPE, mime);
                    values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/VideoSkill");
                    ContentResolver cr = getContentResolver();
                    Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) return "{\"ok\":false,\"message\":\"Cannot create file\"}";
                    try (OutputStream os = cr.openOutputStream(uri)) {
                        if (os != null) os.write(bytes);
                    }
                    return "{\"ok\":true,\"path\":\"Downloads/VideoSkill/" + safeName + "\"}";
                } else {
                    File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "VideoSkill");
                    if (!dir.exists()) dir.mkdirs();
                    File out = new File(dir, safeName);
                    try (FileOutputStream fos = new FileOutputStream(out)) {
                        fos.write(bytes);
                    }
                    return "{\"ok\":true,\"path\":\"Downloads/VideoSkill/" + safeName + "\"}";
                }
            } catch (Exception e) {
                return "{\"ok\":false,\"message\":" + JSONObject.quote(e.getMessage() != null ? e.getMessage() : "Save error") + "}";
            }
        }

        @JavascriptInterface
        public boolean speakText(final String text, final String langCode) {
            if (!ttsReady || tts == null || text == null || text.trim().isEmpty()) return false;
            runOnUiThread(() -> {
                if ("en".equals(langCode)) {
                    tts.setLanguage(Locale.US);
                } else {
                    int res = tts.setLanguage(new Locale("km", "KH"));
                    if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                        tts.setLanguage(Locale.US);
                    }
                }
                tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "vs_tts_" + System.currentTimeMillis());
            });
            return true;
        }

        @JavascriptInterface
        public void stopSpeaking() {
            if (tts != null) {
                runOnUiThread(() -> tts.stop());
            }
        }

        @JavascriptInterface
        public String getClipboardText() {
            try {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null && cm.hasPrimaryClip() && cm.getPrimaryClip() != null && cm.getPrimaryClip().getItemCount() > 0) {
                    CharSequence txt = cm.getPrimaryClip().getItemAt(0).coerceToText(MainActivity.this);
                    return txt != null ? txt.toString() : "";
                }
            } catch (Exception ignored) { }
            return "";
        }

        @JavascriptInterface
        public String consumePendingSharedText() {
            String value = pendingSharedText;
            pendingSharedText = "";
            return value != null ? value : "";
        }

        @JavascriptInterface
        public String consumePendingSharedVideo() {
            String value = pendingSharedVideoJson;
            pendingSharedVideoJson = "";
            return value != null ? value : "";
        }

        @JavascriptInterface
        public String getAppVersionJson() {
            try {
                PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
                long code = Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
                JSONObject obj = new JSONObject();
                obj.put("package", getPackageName());
                obj.put("version_name", info.versionName != null ? info.versionName : "1.3.0");
                obj.put("version_code", code);
                return obj.toString();
            } catch (Exception e) {
                return "{\"package\":\"kh.videoskill.studio\",\"version_name\":\"1.3.0\",\"version_code\":8}";
            }
        }

        @JavascriptInterface
        public void downloadAndInstallApk(final String apkUrl, final String versionName) {
            runOnUiThread(() -> {
                if (apkUrl == null || !(apkUrl.startsWith("http://") || apkUrl.startsWith("https://"))) {
                    notifyJsUpdateState("error", "URL សម្រាប់ទាញយក APK មិនត្រឹមត្រូវទេ។");
                    return;
                }
                try {
                    DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
                    if (dm == null) {
                        openExternalUrl(apkUrl);
                        return;
                    }
                    String safeVer = (versionName != null && !versionName.isEmpty())
                            ? versionName.replaceAll("[^0-9A-Za-z._-]", "")
                            : "latest";
                    String fileName = "VideoSkill-Studio-v" + safeVer + ".apk";

                    DownloadManager.Request req = new DownloadManager.Request(Uri.parse(apkUrl));
                    req.setTitle("VideoSkill Studio v" + safeVer);
                    req.setDescription("កំពុងទាញយកកំណែ Update ថ្មី...");
                    req.setMimeType("application/vnd.android.package-archive");
                    req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                    req.setDestinationInExternalFilesDir(
                            MainActivity.this,
                            Environment.DIRECTORY_DOWNLOADS,
                            fileName
                    );
                    req.setAllowedOverMetered(true);
                    req.setAllowedOverRoaming(true);

                    activeDownloadId = dm.enqueue(req);
                    notifyJsUpdateState("downloading", "កំពុងទាញយក APK ក្នុង Notification Bar...");
                } catch (Exception e) {
                    openExternalUrl(apkUrl);
                    notifyJsUpdateState("browser", "កំពុងបើក Link ទាញយកតាម Browser...");
                }
            });
        }

        @JavascriptInterface
        public void openExternalUrl(final String url) {
            runOnUiThread(() -> {
                try {
                    Intent view = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    view.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(view);
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Cannot open URL", Toast.LENGTH_SHORT).show();
                }
            });
        }
    }
}
