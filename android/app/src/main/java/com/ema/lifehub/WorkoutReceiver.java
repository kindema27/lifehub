package com.ema.lifehub;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Buttons of the workout notification: they work with the app closed. */
public class WorkoutReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent intent) {
        String op = intent.getStringExtra("op");
        if (op != null) Workout.handle(c, op);
    }
}
