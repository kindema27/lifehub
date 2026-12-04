package com.ema.lifehub;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.json.JSONObject;

/** Home screen widget: water, sport, next work block, next deadline, plus shortcuts. */
public class LifeHubWidget extends AppWidgetProvider {
    private static final Locale IT = Locale.ITALIAN;

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        RemoteViews v = build(c);
        for (int id : ids) m.updateAppWidget(id, v);
    }

    static void refresh(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, LifeHubWidget.class));
        if (ids == null || ids.length == 0) return;
        RemoteViews v = build(c);
        for (int id : ids) m.updateAppWidget(id, v);
    }

    private static String liters(int ml) {
        return new DecimalFormat("0.##", DecimalFormatSymbols.getInstance(IT)).format(ml / 1000.0);
    }

    private static void vis(RemoteViews v, JSONObject show, String key, int... ids) {
        boolean on = show == null || show.optBoolean(key, true);
        for (int id : ids) v.setViewVisibility(id, on ? View.VISIBLE : View.GONE);
    }

    static RemoteViews build(Context c) {
        JSONObject w = QuickStore.widget(c);
        boolean fresh = QuickStore.today().equals(w.optString("date"));
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_lifehub);

        String day = new SimpleDateFormat("EEEE d MMMM", IT).format(new Date());
        v.setTextViewText(R.id.w_date, day.substring(0, 1).toUpperCase(IT) + day.substring(1));
        v.setOnClickPendingIntent(R.id.w_root, Notifs.open(c, ""));

        // water
        JSONObject water = w.optJSONObject("water");
        int ml = fresh && water != null ? water.optInt("ml", 0) : 0;
        int goal = water != null ? water.optInt("goal", 2500) : 2500;
        int dose = water != null ? water.optInt("dose", 150) : 150;
        v.setTextViewText(R.id.w_water_value, liters(ml) + " / " + liters(goal) + " L");
        v.setProgressBar(R.id.w_water_bar, 100, goal > 0 ? Math.min(100, ml * 100 / goal) : 0, false);
        v.setTextViewText(R.id.w_water_btn, "+" + dose + " ml");
        JSONObject waterItem = Notifs.with(new JSONObject(), "ml", dose);
        v.setOnClickPendingIntent(R.id.w_water_btn, Notifs.quick(c, "water", -1, waterItem, 900001));
        v.setOnClickPendingIntent(R.id.w_water_box, Notifs.open(c, "acqua"));

        // sport
        JSONObject gym = w.optJSONObject("gym");
        int week = gym != null ? gym.optInt("week", 0) : 0;
        int target = gym != null ? gym.optInt("target", 3) : 3;
        boolean doneToday = fresh && gym != null && gym.optBoolean("today", false);
        boolean live = fresh && gym != null && gym.optBoolean("live", false);
        String sport = gym != null ? gym.optString("sport", "Palestra") : "Palestra";
        v.setTextViewText(R.id.w_gym_value, live ? "In corso" : week + " di " + target + " questa settimana");
        if (live || doneToday) {
            v.setTextViewText(R.id.w_gym_btn, live ? "Apri" : "Fatto ✓");
            v.setOnClickPendingIntent(R.id.w_gym_btn, Notifs.open(c, "allenamento/sessione"));
        } else {
            v.setTextViewText(R.id.w_gym_btn, sport + " fatta");
            JSONObject gymItem = Notifs.with(new JSONObject(), "sport", sport);
            v.setOnClickPendingIntent(R.id.w_gym_btn, Notifs.quick(c, "gym", -1, gymItem, 900002));
        }
        v.setOnClickPendingIntent(R.id.w_gym_box, Notifs.open(c, "allenamento"));

        // work and deadline
        JSONObject work = w.optJSONObject("work");
        v.setTextViewText(R.id.w_work, work != null ? work.optString("when", "") + "  " + work.optString("title", "") : "Niente in programma");
        v.setOnClickPendingIntent(R.id.w_work, Notifs.open(c, "lavoro"));
        JSONObject dl = w.optJSONObject("deadline");
        v.setTextViewText(R.id.w_deadline, dl != null ? dl.optString("when", "") + "  " + dl.optString("title", "") : "Nessuna scadenza vicina");
        v.setOnClickPendingIntent(R.id.w_deadline, Notifs.open(c, "vita"));

        // hidden sections: their rows disappear (missing flag = shown, for summaries saved by older versions)
        JSONObject show = w.optJSONObject("show");
        vis(v, show, "water", R.id.w_water_box, R.id.w_water_bar);
        vis(v, show, "gym", R.id.w_gym_box);
        vis(v, show, "work", R.id.w_work);
        vis(v, show, "deadline", R.id.w_deadline);
        vis(v, show, "weight", R.id.w_weight);
        vis(v, show, "breathe", R.id.w_breathe);

        // shortcuts
        v.setOnClickPendingIntent(R.id.w_weight, Notifs.open(c, "corpo"));
        v.setOnClickPendingIntent(R.id.w_breathe, Notifs.open(c, "relax/breath-sospiro?min=1"));
        v.setOnClickPendingIntent(R.id.w_more, Notifs.open(c, "quick"));
        return v;
    }
}
