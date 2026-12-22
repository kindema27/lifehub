package com.ema.lifehub;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget with the to-dos of today (and the late ones). */
public class TodoWidget extends AppWidgetProvider {
    private static final int[] ROWS = { R.id.wt_1, R.id.wt_2, R.id.wt_3, R.id.wt_4, R.id.wt_5 };

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        RemoteViews v = build(c);
        for (int id : ids) m.updateAppWidget(id, v);
    }

    static void refresh(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, TodoWidget.class));
        if (ids == null || ids.length == 0) return;
        RemoteViews v = build(c);
        for (int id : ids) m.updateAppWidget(id, v);
    }

    static RemoteViews build(Context c) {
        JSONObject w = QuickStore.widget(c);
        boolean fresh = QuickStore.today().equals(w.optString("date"));
        JSONObject todos = fresh ? w.optJSONObject("todos") : null;
        JSONArray items = todos != null ? todos.optJSONArray("items") : null;
        int open = todos != null ? todos.optInt("open", 0) : 0;
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_todo);
        v.setTextViewText(R.id.wt_title, open > 0 ? "Da fare oggi · " + open : "Da fare oggi");
        int n = items != null ? Math.min(items.length(), ROWS.length) : 0;
        for (int i = 0; i < ROWS.length; i++) {
            if (i < n) {
                JSONObject it = items.optJSONObject(i);
                String when = it != null ? it.optString("when", "") : "";
                String title = it != null ? it.optString("title", "") : "";
                v.setTextViewText(ROWS[i], "○  " + (when.isEmpty() ? "" : when + "  ") + title);
                v.setViewVisibility(ROWS[i], View.VISIBLE);
            } else {
                v.setViewVisibility(ROWS[i], View.GONE);
            }
        }
        v.setViewVisibility(R.id.wt_empty, n == 0 ? View.VISIBLE : View.GONE);
        v.setOnClickPendingIntent(R.id.wt_root, Notifs.open(c, "todo"));
        v.setOnClickPendingIntent(R.id.wt_add, Notifs.open(c, "quick"));
        return v;
    }
}
