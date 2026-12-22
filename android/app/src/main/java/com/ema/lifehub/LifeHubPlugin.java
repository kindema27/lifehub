package com.ema.lifehub;

import android.content.Context;
import android.os.VibrationEffect;
import android.os.Vibrator;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
import org.json.JSONException;

/** Bridge between the web app and the native widget / reminders. */
@CapacitorPlugin(name = "LifeHub")
public class LifeHubPlugin extends Plugin {
    private static LifeHubPlugin instance;

    @Override
    public void load() {
        instance = this;
    }

    /** Summary shown by the home screen widget. */
    @PluginMethod
    public void setWidget(PluginCall call) {
        JSObject data = call.getObject("data", new JSObject());
        QuickStore.saveWidget(getContext(), data);
        LifeHubWidget.refresh(getContext());
        WaterWidget.refresh(getContext());
        TodoWidget.refresh(getContext());
        call.resolve();
    }

    /** Actions done from the widget or the notifications, to apply to the database. Empties the queue. */
    @PluginMethod
    public void takeActions(PluginCall call) {
        JSONArray a = QuickStore.takeActions(getContext());
        JSObject ret = new JSObject();
        try {
            ret.put("actions", new JSArray(a.toString()));
        } catch (JSONException e) {
            ret.put("actions", new JSArray());
        }
        call.resolve(ret);
    }

    /** Replace the reminders of a group: { group, items: [{ id, at, title, body, type, ref, ml, route }] }. */
    @PluginMethod
    public void schedule(PluginCall call) {
        String group = call.getString("group", "plain");
        JSArray items = call.getArray("items", new JSArray());
        Notifs.ensureChannels(getContext());
        Reminders.replaceGroup(getContext(), group, items);
        call.resolve();
    }

    /** Fixed notification of the gym session: { state } (see Workout), or { state: null } to remove it. */
    @PluginMethod
    public void setWorkout(PluginCall call) {
        JSObject st = call.getObject("state", null);
        Workout.set(getContext(), st == null || !st.has("sessionId") ? null : st);
        call.resolve();
    }

    /** Vibration pattern { pattern: [on, off, on, …] } in ms (the WebView ignores navigator.vibrate). */
    @PluginMethod
    public void vibrate(PluginCall call) {
        JSArray p = call.getArray("pattern", new JSArray());
        int n = p.length();
        long[] timings = new long[n + 1];
        timings[0] = 0;
        for (int i = 0; i < n; i++) timings[i + 1] = Math.max(0, p.optLong(i, 0));
        Vibrator v = (Vibrator) getContext().getSystemService(Context.VIBRATOR_SERVICE);
        if (v != null && v.hasVibrator() && n > 0) v.vibrate(VibrationEffect.createWaveform(timings, -1));
        call.resolve();
    }

    /** Tell the running app that something was done from the widget or a notification. */
    static void emit() {
        LifeHubPlugin p = instance;
        if (p != null) p.notifyListeners("quickAction", new JSObject());
    }
}
