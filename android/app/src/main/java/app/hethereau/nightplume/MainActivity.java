package app.hethereau.nightplume;

import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(BackupFilePlugin.class);
        super.onCreate(savedInstanceState);
        if (bridge == null) return;
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                // Close one UI layer per gesture and defer root Back to Android.
                bridge.getWebView().evaluateJavascript(
                    "(() => { const d = document.querySelector('dialog[open]');" +
                    " if (d) { if (!d.querySelector(\"form[aria-busy]\")) d.close(); return true; }" +
                    " if (history.state?.page) { history.back(); return true; }" +
                    " return false; })()",
                    handled -> {
                        if (!"true".equals(handled) && !isFinishing()) {
                            setEnabled(false);
                            getOnBackPressedDispatcher().onBackPressed();
                            setEnabled(true);
                        }
                    }
                );
            }
        });
    }
}
