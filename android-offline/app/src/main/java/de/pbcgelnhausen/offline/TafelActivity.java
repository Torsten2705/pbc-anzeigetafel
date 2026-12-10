package de.pbcgelnhausen.offline;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/**
 * „TM Scorer Offline“: zeigt die mitgelieferte Anzeigetafel (assets/tafel/index.html) im Vollbild.
 * Kein Internet, kein Server. Spielstand und Einstellungen bleiben im Speicher der App (localStorage).
 */
public class TafelActivity extends Activity {
    private static final String START = "file:///android_asset/tafel/index.html";
    private static final int LOGO = 1;
    private WebView web;
    private ValueCallback<Uri[]> datei;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); // Bildschirm bleibt an
        web = new WebView(this);
        web.setBackgroundColor(0xFF071629);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);          // Spielstand und Einstellungen speichern
        s.setAllowFileAccess(true);            // Tafel liegt als Datei in der App
        s.setMediaPlaybackRequiresUserGesture(false); // Töne (Shot-Clock)
        s.setTextZoom(100);                    // Systemschriftgröße verzerrt die Tafel nicht
        web.setWebViewClient(new WebViewClient() {
            // Nur die eigenen Dateien öffnen, keine Links nach draußen (es gibt ohnehin kein Internet)
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !r.getUrl().toString().startsWith("file:///android_asset/");
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            // „Logo hochladen“ in den Einstellungen: Bild aus der Galerie wählen
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (datei != null) datei.onReceiveValue(null);
                datei = cb;
                try {
                    startActivityForResult(p.createIntent(), LOGO);
                } catch (Exception e) {
                    datei = null;
                    return false;
                }
                return true;
            }
        });
        setContentView(web);
        vollbild();
        if (state == null || web.restoreState(state) == null) web.loadUrl(START);
    }

    @Override
    protected void onActivityResult(int code, int res, Intent data) {
        if (code == LOGO && datei != null) {
            datei.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            datei = null;
        } else super.onActivityResult(code, res, data);
    }

    @Override
    public void onWindowFocusChanged(boolean f) {
        super.onWindowFocusChanged(f);
        if (f) vollbild();
    }

    @SuppressWarnings("deprecation")
    private void vollbild() {
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onPause() { super.onPause(); web.onPause(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); vollbild(); }

    // Zurück-Taste beendet die Tafel nicht aus Versehen mitten im Spiel: App nur in den Hintergrund
    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() { moveTaskToBack(true); }
}
