package com.vegdrop.app;

import android.Manifest;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.LocationManager;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AlertDialog;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.location.LocationManagerCompat;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import com.google.android.gms.common.api.ResolvableApiException;
import com.google.android.gms.location.LocationRequest;
import com.google.android.gms.location.LocationServices;
import com.google.android.gms.location.LocationSettingsRequest;
import com.google.android.gms.location.Priority;
import java.util.Locale;
import java.util.function.Consumer;

public class MainActivity extends BridgeActivity {

    private boolean locationWasOff = false;

    // The status/navigation bar sizes last reported by Android, in pixels, and
    // whether the keyboard is up. Kept so a fresh page load can be told again.
    private Insets barInsets = Insets.NONE;
    private boolean keyboardUp = false;

    // Told whether location ended up on, once Google's dialog closes.
    private Consumer<Boolean> pendingEnable;

    private final ActivityResultLauncher<IntentSenderRequest> enableLocation = registerForActivityResult(
        new ActivityResultContracts.StartIntentSenderForResult(),
        result -> {
            syncLocationState();
            Consumer<Boolean> done = pendingEnable;
            pendingEnable = null;
            if (done != null) done.accept(isLocationOn());
        }
    );

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Before super: Capacitor reads the plugin list while creating the bridge.
        registerPlugin(LocationPlugin.class);
        registerPlugin(SpeechPlugin.class);
        super.onCreate(savedInstanceState);
        // Draw behind a transparent status bar so each screen's own header colour
        // runs to the top. The site pads for it with var(--vd-safe-top)
        // (viewport-fit=cover), which watchSystemBars() keeps right on every
        // WebView version; Android 15+ forces edge-to-edge anyway, older ones don't.
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        watchSystemBars();

        /*
         * Back steps back through the page's own history.
         *
         * Capacitor's core does not handle the button at all — that lives in the
         * App plugin, which this app does not use — so it fell through to
         * Android's default and closed VegDrop from every screen: a product page,
         * the basket, the sign-in screen. The site keeps one history entry per
         * thing on screen (src/lib/backStack.js), so going back one entry is
         * exactly "close what is on top". With none left, the default applies.
         */
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView webView = getBridge() == null ? null : getBridge().getWebView();
                if (webView != null && webView.canGoBack()) {
                    webView.goBack();
                    return;
                }
                setEnabled(false);
                getOnBackPressedDispatcher().onBackPressed();
                setEnabled(true);
            }
        });
    }

    /**
     * Draw behind the status bar on every phone, and tell the page how tall it is.
     *
     * Capacitor 8's SystemBars plugin does this only on Android WebView 140+.
     * On anything older it pads the whole WebView down below the bars, so the
     * strip behind the clock showed the window's white background instead of
     * each screen's own header colour — "the app does not reach the status
     * bar" on every page at once, on exactly the older phones least likely to
     * be updated. Its reason is real: before 140, WebView answers 0 to
     * env(safe-area-inset-top) even when the page is drawn under the bar, so a
     * header would sit under the clock.
     *
     * So it is switched off (`SystemBars.insetsHandling: "disable"` in
     * capacitor.config.json) and this does both halves itself, on every
     * version: the bars are passed through to the WebView, so env() is right
     * wherever WebView supports it, AND their size is written to
     * --safe-area-inset-* on <html>, which src/index.css folds into
     * --vd-safe-top / --vd-safe-bottom with max(), so it is right where env()
     * is not. On 140+ both say the same number and nothing is padded twice.
     *
     * Edge-to-edge also turns off the keyboard resize, so the page is lifted
     * by the keyboard's height here, and the bottom inset is reported as 0
     * while the keyboard covers the navigation bar.
     */
    private void watchSystemBars() {
        final View decor = getWindow().getDecorView();
        final int bars = WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout();

        ViewCompat.setOnApplyWindowInsetsListener(decor, (v, insets) -> {
            Insets b = insets.getInsets(bars);
            boolean ime = insets.isVisible(WindowInsetsCompat.Type.ime());
            int imeBottom = insets.getInsets(WindowInsetsCompat.Type.ime()).bottom;

            v.setPadding(0, 0, 0, ime ? imeBottom : 0);
            barInsets = b;
            keyboardUp = ime;
            publishBarInsets();

            // Not CONSUMED: consuming stops the WebView recalculating env() at all
            // (https://issues.chromium.org/issues/461332423).
            return new WindowInsetsCompat.Builder(insets)
                .setInsets(bars, Insets.of(b.left, b.top, b.right, ime ? 0 : b.bottom))
                .build();
        });

        // The values live in an inline style on <html>, which a full page load
        // throws away; say them again each time a page appears.
        getBridge().addWebViewListener(new WebViewListener() {
            @Override
            public void onPageCommitVisible(WebView view, String url) {
                publishBarInsets();
            }

            @Override
            public void onPageLoaded(WebView view) {
                publishBarInsets();
            }
        });

        ViewCompat.requestApplyInsets(decor);
    }

    private void publishBarInsets() {
        if (getBridge() == null) return;
        final WebView webView = getBridge().getWebView();
        if (webView == null) return;

        // Android measures in device pixels; CSS wants density-independent ones.
        float density = getResources().getDisplayMetrics().density;
        final String script = String.format(
            Locale.US,
            "(function(s){" +
                "s.setProperty('--safe-area-inset-top','%.1fpx');" +
                "s.setProperty('--safe-area-inset-right','%.1fpx');" +
                "s.setProperty('--safe-area-inset-bottom','%.1fpx');" +
                "s.setProperty('--safe-area-inset-left','%.1fpx');" +
            "})(document.documentElement.style);",
            barInsets.top / density,
            barInsets.right / density,
            keyboardUp ? 0f : barInsets.bottom / density,
            barInsets.left / density
        );
        webView.post(() -> webView.evaluateJavascript(script, null));
    }

    @Override
    public void onResume() {
        super.onResume();
        syncLocationState();
    }

    /** Also fires when the quick-settings shade closes, which does not pause the activity. */
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) syncLocationState();
    }

    /**
     * Google's one-tap "Turn on location" dialog. Called by LocationPlugin when
     * the page's "Enable device location" is tapped (LocationRequiredSheet) —
     * a WebView has no way to offer this itself, so with location off the
     * page's position request simply failed.
     */
    public void promptEnableLocation(Consumer<Boolean> done) {
        LocationSettingsRequest request = new LocationSettingsRequest.Builder()
            .addLocationRequest(new LocationRequest.Builder(Priority.PRIORITY_BALANCED_POWER_ACCURACY, 10_000).build())
            .setAlwaysShow(true)
            .build();

        LocationServices.getSettingsClient(this)
            .checkLocationSettings(request)
            .addOnSuccessListener(this, response -> done.accept(isLocationOn()))
            .addOnFailureListener(this, e -> {
                if (e instanceof ResolvableApiException) {
                    try {
                        pendingEnable = done;
                        enableLocation.launch(
                            new IntentSenderRequest.Builder(((ResolvableApiException) e).getResolution()).build()
                        );
                        return;
                    } catch (RuntimeException ignored) {
                        pendingEnable = null;
                    }
                }
                // No usable Google Play services (some Huawei phones, de-Googled ROMs).
                showLocationSettingsDialog();
                done.accept(false);
            });
    }

    private void showLocationSettingsDialog() {
        if (isFinishing() || isDestroyed()) return;
        new AlertDialog.Builder(this)
            .setTitle(R.string.location_off_title)
            .setMessage(R.string.location_off_message)
            .setPositiveButton(R.string.location_off_open_settings, (dialog, which) -> {
                try {
                    startActivity(new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS));
                } catch (ActivityNotFoundException ignored) {
                    // Nothing to open; the page still offers to pick an address by hand.
                }
            })
            .setNegativeButton(R.string.location_off_not_now, null)
            .show();
    }

    /**
     * Tell the page when location comes on, however it happened — the dialog
     * above, Settings, or the quick-settings tile. Its first attempt failed while
     * location was off and nothing would otherwise make it try again.
     */
    private void syncLocationState() {
        boolean on = isLocationOn();
        if (on && locationWasOff) {
            WebView webView = getBridge() == null ? null : getBridge().getWebView();
            if (webView != null) {
                webView.evaluateJavascript("window.dispatchEvent(new Event('vegdrop:locationon'))", null);
            }
        }
        locationWasOff = !on;
    }

    public boolean isLocationOn() {
        LocationManager manager = (LocationManager) getSystemService(LOCATION_SERVICE);
        return manager != null && LocationManagerCompat.isLocationEnabled(manager);
    }

    /** Approximate is enough: the page only needs which markets are near. */
    public boolean hasLocationPermission() {
        return (
            ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
            ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
        );
    }
}
