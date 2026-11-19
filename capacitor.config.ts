import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.ema.lifehub',
  appName: 'Life Hub',
  webDir: 'dist',
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_water',
      iconColor: '#2E86AB',
    },
  },
}

export default config
