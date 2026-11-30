import React from 'react';
import { Text, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { AD_UNITS } from './src/services/ads/adUnits';

const MrecAdComponent = () => {
  if (!AD_UNITS.mrec) return null;
  return (
    // Space and a label keep the ad clearly apart from nearby buttons (AdMob accidental-click policy).
    <View style={{ alignItems: 'center', marginTop: 16 }}>
      <Text style={{ fontSize: 10, color: '#8A8F87', marginBottom: 2 }}>Advertisement</Text>
      <BannerAd
        unitId={AD_UNITS.mrec}
        size={BannerAdSize.MEDIUM_RECTANGLE}
        onAdFailedToLoad={(error) => console.log('❌ MREC failed to load:', error)}
      />
    </View>
  );
};

export default MrecAdComponent;
