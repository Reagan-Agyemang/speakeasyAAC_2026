import * as FileSystem from 'expo-file-system/legacy';
import { Vibration } from 'react-native';
import { EngineType, KokoroDownloadProgress, SpeechEngine, SpeechPreferences } from './types';

// Mock URLs for the Kokoro TTS models (Placeholder until provided)
const KOKORO_MODEL_URL = 'https://example.com/kokoro-model.onnx';
const KOKORO_VOICES_URL = 'https://example.com/kokoro-voices.json';

// @ts-ignore
const KOKORO_MODEL_FILE = `${FileSystem.documentDirectory}kokoro-model.onnx`;
// @ts-ignore
const KOKORO_VOICES_FILE = `${FileSystem.documentDirectory}kokoro-voices.json`;

export class KokoroTTSProvider implements SpeechEngine {
  engineType: EngineType = 'kokoro';
  private downloadResumable: ReturnType<typeof FileSystem.createDownloadResumable> | null = null;

  async isInstalled(): Promise<boolean> {
    const modelInfo = await FileSystem.getInfoAsync(KOKORO_MODEL_FILE);
    const voicesInfo = await FileSystem.getInfoAsync(KOKORO_VOICES_FILE);
    return modelInfo.exists && voicesInfo.exists;
  }

  async downloadModels(onProgress: (progress: KokoroDownloadProgress) => void): Promise<void> {
    const installed = await this.isInstalled();
    if (installed) return;

    try {
      // 1. Download Model
      this.downloadResumable = FileSystem.createDownloadResumable(
        KOKORO_MODEL_URL,
        KOKORO_MODEL_FILE,
        {},
        (downloadProgress) => {
          const progress = downloadProgress.totalBytesWritten / downloadProgress.totalBytesExpectedToWrite;
          // Scale model download to 0-80% of total progress
          onProgress({
            totalBytesWritten: downloadProgress.totalBytesWritten,
            totalBytesExpectedToWrite: downloadProgress.totalBytesExpectedToWrite,
            percentage: progress * 0.8,
          });
        }
      );
      await this.downloadResumable.downloadAsync();

      // 2. Download Voices
      this.downloadResumable = FileSystem.createDownloadResumable(
        KOKORO_VOICES_URL,
        KOKORO_VOICES_FILE,
        {},
        (downloadProgress) => {
          const progress = downloadProgress.totalBytesWritten / downloadProgress.totalBytesExpectedToWrite;
          // Scale voices download to 80-100% of total progress
          onProgress({
            totalBytesWritten: downloadProgress.totalBytesWritten,
            totalBytesExpectedToWrite: downloadProgress.totalBytesExpectedToWrite,
            percentage: 0.8 + (progress * 0.2),
          });
        }
      );
      await this.downloadResumable.downloadAsync();
    } catch (e) {
      console.error('Kokoro download error', e);
      throw e;
    } finally {
      this.downloadResumable = null;
    }
  }

  async cancelDownload(): Promise<void> {
    if (this.downloadResumable) {
      await this.downloadResumable.cancelAsync();
      this.downloadResumable = null;
    }
  }

  async deleteModels(): Promise<void> {
    try {
      await FileSystem.deleteAsync(KOKORO_MODEL_FILE, { idempotent: true });
      await FileSystem.deleteAsync(KOKORO_VOICES_FILE, { idempotent: true });
    } catch (e) {
      console.error('Error deleting Kokoro models', e);
    }
  }

  async speak(text: string, preferences: SpeechPreferences): Promise<void> {
    const installed = await this.isInstalled();
    if (!installed) {
      throw new Error('Kokoro TTS is not installed.');
    }

    if (preferences.vibration) {
      Vibration.vibrate(50);
    }

    console.log(`[KokoroTTS] MOCK: Inference engine not yet integrated. Simulating speech via system TTS...`);
    
    // Simulate Kokoro speech using the System TTS so the user actually hears audio
    // We adjust the pitch and rate slightly here so you can hear a distinct "voice difference"
    // to prove the routing is working, until a real offline Kokoro engine is installed.
    const SystemTTSProvider = require('./SystemTTSProvider').SystemTTSProvider;
    const fallback = new SystemTTSProvider();
    await fallback.speak(text, {
      ...preferences,
      pitch: preferences.pitch * 0.7, // Lower pitch to sound distinct
      rate: preferences.rate * 0.9,   // Slightly slower
    });
  }

  stop(): void {
    const SystemTTSProvider = require('./SystemTTSProvider').SystemTTSProvider;
    const fallback = new SystemTTSProvider();
    fallback.stop();
  }
}
