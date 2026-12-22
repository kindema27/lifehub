package com.ema.lifehub;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicBoolean;

/** Sound cues near the end of the rest in the gym: "Dieci secondi" (voice), then 3-2-1 beeps. */
final class RestCue {
    private RestCue() {}

    static void play(Context ctx, String type, BroadcastReceiver.PendingResult pr) {
        Context c = ctx.getApplicationContext();
        Handler h = new Handler(Looper.getMainLooper());
        AtomicBoolean done = new AtomicBoolean(false);
        Runnable finish = () -> {
            if (done.compareAndSet(false, true)) {
                try { pr.finish(); } catch (Exception ignored) { }
            }
        };
        ToneGenerator tg;
        try {
            tg = new ToneGenerator(AudioManager.STREAM_NOTIFICATION, 85);
        } catch (RuntimeException e) {
            tg = null;
        }
        final ToneGenerator tone = tg;
        if ("cue3".equals(type)) {
            // three short beeps a second apart, the last one longer
            for (int i = 0; i < 3; i++) {
                final int n = i;
                h.postDelayed(() -> { if (tone != null) tone.startTone(ToneGenerator.TONE_PROP_BEEP, n == 2 ? 450 : 160); }, i * 1000L);
            }
            h.postDelayed(() -> { if (tone != null) tone.release(); finish.run(); }, 3200);
            return;
        }
        if (tone != null) tone.startTone(ToneGenerator.TONE_PROP_BEEP, 140);
        final TextToSpeech[] tts = new TextToSpeech[1];
        tts[0] = new TextToSpeech(c, status -> {
            if (status != TextToSpeech.SUCCESS) { finish.run(); return; }
            tts[0].setLanguage(Locale.ITALIAN);
            tts[0].setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { }
                @Override public void onDone(String id) { h.post(() -> { tts[0].shutdown(); finish.run(); }); }
                @Override public void onError(String id) { h.post(() -> { tts[0].shutdown(); finish.run(); }); }
            });
            tts[0].speak("Dieci secondi", TextToSpeech.QUEUE_FLUSH, null, "rest10");
        });
        // never keep the receiver alive for long
        h.postDelayed(() -> {
            try { if (tts[0] != null) tts[0].shutdown(); } catch (Exception ignored) { }
            if (tone != null) tone.release();
            finish.run();
        }, 7000);
    }
}
