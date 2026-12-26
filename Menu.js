import React, { useEffect, useState } from 'react';
import { BackHandler, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { differenceInMilliseconds } from 'date-fns';
import LegacyHubLayout from './src/features/hubs/LegacyHubLayout';
import Ssc100Card from './src/features/ssc100/Ssc100Card';
import Ssc27Home, { Ssc27Spotlight } from './src/features/ssc27/Ssc27Home';
import { openItem, useSsc27Home } from './src/features/ssc27/ssc27Remote';
import { isLive } from './src/features/ssc27/ssc27Data';
import { toLocalDateKey } from './src/utils/dateKey';

const DAY_MS = 24 * 60 * 60 * 1000;

const decodeText = (value) => {
  try {
    return decodeURIComponent(value || '');
  } catch (_error) {
    return value || '';
  }
};

// onMaterialsLayout(y): where the subjects section starts inside this view, so the Library tab can scroll to it.
const Menu = ({ navigation, onMaterialsLayout }) => {
  const [questions, setQuestions] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [buttonDisabled, setButtonDisabled] = useState(false);
  const [remainingTime, setRemainingTime] = useState(0);
  const home = useSsc27Home();
  const handleNavigate = (screen) => {
    navigation.navigate(screen);
  };

  const getQuiz = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('https://siddiq3.github.io/Api/Cardapi.json');
      const payload = await response.json();
      setQuestions(payload?.results?.[0] || {});
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    getQuiz();
    checkButtonStatus();

    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      navigation.goBack();
      return true;
    });

    return () => backHandler.remove();
  }, [navigation]);

  useEffect(() => {
    if (!buttonDisabled) return undefined;
    const intervalId = setInterval(() => {
      updateRemainingTime();
    }, 1000);

    return () => clearInterval(intervalId);
  }, [buttonDisabled]);

  const saveLastButtonClickTime = async () => {
    try {
      const currentTime = new Date();
      await AsyncStorage.setItem('lastButtonClickTime1', currentTime.toString());
    } catch (error) {
      console.error('Error saving last button click time:', error);
    }
  };

  const checkButtonStatus = async () => {
    try {
      const lastButtonClickTime = await AsyncStorage.getItem('lastButtonClickTime1');
      if (lastButtonClickTime) {
        const timeDifference = differenceInMilliseconds(new Date(), new Date(lastButtonClickTime));
        if (timeDifference < DAY_MS) {
          setButtonDisabled(true);
          setRemainingTime(DAY_MS - timeDifference);
        } else {
          setButtonDisabled(false);
        }
      }
    } catch (error) {
      console.error('Error checking button status:', error);
    }
  };

  const updateRemainingTime = () => {
    setRemainingTime((prevTime) => {
      if (prevTime > 1000) {
        return prevTime - 1000;
      }
      setButtonDisabled(false);
      return 0;
    });
  };

  const formatRemainingTime = (milliseconds) => {
    const seconds = Math.ceil(milliseconds / 1000);
    return String(Math.floor(seconds / 3600)) + ':' + String(Math.floor((seconds % 3600) / 60)) + ':' + String(seconds % 60);
  };

  const setButton = () => {
    if (!buttonDisabled) {
      handleNavigate('Question');
      saveLastButtonClickTime();
      setButtonDisabled(true);
      setRemainingTime(DAY_MS);
      checkButtonStatus();
    }
  };

  // Tiles added in Api/ssc27/home.json come first, so new material is seen.
  const remoteTiles = (home?.tiles || [])
    .filter((tile) => isLive(tile, toLocalDateKey()))
    .map((tile, i) => ({ id: `remote-${i}`, label: tile.title, onPress: () => openItem(navigation, tile) }));

  const buttons = [
    ...remoteTiles,
    { id: 'impq', label: decodeText(questions?.impq), onPress: () => handleNavigate('Importent') },
    { id: 'ssc2023papers', label: decodeText(questions?.ssc2023papers), onPress: () => handleNavigate('ssc2023') },
    { id: 'prevpapers', label: decodeText(questions?.prevpapers), onPress: () => handleNavigate('Prev Papers') },
    { id: 'modelpapers', label: decodeText(questions?.modelpapers), onPress: () => handleNavigate('modelpapers') },
    { id: 'ssc', label: decodeText(questions?.ssc), onPress: () => handleNavigate('map') },
    { id: 'apblue', label: decodeText(questions?.apblue), onPress: () => handleNavigate('apblueprint1') },
    { id: 'dailytest', label: decodeText(questions?.dailytest), onPress: () => handleNavigate('dailytest') },
    { id: 'weeklytest', label: decodeText(questions?.weeklytest), onPress: () => handleNavigate('weeklytest1') },
    { id: 'grandtest', label: decodeText(questions?.grandtest), onPress: () => handleNavigate('grandtest') },
    { id: 'mini', label: decodeText(questions?.mini), onPress: () => handleNavigate('mini1') },
    { id: 'fa1', label: decodeText(questions?.fa1), onPress: () => handleNavigate('FA11') },
    { id: 'fa2', label: decodeText(questions?.fa2), onPress: () => handleNavigate('FA21') },
    { id: 'sa1', label: decodeText(questions?.sa1), onPress: () => handleNavigate('SA11') },
    { id: 'fa3', label: decodeText(questions?.fa3), onPress: () => handleNavigate('FA31') },
    { id: 'fa4', label: decodeText(questions?.fa4), onPress: () => handleNavigate('FA41') },
    { id: 'revision', label: decodeText(questions?.revision), onPress: () => handleNavigate('rivision') },
    { id: 'prefinal', label: decodeText(questions?.prefinal), onPress: () => handleNavigate('prefinal1') },
    { id: 'textbook', label: decodeText(questions?.textbook), onPress: () => handleNavigate('Textbook') },
    { id: 'quiztest', label: decodeText(questions?.quiztest), onPress: () => handleNavigate('polypre') },
    { id: 'videos10th', label: decodeText(questions?.videos10th), onPress: () => handleNavigate('Videos') },
    { id: 'polycet', label: decodeText(questions?.polycet), onPress: () => handleNavigate('polycet1') },
  ];

  // home.json "pin": the tiles of the exam that is on now (["fa3"], later ["revision"]) go first.
  const pins = home?.pin || [];
  const ordered = [...buttons].sort((a, b) => (pins.includes(a.id) ? pins.indexOf(a.id) : 99) - (pins.includes(b.id) ? pins.indexOf(b.id) : 99));

  const remainingLabel = 'Or Try After 24 hours Remaining Time:' + ' ' + formatRemainingTime(remainingTime);

  return (
    <View className="w-full">
      <Ssc27Spotlight navigation={navigation} tiles={buttons} />
      <Ssc100Card navigation={navigation} />
      <View onLayout={(e) => onMaterialsLayout?.(e.nativeEvent.layout.y)}>
        <Ssc27Home navigation={navigation} />
      </View>
      <LegacyHubLayout
        title='Papers, tests and videos'
        subtitle='Old papers, model papers, bits and videos for all subjects'
        buttons={ordered}
        isLoading={isLoading}
        onQuizPress={setButton}
        quizDisabled={buttonDisabled}
        quizTitle={decodeText(questions?.t10)}
        quizQuestion={decodeText(questions?.t1)}
        lockedMessage={"Today's Quiz Completed! To Earn More, Click on the \"Earn With Quiz\" Button."}
        remainingTime={remainingLabel}
        showQuizLoader={isLoading}
      />
    </View>
  );
};

export default Menu;
