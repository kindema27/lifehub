package com.ema.lifehub;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Fires at the time of a reminder and posts the notification. */
public class ReminderReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        org.json.JSONObject item = QuickStore.parse(intent.getStringExtra("item"));
        Notifs.show(context, item);
        // end of the rest in the gym: the fixed workout notification moves on to "next set"
        if ("restEnd".equals(item.optString("type"))) Workout.render(context);
    }
}
