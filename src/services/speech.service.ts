import { EngineType, SpeechEngine, SpeechPreferences } from './speech/types';
import { SystemTTSProvider } from './speech/SystemTTSProvider';
import { KokoroTTSProvider } from './speech/KokoroTTSProvider';
import { UnifiedMultilingualTTSEngine } from './tts/UnifiedMultilingualTTSEngine';
import { TranslationService } from './translation/TranslationService';
import { CloudTTSProvider } from './speech/CloudTTSProvider';

class SpeechServiceClass {
  private activeEngineType: EngineType = 'system';
  private preferences: SpeechPreferences = {
    rate: 1.0,
    pitch: 1.0,
    vibration: true,
    voiceGender: 'female',
    language: 'en',
  };

  private engines: Record<EngineType, SpeechEngine> = {
    system: new SystemTTSProvider(),
    kokoro: new KokoroTTSProvider(),
    cloud: new CloudTTSProvider(),
    unified: UnifiedMultilingualTTSEngine,
  };

  setPreferences(rate: number, pitch: number, vibration: boolean, voiceGender: 'male' | 'female', language: string) {
    this.preferences = { rate, pitch, vibration, voiceGender, language };
  }

  setActiveEngine(engine: EngineType) {
    this.activeEngineType = engine;
  }
  
  getActiveEngine(): EngineType {
    return this.activeEngineType;
  }

  getEngine(type: EngineType): SpeechEngine {
    return this.engines[type];
  }

  async speak(text: string) {
    try {
      // 1. Translate text first
      const translatedText = await TranslationService.translate(text);

      // 2. Synthesize speech
      const activeEngine = this.engines[this.activeEngineType];
      try {
        await activeEngine.speak(translatedText, this.preferences);
      } catch (e) {
        console.warn(`[SpeechService] Engine '${this.activeEngineType}' failed. Falling back to system TTS.`, e);
        if (this.activeEngineType !== 'system') {
          await this.engines.system.speak(translatedText, this.preferences);
        }
      }
    } catch (fallbackError) {
      console.error('[SpeechService] Total speech failure:', fallbackError);
    }
  }

  stop() {
    this.engines[this.activeEngineType].stop();
    if (this.activeEngineType !== 'system') {
      this.engines.system.stop();
    }
  }
}

export const SpeechService = new SpeechServiceClass();
