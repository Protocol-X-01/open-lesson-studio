package org.openlessonstudio.startupcheck;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebViewClient;

// No network permission, arbitrary URLs, JS bridge or real learner profile.
public final class Startup extends Activity {
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        String page = getIntent().getBooleanExtra("baseline", false) ? "before" : "after";
        WebView view = new WebView(this);
        view.getSettings().setJavaScriptEnabled(true);
        view.getSettings().setDomStorageEnabled(true);
        view.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView web, String url) {
                web.evaluateJavascript(
                    "document.querySelector('#welcome-dialog')?.open === true && " +
                    "document.querySelector('#welcome-skip')?.offsetWidth > 0",
                    result -> android.util.Log.i("OLSStartup", page + " ready=" + result));
            }
        });
        setContentView(view);
        view.loadUrl("file:///android_asset/" + page + ".html");
    }
}
