import { Alert, Linking } from 'react-native';
import { QUIZ_DATA_BASE_URL } from './quizDataUrl';

// Edit QuizData/quizdata/links.json to change these without an app update; these are only the offline fallback.
const FALLBACK_LINKS = {
  instagram: 'https://www.instagram.com/studygarage13',
  youtube: 'https://www.youtube.com/@Studygarage13',
  linkedin: 'https://www.linkedin.com/in/siddiq-kolimi-a371a9192/',
  telegram: 'https://t.me/studygarageapp',
  whatsappChannel: 'https://www.whatsapp.com/channel/0029VaAYOji89inaJs4Jhq3U',
  whatsappGroup: 'https://chat.whatsapp.com/HQmtyTBNcsX9nEvL7qpXlt',
  degreeApp: 'https://play.google.com/store/apps/details?id=com.devsid.ezstudy',
};

const fetchLinks = async () => {
  try {
    const response = await fetch(`${QUIZ_DATA_BASE_URL}/links.json`);
    return response.ok ? await response.json() : {};
  } catch {
    return {};
  }
};

export async function getSocialLink(platform) {
  const remote = (await fetchLinks())[platform];
  // RN's URL polyfill throws on .protocol, so check the prefix directly.
  return typeof remote === 'string' && remote.startsWith('https://')
    ? remote
    : FALLBACK_LINKS[platform];
}

export async function openSocialLink(platform) {
  try {
    await Linking.openURL(await getSocialLink(platform));
  } catch {
    Alert.alert('Unable to open link', 'Please try again in a moment.');
  }
}
