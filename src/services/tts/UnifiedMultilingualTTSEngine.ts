import * as FileSystem from 'expo-file-system/legacy';
import type { InferenceSession, Tensor } from 'onnxruntime-react-native';
import { EngineType, SpeechEngine, SpeechPreferences } from '../speech/types';
import { SupportedLanguage } from '../translation/types';
import { Audio } from 'expo-av';

export type UnifiedEngineType = EngineType | 'unified';

export class UnifiedMultilingualTTSEngineClass implements SpeechEngine {
  engineType: UnifiedEngineType = 'unified';
  
  private session: InferenceSession | null = null;
  private currentLanguage: SupportedLanguage = 'en';
  private currentVoiceTensor: Float32Array | null = null;
  private soundObject: Audio.Sound | null = null;

  // Paths
  // @ts-ignore
  private readonly MODEL_DIR = `${FileSystem.documentDirectory}tts_models/`;
  private readonly ONNX_BACKBONE_PATH = `${this.MODEL_DIR}backbone.onnx`;

  constructor() {
    this.initModelDirectory();
  }

  private async initModelDirectory() {
    const dirInfo = await FileSystem.getInfoAsync(this.MODEL_DIR);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(this.MODEL_DIR, { intermediates: true });
    }
  }

  /**
   * Initializes the ONNX session if it hasn't been loaded.
   */
  private async loadSessionOnce() {
    if (this.session) return;
    
    try {
      const modelInfo = await FileSystem.getInfoAsync(this.ONNX_BACKBONE_PATH);
      if (!modelInfo.exists) {
        throw new Error(`ONNX backbone model not found at ${this.ONNX_BACKBONE_PATH}`);
      }

      let InferenceSessionClass;
      try {
        const onnx = require('onnxruntime-react-native');
        InferenceSessionClass = onnx.InferenceSession;
      } catch (e) {
        throw new Error('onnxruntime-react-native is not available. Native module missing.');
      }

      this.session = await InferenceSessionClass.create(this.ONNX_BACKBONE_PATH);
      console.log('[UnifiedTTS] ONNX Backbone loaded successfully.');
    } catch (error) {
      console.error('[UnifiedTTS] Failed to load ONNX backbone:', error);
      throw error;
    }
  }

  /**
   * Loads language-specific voice tensors.
   */
  private async loadVoiceForLanguage(lang: SupportedLanguage) {
    const voicePath = `${this.MODEL_DIR}voice_${lang}.bin`;
    try {
      const voiceInfo = await FileSystem.getInfoAsync(voicePath);
      if (!voiceInfo.exists) {
        throw new Error(`Voice tensor for ${lang} not found at ${voicePath}`);
      }

      // Read binary data from file
      // @ts-ignore
      const base64Data = await FileSystem.readAsStringAsync(voicePath, {
        // @ts-ignore
        encoding: FileSystem.EncodingType.Base64
      });
      
      const buffer = Buffer.from(base64Data, 'base64');
      this.currentVoiceTensor = new Float32Array(buffer.buffer, buffer.byteOffset, buffer.length / Float32Array.BYTES_PER_ELEMENT);
      console.log(`[UnifiedTTS] Loaded voice tensor for ${lang}`);
    } catch (error) {
      console.error(`[UnifiedTTS] Failed to load voice tensor for ${lang}:`, error);
      throw error;
    }
  }

  /**
   * Applies language-specific Grapheme-to-Phoneme (G2P) rules dynamically.
   */
  private applyG2P(text: string, lang: SupportedLanguage): number[] {
    // In a real implementation, this would contain regex/rule-based processing 
    // or call out to an external lightweight G2P library for en/fr/tw
    console.log(`[UnifiedTTS] Applying G2P rules for ${lang} on text: "${text}"`);
    
    // Mock phoneme IDs return
    return text.split('').map(char => char.charCodeAt(0) % 100); 
  }

  setLanguage(lang: SupportedLanguage) {
    if (this.currentLanguage !== lang || !this.currentVoiceTensor) {
      this.currentLanguage = lang;
      // We asynchronously load the voice when language changes
      this.loadVoiceForLanguage(lang).catch(console.error);
    }
  }

  async isInstalled(): Promise<boolean> {
    const modelInfo = await FileSystem.getInfoAsync(this.ONNX_BACKBONE_PATH);
    return modelInfo.exists;
  }

  async speak(text: string, preferences: SpeechPreferences): Promise<void> {
    try {
      await this.loadSessionOnce();

      if (!this.currentVoiceTensor) {
        await this.loadVoiceForLanguage(this.currentLanguage);
      }

      const phonemeIds = this.applyG2P(text, this.currentLanguage);
      
      let TensorClass;
      try {
        const onnx = require('onnxruntime-react-native');
        TensorClass = onnx.Tensor;
      } catch (e) {
        throw new Error('onnxruntime-react-native is not available. Native module missing.');
      }

      // Prepare tensors for inference
      const textTensor = new TensorClass('int64', new BigInt64Array(phonemeIds.map(BigInt)), [1, phonemeIds.length]);
      const voiceTensor = new TensorClass('float32', this.currentVoiceTensor!, [1, this.currentVoiceTensor!.length]);

      // Run inference
      // Note: input names vary based on the specific ONNX TTS architecture (e.g., VITS)
      const feeds: Record<string, Tensor> = {
        input: textTensor,
        voice: voiceTensor
      };

      console.log(`[UnifiedTTS] Running inference for ${this.currentLanguage}...`);
      const results = await this.session!.run(feeds);
      
      // The result would be an audio waveform float array
      // For demonstration, we would save it to a wav file and play it via expo-av
      // const waveform = results.output.data as Float32Array;
      
      // Mock audio playback for architecture completeness
      await this.playMockAudio();

    } catch (error) {
      console.error('[UnifiedTTS] Speech synthesis failed:', error);
      throw error;
    }
  }

  private async playMockAudio() {
    // This is a placeholder for playing the synthesized audio
    // In reality, you'd write the Float32Array to a .wav file and load it
    console.log('[UnifiedTTS] Playing synthesized audio...');
    // await new Promise(resolve => setTimeout(resolve, 1000));
  }

  stop(): void {
    console.log('[UnifiedTTS] Stopping audio playback');
    if (this.soundObject) {
      this.soundObject.stopAsync().catch(console.error);
    }
  }
}

export const UnifiedMultilingualTTSEngine = new UnifiedMultilingualTTSEngineClass();
