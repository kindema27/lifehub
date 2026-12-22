package com.ema.lifehub;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Reminders posted by the app itself (not by the notifications plugin) so that their buttons
 * work without opening the app. Item: { id, at (ms), title, body, type: water|deadline|plain, ref, ml, route }.
 */
final class Reminders {
    static final String ACTION = "com.ema.lifehub.REMIND";

    private Reminders() {}

    private static Intent intent(Context c, JSONObject it) {
        Intent i = new Intent(c, ReminderReceiver.class);
        i.setAction(ACTION + "." + it.optInt("id"));
        i.putExtra("item", it.toString());
        return i;
    }

    static void arm(Context c, JSONObject it) {
        long at = it.optLong("at", 0);
        if (at <= System.currentTimeMillis()) return;
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent p = PendingIntent.getBroadcast(c, it.optInt("id"), intent(c, it), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        try {
            if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
            } else {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
            }
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
        }
    }

    static void cancel(Context c, int id) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        JSONObject stub = new JSONObject();
        try {
            stub.put("id", id);
        } catch (Exception ignored) {}
        PendingIntent p = PendingIntent.getBroadcast(c, id, intent(c, stub), PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
        if (p != null) {
            if (am != null) am.cancel(p);
            p.cancel();
        }
    }

    /** Replace every reminder of a group (e.g. "water", "deadline") with a new list. */
    static synchronized void replaceGroup(Context c, String group, JSONArray items) {
        JSONArray old = QuickStore.readArray(c, "rem_" + group);
        for (int i = 0; i < old.length(); i++) {
            JSONObject o = old.optJSONObject(i);
            if (o != null) cancel(c, o.optInt("id"));
        }
        for (int i = 0; i < items.length(); i++) {
            JSONObject it = items.optJSONObject(i);
            if (it != null) arm(c, it);
        }
        QuickStore.writeArray(c, "rem_" + group, items);
    }

    /** After a reboot or an app update alarms are gone: arm again the ones still in the future. */
    static void rearmAll(Context c) {
        for (String group : new String[] {"water", "deadline", "plain", "mobility", "meals", "todos", "focus", "workday", "weekly"}) {
            JSONArray items = QuickStore.readArray(c, "rem_" + group);
            for (int i = 0; i < items.length(); i++) {
                JSONObject it = items.optJSONObject(i);
                if (it != null) arm(c, it);
            }
        }
    }
}
