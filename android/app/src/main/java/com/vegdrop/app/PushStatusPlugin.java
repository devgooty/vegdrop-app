package com.vegdrop.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Answers one question before the page touches push: was this APK built with
 * a Firebase config?
 *
 * PushNotifications.register() on a build without google-services.json does
 * not fail politely — FirebaseApp was never initialised and the app crashes.
 * The Google Services Gradle plugin turns that file into string resources,
 * `google_app_id` among them, and Firebase's own auto-init looks for exactly
 * that resource; so its presence is the same test Firebase uses, made without
 * a compile-time dependency on Firebase classes (which the push plugin keeps
 * to itself as an `implementation` dependency).
 *
 * See src/services/nativePush.js, which asks this first and does nothing on
 * a build that answers false.
 */
@CapacitorPlugin(name = "VegDropPush")
public class PushStatusPlugin extends Plugin {

    @PluginMethod
    public void status(PluginCall call) {
        int id = getContext()
            .getResources()
            .getIdentifier("google_app_id", "string", getContext().getPackageName());
        JSObject result = new JSObject();
        result.put("available", id != 0);
        call.resolve(result);
    }
}
