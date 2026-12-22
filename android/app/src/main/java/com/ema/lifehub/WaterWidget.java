package com.ema.lifehub;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.widget.RemoteViews;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.util.Locale;
import org.json.JSONObject;

/** Small widget: water of today and "+dose" without opening the app. */
public class WaterWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        RemoteViews v = build(c);
        for (int id : ids) m.updateAppWidget(id, v);
    }

    static void refresh(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, WaterWidget.class));
        if (ids == null || ids.length == 0) return;
        RemoteViews v = build(c);
        for (int id : ids) m.updateAppWidget(id, v);
    }

    private static String liters(int ml) {
        return new DecimalFormat("0.##", DecimalFormatSymbols.getInstance(Locale.ITALIAN)).format(ml / 1000.0);
    }

    static RemoteViews build(Context c) {
        JSONObject w = QuickStore.widget(c);
        boolean fresh = QuickStore.today().equals(w.optString("date"));
        JSONObject water = w.optJSONObject("water");
        int ml = fresh && water != null ? water.optInt("ml", 0) : 0;
        int goal = water != null ? water.optInt("goal", 2500) : 2500;
        int dose = water != null ? water.optInt("dose", 150) : 150;
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_water);
        v.setTextViewText(R.id.ww_value, liters(ml) + " L");
        v.setTextViewText(R.id.ww_goal, ml >= goal ? "obiettivo raggiunto" : "di " + liters(goal) + " L");
        v.setProgressBar(R.id.ww_bar, 100, goal > 0 ? Math.min(100, ml * 100 / goal) : 0, false);
        v.setTextViewText(R.id.ww_btn, "+" + dose + " ml");
        v.setOnClickPendingIntent(R.id.ww_btn, Notifs.quick(c, "water", -1, Notifs.with(new JSONObject(), "ml", dose), 900011));
        v.setOnClickPendingIntent(R.id.ww_root, Notifs.open(c, "acqua"));
        return v;
    }
}
