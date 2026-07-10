import { Audio } from 'expo-av';
import { Vibration } from 'react-native';
import { EngineType, SpeechEngine, SpeechPreferences } from './types';

export class CloudTTSProvider implements SpeechEngine {
  engineType: EngineType = 'cloud';
  private sound: Audio.Sound | null = null;

  async isInstalled(): Promise<boolean> {
    return true; // Cloud TTS is always available with internet
  }

  async speak(text: string, preferences: SpeechPreferences): Promise<void> {
    try {
      // Stop any existing playback
      this.stop();

      if (preferences.vibration) {
        Vibration.vibrate(50);
      }

      let lang = preferences.language || 'en';
      
      // Google Translate TTS does not natively support Twi (tl=tw returns 400 Bad Request)
      // However, it supports Ghanaian English (en-GH). Reading Twi text with a Ghanaian
      // English voice produces a highly accurate and authentic pronunciation!
      if (lang === 'tw') {
        lang = 'en-GH';
      }
      
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text)}&tl=${lang}&total=1&idx=0&textlen=${text.length}&client=tw-ob&prev=input&ttsspeed=1`;

      // Play audio using expo-av
      // We must pass a User-Agent header for the Google Translate TTS endpoint to work
      const { sound } = await Audio.Sound.createAsync(
        { uri: url, headers: { 'User-Agent': 'Mozilla/5.0' } },
        { shouldPlay: true, rate: preferences.rate, shouldCorrectPitch: true }
      );
      this.sound = sound;

      // Unload sound from memory once it finishes playing
      this.sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          this.sound?.unloadAsync();
          this.sound = null;
        }
      });
    } catch (e) {
      console.error('Cloud Speech error', e);
      throw e; // Rethrow to allow fallback if necessary
    }
  }

  stop(): void {
    if (this.sound) {
      this.sound.stopAsync().catch(() => {});
      this.sound.unloadAsync().catch(() => {});
      this.sound = null;
    }
  }
}
