package com.ema.lifehub;

import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.widget.Toast;
import org.json.JSONObject;

/**
 * Buttons of the widget and of the notifications. The action is queued for the app (which writes it
 * in its database the next time it runs) and reflected right away on the widget.
 */
public class QuickActionReceiver extends BroadcastReceiver {
    static final String ACTION = "com.ema.lifehub.QUICK";

    @Override
    public void onReceive(Context c, Intent intent) {
        String kind = intent.getStringExtra("kind");
        int notifId = intent.getIntExtra("notifId", -1);
        JSONObject item = QuickStore.parse(intent.getStringExtra("item"));
        if (kind == null) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null && notifId >= 0) nm.cancel(notifId);

        long now = System.currentTimeMillis();
        JSONObject w = QuickStore.widget(c);
        boolean fresh = QuickStore.today().equals(w.optString("date"));
        String toast = null;

        switch (kind) {
            case "water": {
                JSONObject water = w.optJSONObject("water");
                int dose = item.optInt("ml", water != null ? water.optInt("dose", 150) : 150);
                JSONObject a = new JSONObject();
                Notifs.with(a, "kind", "water");
                Notifs.with(a, "ml", dose);
                Notifs.with(a, "at", now);
                QuickStore.pushAction(c, a);
                if (water != null) {
                    Notifs.with(water, "ml", (fresh ? water.optInt("ml", 0) : 0) + dose);
                    Notifs.with(w, "date", QuickStore.today());
                }
                toast = "+" + dose + " ml d'acqua";
                break;
            }
            case "gym": {
                JSONObject gym = w.optJSONObject("gym");
                String sport = item.optString("sport", "Palestra");
                JSONObject a = new JSONObject();
                Notifs.with(a, "kind", "gym");
                Notifs.with(a, "sport", sport);
                Notifs.with(a, "at", now);
                QuickStore.pushAction(c, a);
                if (gym != null) {
                    if (!(fresh && gym.optBoolean("today", false))) Notifs.with(gym, "week", gym.optInt("week", 0) + 1);
                    Notifs.with(gym, "today", true);
                }
                toast = sport + " segnata per oggi";
                break;
            }
            case "deadline": {
                JSONObject a = new JSONObject();
                Notifs.with(a, "kind", "deadline");
                Notifs.with(a, "ref", item.optString("ref", ""));
                Notifs.with(a, "at", now);
                QuickStore.pushAction(c, a);
                JSONObject d = w.optJSONObject("deadline");
                if (d != null && d.optString("ref").equals(item.optString("ref"))) w.remove("deadline");
                toast = "Scadenza segnata come fatta";
                break;
            }
            case "mobility": {
                JSONObject a = new JSONObject();
                Notifs.with(a, "kind", "mobility");
                Notifs.with(a, "at", now);
                QuickStore.pushAction(c, a);
                toast = "Pausa segnata";
                break;
            }
            case "snooze": {
                String t = item.optString("type");
                long later = "deadline".equals(t) ? now + 24L * 3600_000L : "mobility".equals(t) ? now + 15L * 60_000L : now + 30L * 60_000L;
                JSONObject again = QuickStore.parse(item.toString());
                Notifs.with(again, "at", later);
                Reminders.arm(c, again);
                toast = "deadline".equals(t) ? "Te lo ricordo domani" : "mobility".equals(t) ? "Te lo ricordo tra 15 minuti" : "Te lo ricordo tra 30 minuti";
                break;
            }
            default:
                return;
        }
        QuickStore.saveWidget(c, w);
        LifeHubWidget.refresh(c);
        WaterWidget.refresh(c);
        TodoWidget.refresh(c);
        LifeHubPlugin.emit();
        if (toast != null && notifId < 0) Toast.makeText(c, toast, Toast.LENGTH_SHORT).show();
    }
}
