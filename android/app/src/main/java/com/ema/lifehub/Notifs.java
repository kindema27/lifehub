package com.ema.lifehub;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.drawable.Icon;
import android.net.Uri;
import org.json.JSONException;
import org.json.JSONObject;

/** Builds the reminder notifications with their action buttons. */
final class Notifs {
    private Notifs() {}

    static void ensureChannels(Context c) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (nm.getNotificationChannel("water") == null) {
            NotificationChannel ch = new NotificationChannel("water", "Promemoria acqua", NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("Ricordati di bere durante la giornata");
            nm.createNotificationChannel(ch);
        }
        if (nm.getNotificationChannel("promemoria") == null) {
            NotificationChannel ch = new NotificationChannel("promemoria", "Promemoria", NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("Recupero in palestra, scadenze, attività");
            nm.createNotificationChannel(ch);
        }
    }

    /** Opens the app on a route, e.g. "acqua" or "relax/breath-sospiro?min=1". */
    static PendingIntent open(Context c, String route) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("lifehub://" + route), c, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, ("open:" + route).hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** A button that records an action in the background (no app opening). */
    static PendingIntent quick(Context c, String kind, int notifId, JSONObject item, int requestCode) {
        Intent i = new Intent(c, QuickActionReceiver.class);
        i.setAction(QuickActionReceiver.ACTION + "." + kind + "." + notifId);
        i.putExtra("kind", kind);
        i.putExtra("notifId", notifId);
        i.putExtra("item", item.toString());
        return PendingIntent.getBroadcast(c, requestCode, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static Notification.Action action(Context c, String title, PendingIntent p) {
        return new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_stat_water), title, p).build();
    }

    static void show(Context c, JSONObject it) {
        ensureChannels(c);
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        int id = it.optInt("id");
        String type = it.optString("type", "plain");
        String channel = "water".equals(type) ? "water" : "promemoria";
        String route = it.optString("route", "water".equals(type) ? "acqua" : "");
        Notification.Builder b = new Notification.Builder(c, channel)
            .setSmallIcon(R.drawable.ic_stat_water)
            .setContentTitle(it.optString("title", "Life Hub"))
            .setContentText(it.optString("body", ""))
            .setStyle(new Notification.BigTextStyle().bigText(it.optString("body", "")))
            .setAutoCancel(true)
            .setColor(0xFF2B7FD4)
            .setContentIntent(open(c, route));
        if ("water".equals(type)) {
            int ml = it.optInt("ml", 150);
            b.addAction(action(c, "Bevuto " + ml + " ml", quick(c, "water", id, it, id * 10 + 1)));
            b.addAction(action(c, "Tra 30 min", quick(c, "snooze", id, it, id * 10 + 2)));
        } else if ("mobility".equals(type)) {
            b.setColor(0xFFE07A12);
            b.addAction(action(c, "Fatto", quick(c, "mobility", id, it, id * 10 + 1)));
            b.addAction(action(c, "Tra 15 min", quick(c, "snooze", id, it, id * 10 + 2)));
        } else if ("restEnd".equals(type)) {
            b.setColor(0xFFE07A12).setSmallIcon(R.drawable.ic_stat_gym).setTimeoutAfter(5 * 60_000L);
            Intent go = new Intent(c, WorkoutReceiver.class);
            go.setAction(Workout.ACTION + ".start.alert");
            go.putExtra("op", "start");
            b.addAction(action(c, "Inizia serie", PendingIntent.getBroadcast(c, ("workout:start:alert").hashCode(), go, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)));
        } else if ("deadline".equals(type)) {
            b.setColor(0xFFB0508C);
            b.addAction(action(c, "Fatto", quick(c, "deadline", id, it, id * 10 + 1)));
            b.addAction(action(c, "Domani", quick(c, "snooze", id, it, id * 10 + 2)));
        }
        try {
            nm.notify(id, b.build());
        } catch (SecurityException ignored) {
            // notifications permission not granted
        }
    }

    static JSONObject with(JSONObject o, String key, Object value) {
        try {
            o.put(key, value);
        } catch (JSONException ignored) {}
        return o;
    }
}
