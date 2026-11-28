package com.ema.lifehub;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Fires at the time of a reminder and posts the notification. */
public class ReminderReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        Notifs.show(context, QuickStore.parse(intent.getStringExtra("item")));
    }
}
