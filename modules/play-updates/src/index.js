import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

// Null on iOS and on old native builds without the module; callers fall back to the JSON config.
const native =
  Platform.OS === 'android' ? requireOptionalNativeModule('StudyGaragePlayUpdates') : null;

export const PlayUpdates = {
  isAvailable: Boolean(native),
  check: async () => (native ? native.check() : { available: false, versionCode: 0 }),
  startUpdate: async () => {
    if (!native) throw new Error('Google Play updates need an Android build.');
    return native.startUpdate();
  },
};
