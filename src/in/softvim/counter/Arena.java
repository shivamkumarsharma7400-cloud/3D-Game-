package in.softvim.counter;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;

public final class Arena extends Activity {
    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WebView arena = new WebView(this);
        arena.getSettings().setJavaScriptEnabled(true);
        arena.getSettings().setDomStorageEnabled(true);
        arena.loadUrl("file:///android_asset/index.html");
        setContentView(arena);
    }
}
