package com.ema.lifehub;

import android.content.Context;
import android.content.SharedPreferences;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Small persistent store shared by the app, the widget and the notification buttons.
 * - "actions": things done from the widget / notifications while the app was closed; the app applies them to its database.
 * - "widget": the summary the app last sent, updated optimistically by the buttons.
 * - "rem_<group>": scheduled reminders, to re-arm them after a reboot.
 */
final class QuickStore {
    private static final String PREFS = "lifehub_quick";

    private QuickStore() {}

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static JSONArray readArray(Context c, String key) {
        try {
            return new JSONArray(prefs(c).getString(key, "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    static void writeArray(Context c, String key, JSONArray a) {
        prefs(c).edit().putString(key, a.toString()).apply();
    }

    static synchronized void pushAction(Context c, JSONObject action) {
        JSONArray a = readArray(c, "actions");
        a.put(action);
        prefs(c).edit().putString("actions", a.toString()).commit();
    }

    static synchronized JSONArray takeActions(Context c) {
        JSONArray a = readArray(c, "actions");
        prefs(c).edit().putString("actions", "[]").commit();
        return a;
    }

    static JSONObject widget(Context c) {
        try {
            return new JSONObject(prefs(c).getString("widget", "{}"));
        } catch (JSONException e) {
            return new JSONObject();
        }
    }

    static void saveWidget(Context c, JSONObject w) {
        prefs(c).edit().putString("widget", w.toString()).commit();
    }

    static String today() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    static JSONObject parse(String s) {
        if (s == null) return new JSONObject();
        try {
            return new JSONObject(s);
        } catch (JSONException e) {
            return new JSONObject();
        }
    }
}
