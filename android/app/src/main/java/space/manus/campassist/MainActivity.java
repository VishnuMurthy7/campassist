package space.manus.campassist;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;
import android.widget.Toast;

import androidx.activity.OnBackPressedCallback;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  private static final long EXIT_CONFIRMATION_WINDOW_MS = 2000L;
  private boolean backPressedOnce = false;
  private final Handler mainHandler = new Handler(Looper.getMainLooper());

  @Override
  protected void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);

    getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
      @Override
      public void handleOnBackPressed() {
        WebView webView = getBridge() == null ? null : getBridge().getWebView();
        if (webView != null && webView.canGoBack()) {
          backPressedOnce = false;
          webView.goBack();
          return;
        }

        if (backPressedOnce) {
          backPressedOnce = false;
          finish();
          return;
        }

        backPressedOnce = true;
        Toast.makeText(MainActivity.this, "Press back again to exit", Toast.LENGTH_SHORT).show();
        mainHandler.postDelayed(() -> backPressedOnce = false, EXIT_CONFIRMATION_WINDOW_MS);
      }
    });
  }
}
