package com.ema.lifehub;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.drawable.Icon;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Fixed notification while a gym session is running: a live clock (set, rest countdown or whole session)
 * and buttons to finish / start a set without opening the app.
 *
 * State sent by the app (stored in QuickStore "workout"):
 * { sessionId, title, sessionStart, running: { setId, label, restSec, since } | null, restUntil, plan: [{ setId, label, restSec }] }
 * "plan" is the list of sets still to do, in the order the app suggests. The buttons move along it on their own
 * and queue what happened ({ kind: "workout", op: "start" | "end" | "rest", ... }) for the app's database.
 */
final class Workout {
    static final int NOTIF_ID = 4100;
    static final int REST_ALARM_ID = 4101;
    static final int CUE10_ID = 4102;
    static final int CUE3_ID = 4103;
    static final String CHANNEL = "workout";
    static final String ACTION = "com.ema.lifehub.WORKOUT";

    private Workout() {}

    static JSONObject state(Context c) {
        return QuickStore.parse(QuickStore.prefs(c).getString("workout", null));
    }

    static void save(Context c, JSONObject s) {
        if (s == null) QuickStore.prefs(c).edit().remove("workout").commit();
        else QuickStore.prefs(c).edit().putString("workout", s.toString()).commit();
    }

    /** From the app: new state (or null to remove the notification). */
    static void set(Context c, JSONObject s) {
        save(c, s);
        armRest(c, s);
        render(c);
    }

    static void ensureChannel(Context c) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || nm.getNotificationChannel(CHANNEL) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Allenamento in corso", NotificationManager.IMPORTANCE_LOW);
        ch.setDescription("Tempo della serie e del recupero, con i pulsanti per segnare le serie");
        ch.setShowBadge(false);
        nm.createNotificationChannel(ch);
    }

    private static PendingIntent button(Context c, String op) {
        Intent i = new Intent(c, WorkoutReceiver.class);
        i.setAction(ACTION + "." + op);
        i.putExtra("op", op);
        return PendingIntent.getBroadcast(c, ("workout:" + op).hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static Notification.Action action(Context c, String title, String op) {
        return new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_stat_gym), title, button(c, op)).build();
    }

    private static JSONObject first(JSONObject s) {
        JSONArray plan = s.optJSONArray("plan");
        return plan != null && plan.length() > 0 ? plan.optJSONObject(0) : null;
    }

    /** Draw the notification from the stored state. */
    static void render(Context c) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        JSONObject s = state(c);
        if (!s.has("sessionId")) {
            nm.cancel(NOTIF_ID);
            return;
        }
        ensureChannel(c);
        long now = System.currentTimeMillis();
        JSONObject running = s.optJSONObject("running");
        long restUntil = s.optLong("restUntil", 0);
        JSONObject next = first(s);
        String session = s.optString("title", "Allenamento");

        Notification.Builder b = new Notification.Builder(c, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_gym)
            .setColor(0xFFE07A12)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setShowWhen(true)
            .setUsesChronometer(true)
            .setCategory(Notification.CATEGORY_WORKOUT)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setContentIntent(Notifs.open(c, "allenamento/sessione"));

        if (running != null) {
            b.setWhen(running.optLong("since", now))
                .setContentTitle(running.optString("label", "Serie in corso"))
                .setContentText(session + " · serie in corso")
                .addAction(action(c, "Fine serie", "end"));
        } else if (restUntil > now) {
            b.setWhen(restUntil)
                .setChronometerCountDown(true)
                .setContentTitle("Recupero")
                .setContentText(next != null ? "Poi: " + next.optString("label") : session);
            if (next != null) b.addAction(action(c, "Inizia serie", "start"));
            b.addAction(action(c, "+15 s", "more"));
        } else if (next != null) {
            b.setWhen(s.optLong("sessionStart", now))
                .setContentTitle("Prossima: " + next.optString("label"))
                .setContentText(session + " · tempo totale")
                .addAction(action(c, "Inizia serie", "start"));
        } else {
            b.setWhen(s.optLong("sessionStart", now))
                .setContentTitle("Tutte le serie fatte")
                .setContentText(session + " · tocca per terminare");
        }
        try {
            nm.notify(NOTIF_ID, b.build());
        } catch (SecurityException ignored) {
            // notifications permission not granted
        }
    }

    /** Alarm at the end of the rest: sound + "next set", and the fixed notification moves on. */
    static void armRest(Context c, JSONObject s) {
        Reminders.cancel(c, REST_ALARM_ID);
        Reminders.cancel(c, CUE10_ID);
        Reminders.cancel(c, CUE3_ID);
        if (s == null) return;
        long until = s.optLong("restUntil", 0);
        if (until <= System.currentTimeMillis() || s.optJSONObject("running") != null) return;
        if (s.optBoolean("cues", true)) {
            long now = System.currentTimeMillis();
            if (until - 10_000 > now + 500) armCue(c, CUE10_ID, until - 10_000, "cue10");
            if (until - 3_000 > now + 300) armCue(c, CUE3_ID, until - 3_000, "cue3");
        }
        JSONObject next = first(s);
        JSONObject it = new JSONObject();
        Notifs.with(it, "id", REST_ALARM_ID);
        Notifs.with(it, "at", until);
        Notifs.with(it, "title", "Recupero finito");
        Notifs.with(it, "body", next != null ? "Ora: " + next.optString("label") : "Prossima serie!");
        Notifs.with(it, "type", "restEnd");
        Notifs.with(it, "route", "allenamento/sessione");
        Reminders.arm(c, it);
    }

    /** A silent alarm: no notification, only the sound cue (RestCue). */
    private static void armCue(Context c, int id, long at, String type) {
        JSONObject it = new JSONObject();
        Notifs.with(it, "id", id);
        Notifs.with(it, "at", at);
        Notifs.with(it, "type", type);
        Reminders.arm(c, it);
    }

    /** A button of the notification. */
    static void handle(Context c, String op) {
        JSONObject s = state(c);
        if (!s.has("sessionId")) return;
        long now = System.currentTimeMillis();
        String sessionId = s.optString("sessionId");
        JSONObject running = s.optJSONObject("running");
        JSONObject a = new JSONObject();
        Notifs.with(a, "kind", "workout");
        Notifs.with(a, "sessionId", sessionId);
        Notifs.with(a, "at", now);

        if ("end".equals(op) && running != null) {
            Notifs.with(a, "op", "end");
            Notifs.with(a, "setId", running.optString("setId"));
            int rest = running.optInt("restSec", 0);
            s.remove("running");
            JSONArray plan = s.optJSONArray("plan");
            boolean more = plan != null && plan.length() > 0;
            Notifs.with(s, "restUntil", more && rest > 0 ? now + rest * 1000L : 0);
        } else if ("start".equals(op) && running == null) {
            JSONArray plan = s.optJSONArray("plan");
            if (plan == null || plan.length() == 0) return;
            JSONObject next = plan.optJSONObject(0);
            JSONArray rest = new JSONArray();
            for (int i = 1; i < plan.length(); i++) rest.put(plan.opt(i));
            Notifs.with(s, "plan", rest);
            Notifs.with(next, "since", now);
            Notifs.with(s, "running", next);
            Notifs.with(s, "restUntil", 0);
            Notifs.with(a, "op", "start");
            Notifs.with(a, "setId", next.optString("setId"));
        } else if ("more".equals(op) && running == null && s.optLong("restUntil", 0) > now) {
            Notifs.with(s, "restUntil", s.optLong("restUntil") + 15_000L);
            Notifs.with(a, "op", "rest");
            Notifs.with(a, "sec", 15);
        } else {
            render(c);
            return;
        }
        QuickStore.pushAction(c, a);
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null && !"more".equals(op)) nm.cancel(REST_ALARM_ID); // the "rest is over" alert, if still there
        save(c, s);
        armRest(c, s);
        render(c);
        LifeHubPlugin.emit();
    }
}
