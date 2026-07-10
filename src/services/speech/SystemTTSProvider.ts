import * as Speech from 'expo-speech';
import { Vibration } from 'react-native';
import { EngineType, SpeechEngine, SpeechPreferences } from './types';

export class SystemTTSProvider implements SpeechEngine {
  engineType: EngineType = 'system';

  private getVoiceGender(voice: Speech.Voice): 'male' | 'female' | 'unknown' {
    const name = voice.name.toLowerCase();
    const id = voice.identifier.toLowerCase();
    
    const femaleKeywords = [
      'female', 'samantha', 'karen', 'moira', 'tessa', 'susan', 'zoe', 
      'fiona', 'veena', 'sara', 'kanya', 'kyoko', 'yolda', 'alice', 'siri',
      // US
      'en-us-x-iob', 'en-us-x-iog', 'en-us-x-sfg', 'en-us-x-tpc', 'en-us-x-tpf', 'en-us-x-msm00013',
      // UK
      'en-gb-language', 'en-gb-x-gba', 'en-gb-x-gbb', 'en-gb-x-gbc',
      // Nigeria
      'en-ng-language',
      // India
      'en-in-language', 'en-in-x-ena', 'en-in-x-enc',
      // Australia
      'en-au-language', 'en-au-x-aua', 'en-au-x-auc'
    ];
    const maleKeywords = [
      'male', 'daniel', 'arthur', 'aaron', 'rishi', 'gordon', 'nicky', 
      'fred', 'josh', 'tom', 'george', 'david', 'ravi',
      // US
      'en-us-x-iol', 'en-us-x-iom', 'en-us-x-tpd',
      // UK
      'en-gb-x-gbd', 'en-gb-x-gbg', 'en-gb-x-rjs',
      // India
      'en-in-x-end', 'en-in-x-ene',
      // Australia
      'en-au-x-aub', 'en-au-x-aud'
    ];

    if (femaleKeywords.some(keyword => name.includes(keyword) || id.includes(keyword))) {
      return 'female';
    }
    if (maleKeywords.some(keyword => name.includes(keyword) || id.includes(keyword))) {
      return 'male';
    }
    return 'unknown';
  }

  private getLanguageCode(lang: string): string {
    const dialectMap: Record<string, string> = {
      'en': 'en-US',
      'fr': 'fr-FR',
      'tw': 'tw-GH', // Twi (Ghana)
    };
    return dialectMap[lang.toLowerCase()] || lang;
  }

  async speak(text: string, preferences: SpeechPreferences): Promise<void> {
    try {
      const isSpeaking = await Speech.isSpeakingAsync();
      if (isSpeaking) {
        await Speech.stop();
      }
      
      if (preferences.vibration) {
        Vibration.vibrate(50);
      }

      let voiceIdentifier: string | undefined;
      const targetLang = this.getLanguageCode(preferences.language || 'en');

      try {
        const voices = await Speech.getAvailableVoicesAsync();
        // Look for voices matching the selected language exact or start with (e.g. 'fr' matches 'fr-FR', 'fr-CA')
        const baseLang = targetLang.split('-')[0].toLowerCase();
        const langVoices = voices.filter(v => v.language.toLowerCase().startsWith(baseLang));
        
        // Try to find exact dialect match first, otherwise any match for the language
        const exactDialectVoices = langVoices.filter(v => v.language.toLowerCase() === targetLang.toLowerCase());
        const candidates = exactDialectVoices.length > 0 ? exactDialectVoices : (langVoices.length > 0 ? langVoices : voices);
        
        const matchedVoice = candidates.find(v => this.getVoiceGender(v) === preferences.voiceGender);
        if (matchedVoice) {
          voiceIdentifier = matchedVoice.identifier;
        } else if (candidates.length > 0) {
          voiceIdentifier = candidates[0].identifier; // Fallback to any voice in that language
        }
      } catch (e) {
        console.warn('Failed to retrieve voices', e);
      }

      Speech.speak(text, {
        language: targetLang,
        rate: preferences.rate,
        pitch: preferences.pitch,
        voice: voiceIdentifier,
      });
    } catch (e) {
      console.error('System Speech error', e);
      throw e; // Rethrow to allow fallback if necessary
    }
  }

  stop(): void {
    Speech.stop();
  }

  async isInstalled(): Promise<boolean> {
    return true; // System TTS is always installed
  }
}
