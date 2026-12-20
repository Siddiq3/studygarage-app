import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Linking } from 'react-native';
import * as Haptics from 'expo-haptics';
import AppUpdateModal from '../../components/update/AppUpdateModal';
import {
  checkForAppUpdate,
  markOptionalUpdateDismissed,
} from '../../services/update/appUpdateService';
import { PlayUpdates } from '../../../modules/play-updates/src';

export default function AppUpdateGate() {
  const [updateInfo, setUpdateInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const check = async () => {
      try {
        const result = await checkForAppUpdate();
        if (!mounted) return;

        if (result?.shouldShow) {
          setUpdateInfo(result);
        } else {
          setUpdateInfo(null);
        }
      } catch (_error) {
        if (!mounted) return;
        setUpdateInfo(null);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    const timer = setTimeout(check, 650);

    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, []);

  const handleLater = useCallback(async () => {
    if (!updateInfo || updateInfo.forceUpdate) return;

    await markOptionalUpdateDismissed();
    setUpdateInfo(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }, [updateInfo]);

  const handleUpdateNow = useCallback(async () => {
    if (!updateInfo?.storeUrl) return;

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );

    if (updateInfo.usePlay) {
      try {
        // Google's own update screen; "cancelled" keeps the popup so Later still works.
        const result = await PlayUpdates.startUpdate();
        if (result !== 'cancelled' && !updateInfo.forceUpdate) setUpdateInfo(null);
        return;
      } catch (_error) {
        // fall through to the store link
      }
    }

    const canOpen = await Linking.canOpenURL(updateInfo.storeUrl);
    if (!canOpen) {
      Alert.alert('Update', 'Unable to open store link right now.');
      return;
    }

    await Linking.openURL(updateInfo.storeUrl);

    if (!updateInfo.forceUpdate) {
      setUpdateInfo(null);
    }
  }, [updateInfo]);

  if (loading) return null;

  return (
    <AppUpdateModal
      visible={Boolean(updateInfo)}
      type={updateInfo?.forceUpdate ? 'required' : 'optional'}
      title={updateInfo?.title}
      message={updateInfo?.message}
      currentVersion={updateInfo?.currentVersion}
      latestVersion={updateInfo?.latestVersion}
      updateNowLabel={updateInfo?.updateNowLabel}
      laterLabel={updateInfo?.laterLabel}
      onUpdate={handleUpdateNow}
      onDismiss={handleLater}
    />
  );
}
