package com.ema.lifehub;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(LifeHubPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
