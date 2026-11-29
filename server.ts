import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import path from 'path';
import { fileURLToPath } from 'url';
import { isConfiguredApiKey } from './src/engine/apiKeyUtils.ts';
import {
  getVoicePersonaConfig,
  hasUntranslatedLatinWords,
} from './src/engine/voiceConfig.ts';
import { type ConcreteOutputLang, localizeVoiceResponse } from './src/engine/voiceLocalizer.ts';

dotenv.config({ quiet: true });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_LANG_CODES = new Set([
  'en-IN',
  'te-IN',
  'hi-IN',
  'ta-IN',
  'kn-IN',
  'ml-IN',
  'mr-IN',
  'gu-IN',
  'bn-IN',
  'unknown',
]);

const SARVAM_BASE_URL = 'https://api.sarvam.ai';

function getGeminiTtsClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!isConfiguredApiKey(apiKey)) return null;
  return new GoogleGenAI({
    apiKey: apiKey!,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isSarvamConfigured(): boolean {
  return isConfiguredApiKey(process.env.SARVAM_API_KEY);
}

function wrapPcmToWavIfNeeded(
  base64Audio: string,
  mimeType: string
): { audioBase64: string; mimeType: string } {
  const lower = mimeType.toLowerCase();
  if (!lower.includes('l16') && !lower.includes('pcm')) {
    return { audioBase64: base64Audio, mimeType: mimeType || 'audio/wav' };
  }
  const rateMatch = lower.match(/rate=(\d+)/);
  const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
  const pcmBuf = Buffer.from(base64Audio, 'base64');
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuf.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuf.length, 40);
  return {
    audioBase64: Buffer.concat([header, pcmBuf]).toString('base64'),
    mimeType: 'audio/wav',
  };
}

// Small bounded in-memory caches for instant repeated Kirana responses
interface CachedTtsAudio {
  audioBase64: string;
  spokenText: string;
  mimeType: string;
  engine: 'gemini-tts' | 'sarvam' | 'neural-tts';
  voiceName: string;
}

const translationCache = new Map<string, string>();
const ttsAudioCache = new Map<string, CachedTtsAudio>();

function setBoundedCache<K, V>(map: Map<K, V>, key: K, val: V, maxSize: number) {
  if (map.size >= maxSize) {
    const oldestKey = map.keys().next().value;
    if (oldestKey !== undefined) map.delete(oldestKey);
  }
  map.set(key, val);
}

const NATIVE_SCRIPT_REGEX: Record<string, RegExp> = {
  'te-IN': /[\u0C00-\u0C7F]/,
  'hi-IN': /[\u0900-\u097F]/,
  'ta-IN': /[\u0B80-\u0BFF]/,
  'kn-IN': /[\u0C80-\u0CFF]/,
  'mr-IN': /[\u0900-\u097F]/,
};

function hasTargetNativeScript(text: string, targetLang: string): boolean {
  const scriptRegex = NATIVE_SCRIPT_REGEX[targetLang];
  if (!scriptRegex) return true;
  return scriptRegex.test(text);
}

function isSupportedConcreteLang(lang: string): lang is ConcreteOutputLang {
  return (
    lang === 'en-IN' ||
    lang === 'te-IN' ||
    lang === 'hi-IN' ||
    lang === 'ta-IN' ||
    lang === 'kn-IN' ||
    lang === 'mr-IN'
  );
}

async function localizeSpokenTextWithGemini(
  ai: GoogleGenAI,
  text: string,
  targetLang: ConcreteOutputLang,
  voiceGender: 'male' | 'female'
): Promise<string> {
  if (targetLang === 'en-IN') return text;

  const deterministic = localizeVoiceResponse(text, targetLang, voiceGender);

  // If deterministic native localizer produced clean native script with zero leftover English/Latin words, use it instantly!
  const hasEnglishBoilerplate = /\b(Added|Current|Total|Warning|Updated|Ready|Sales|Spends|Confirmed|Cancelled|remaining|wholesale|selling)\b/i.test(
    deterministic
  );
  if (
    hasTargetNativeScript(deterministic, targetLang) &&
    !hasEnglishBoilerplate &&
    !hasUntranslatedLatinWords(deterministic, targetLang)
  ) {
    return deterministic;
  }

  const cacheKey = `${targetLang}|${voiceGender}::${text}`;
  const cached = translationCache.get(cacheKey);
  if (cached) return cached;

  const persona = getVoicePersonaConfig(targetLang, voiceGender, 'normal');
  const genderSpeakerHint =
    voiceGender === 'male'
      ? 'Use natural male-speaker phrasing where the language has grammatical gender.'
      : 'Use natural female-speaker phrasing where the language has grammatical gender.';

  const prompt = `Rewrite this Indian Kirana shop billing message completely into ${persona.nativeDialectPrompt} so it sounds like a real local person standing at the counter talking warmly and directly to the shop owner. ${genderSpeakerHint}
Transliterate ALL customer names and item names into native ${persona.languageName} script—never leave English/Latin letters or English sentences untranslated. Keep all numbers, rupee amounts, and weights accurate. Output ONLY the spoken sentence in native ${persona.languageName} script with no quotes, markdown, or explanation.

Message: ${deterministic}`;

  for (const modelName of ['gemini-4-hydrogen', 'gemini-3.1-flash-lite']) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config:
          modelName === 'gemini-4-hydrogen'
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : undefined,
      });
      const localized = response.text?.trim().replace(/^["'`]+|["'`]+$/g, '');
      if (
        localized &&
        localized.length > 0 &&
        localized.length < 700 &&
        hasTargetNativeScript(localized, targetLang)
      ) {
        setBoundedCache(translationCache, cacheKey, localized, 120);
        return localized;
      }
    } catch {
      // Try next model or fallback below
    }
  }

  // Secondary fallback: Sarvam Mayura v1 if configured
  const sarvamKey = process.env.SARVAM_API_KEY?.trim();
  if (isConfiguredApiKey(sarvamKey)) {
    try {
      const upstream = await fetch(`${SARVAM_BASE_URL}/translate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-subscription-key': sarvamKey,
        },
        body: JSON.stringify({
          input: text.trim(),
          source_language_code: 'en-IN',
          target_language_code: targetLang,
          model: 'mayura:v1',
          mode: 'colloquial',
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (upstream.ok) {
        const data = (await upstream.json()) as { translated_text?: string };
        if (typeof data.translated_text === 'string' && data.translated_text.trim().length > 0) {
          const localized = data.translated_text.trim();
          setBoundedCache(translationCache, cacheKey, localized, 120);
          return localized;
        }
      }
    } catch {
      // ignore
    }
  }

  return deterministic;
}

async function synthesizeWithSarvam(
  text: string,
  lang: string,
  voiceGender: 'male' | 'female',
  speakingSpeed: 'relaxed' | 'normal' | 'brisk'
): Promise<string> {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!isConfiguredApiKey(apiKey)) return '';

  const safeLang =
    ALLOWED_LANG_CODES.has(lang) && lang !== 'unknown' ? lang : 'en-IN';
  const concreteLang: ConcreteOutputLang = isSupportedConcreteLang(safeLang)
    ? safeLang
    : 'en-IN';
  const persona = getVoicePersonaConfig(concreteLang, voiceGender, speakingSpeed);

  const upstream = await fetch(`${SARVAM_BASE_URL}/text-to-speech`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-subscription-key': apiKey,
    },
    body: JSON.stringify({
      inputs: [text.trim()],
      target_language_code: safeLang,
      model: 'bulbul:v3',
      speaker: persona.sarvamSpeaker,
      pace: persona.sarvamPace,
    }),
    signal: AbortSignal.timeout(12000),
  });

  if (!upstream.ok) return '';
  const data = (await upstream.json()) as { audios?: string[] };
  return Array.isArray(data.audios) && typeof data.audios[0] === 'string' ? data.audios[0] : '';
}

function sanitizeForNeuralSsml(text: string): string {
  return text
    .replace(/&/g, ' ')
    .replace(/[<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function synthesizeWithIndianNeuralTts(
  text: string,
  concreteLang: ConcreteOutputLang,
  voiceGender: 'male' | 'female',
  speakingSpeed: 'relaxed' | 'normal' | 'brisk'
): Promise<{ audioBase64: string; mimeType: string; voiceName: string } | null> {
  const persona = getVoicePersonaConfig(concreteLang, voiceGender, speakingSpeed);
  const safeText = sanitizeForNeuralSsml(text);
  if (!safeText) return null;

  const tts = new MsEdgeTTS();
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  try {
    await Promise.race([
      tts.setMetadata(persona.edgeVoiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3),
      new Promise<never>((_resolve, reject) => {
        timeoutId = setTimeout(() => reject(new Error('neural_tts_metadata_timeout')), 8000);
      }),
    ]);
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }

    const { audioStream } = tts.toStream(safeText, { rate: persona.edgeRate });
    const chunks: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      timeoutId = setTimeout(() => reject(new Error('neural_tts_stream_timeout')), 12000);
      audioStream.on('data', (chunk: Buffer) => {
        if (Buffer.isBuffer(chunk) && chunk.length > 0) {
          chunks.push(chunk);
        }
      });
      audioStream.on('end', () => resolve());
      audioStream.on('error', (err: Error) => reject(err));
    });

    const audioBuffer = Buffer.concat(chunks);
    if (audioBuffer.length < 256) return null;

    return {
      audioBase64: audioBuffer.toString('base64'),
      mimeType: 'audio/mpeg',
      voiceName: persona.edgeVoiceName,
    };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    try {
      tts.close();
    } catch {
      // ignore close errors
    }
  }
}

async function startServer() {
  const app = express();
  const parsedPort = Number(process.env.PORT);
  const PORT = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535 ? parsedPort : 3000;

  app.use(express.json({ limit: '6mb' }));

  // Return structured JSON 400 instead of default HTML stack trace on malformed JSON requests
  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err && typeof err === 'object' && 'status' in err && (err as { status?: number }).status === 400) {
      res.status(400).json({ error: 'Invalid JSON payload' });
      return;
    }
    next(err);
  });

  app.get('/api/health', (_req, res) => {
    const geminiConfigured = Boolean(getGeminiTtsClient());
    const sarvamConfigured = isSarvamConfigured();
    res.json({
      status: 'ok',
      port: PORT,
      mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
      keysConfigured: {
        gemini: geminiConfigured,
        sarvam: sarvamConfigured,
      },
    });
  });

  app.get('/api/voice/status', (_req, res) => {
    const geminiConfigured = Boolean(getGeminiTtsClient());
    const sarvamConfigured = isSarvamConfigured();
    res.json({
      geminiTtsConfigured: geminiConfigured,
      geminiSttConfigured: geminiConfigured,
      sarvamConfigured,
      neuralTtsAvailable: true,
      models: {
        stt: sarvamConfigured ? 'saaras:v4' : geminiConfigured ? 'gemini-4-hydrogen' : 'browser-speech',
        tts: geminiConfigured
          ? 'gemini-3.8-flash-lite-tts'
          : sarvamConfigured
          ? 'bulbul:v3'
          : 'indian-neural-tts',
        translate: geminiConfigured ? 'gemini-4-hydrogen' : sarvamConfigured ? 'mayura:v1' : 'local',
      },
    });
  });

  app.get('/api/sarvam/status', (_req, res) => {
    res.json({
      configured: isSarvamConfigured(),
      models: {
        stt: 'saaras:v4',
        tts: 'bulbul:v3',
        translate: 'mayura:v1',
      },
    });
  });

  // Natural Human Neural TTS Route (Gemini 3.8 TTS -> Sarvam Bulbul v3 -> Built-in Indian Neural Voices -> Client Fallback)
  app.post('/api/voice/tts', async (req, res) => {
    try {
      const { text, outputLanguage, voiceGender, speakingSpeed } = req.body ?? {};
      if (typeof text !== 'string' || text.trim().length === 0 || text.length > 500) {
        res.status(400).json({ error: 'Invalid TTS text' });
        return;
      }

      const safeLang =
        typeof outputLanguage === 'string' &&
        ALLOWED_LANG_CODES.has(outputLanguage) &&
        outputLanguage !== 'unknown'
          ? outputLanguage
          : 'en-IN';
      const concreteLang: ConcreteOutputLang = isSupportedConcreteLang(safeLang)
        ? safeLang
        : 'en-IN';
      const safeGender: 'male' | 'female' = voiceGender === 'male' ? 'male' : 'female';
      const safeSpeed: 'relaxed' | 'normal' | 'brisk' =
        speakingSpeed === 'relaxed' || speakingSpeed === 'brisk' ? speakingSpeed : 'normal';
      const persona = getVoicePersonaConfig(concreteLang, safeGender, safeSpeed);

      const cleanText = text.trim();
      const cacheKey = `${concreteLang}|${safeGender}|${safeSpeed}|${cleanText}`;
      const cachedAudio = ttsAudioCache.get(cacheKey);
      if (cachedAudio) {
        res.json({
          fallback: false,
          engine: cachedAudio.engine,
          audioBase64: cachedAudio.audioBase64,
          spokenText: cachedAudio.spokenText,
          mimeType: cachedAudio.mimeType,
          voiceName: cachedAudio.voiceName,
          voiceGender: safeGender,
          outputLanguage: concreteLang,
        });
        return;
      }

      let lastErrorReason = '';
      let localizedSpokenText = localizeVoiceResponse(cleanText, concreteLang, safeGender);

      // Path 1: Gemini 3.8 Neural TTS if GEMINI_API_KEY is configured
      const ttsAi = getGeminiTtsClient();
      if (ttsAi) {
        try {
          localizedSpokenText = await localizeSpokenTextWithGemini(
            ttsAi,
            cleanText,
            concreteLang,
            safeGender
          );

          const callTts = async (
            modelName: string,
            includeMetadata: boolean,
            includeLanguageCode: boolean
          ) =>
            ttsAi.models.generateContent({
              model: modelName,
              contents: [
                {
                  role: 'user',
                  parts: [
                    includeMetadata
                      ? {
                          text: localizedSpokenText,
                          speechMetadata: {
                            style: persona.stylePrompt,
                          },
                        }
                      : {
                          text: localizedSpokenText,
                        },
                  ],
                },
              ],
              config: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  ...(includeLanguageCode ? { languageCode: concreteLang } : {}),
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: persona.geminiVoiceName },
                  },
                },
              },
            });

          for (const ttsModel of ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts']) {
            try {
              let ttsResponse;
              try {
                ttsResponse = await callTts(ttsModel, true, true);
              } catch {
                try {
                  ttsResponse = await callTts(ttsModel, true, false);
                } catch {
                  ttsResponse = await callTts(ttsModel, false, false);
                }
              }

              const rawAudio =
                ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
              const rawMime =
                ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.mimeType ||
                'audio/wav';

              if (typeof rawAudio === 'string' && rawAudio.length > 0) {
                const wrapped = wrapPcmToWavIfNeeded(rawAudio, rawMime);
                setBoundedCache(
                  ttsAudioCache,
                  cacheKey,
                  {
                    audioBase64: wrapped.audioBase64,
                    spokenText: localizedSpokenText,
                    mimeType: wrapped.mimeType,
                    engine: 'gemini-tts',
                    voiceName: persona.geminiVoiceName,
                  },
                  80
                );
                res.json({
                  fallback: false,
                  engine: 'gemini-tts',
                  audioBase64: wrapped.audioBase64,
                  spokenText: localizedSpokenText,
                  mimeType: wrapped.mimeType,
                  voiceName: persona.geminiVoiceName,
                  voiceGender: safeGender,
                  outputLanguage: concreteLang,
                });
                return;
              }
            } catch (modelErr) {
              lastErrorReason =
                modelErr instanceof Error ? modelErr.message.slice(0, 180) : 'gemini_tts_error';
            }
          }
          if (!lastErrorReason) {
            lastErrorReason = 'gemini_tts_empty_audio';
          }
        } catch (err) {
          lastErrorReason = err instanceof Error ? err.message.slice(0, 180) : 'gemini_tts_error';
          console.error('Gemini TTS fallback triggered:', lastErrorReason);
        }
      }

      // Path 2: Sarvam Bulbul v3 Indian human neural TTS if SARVAM_API_KEY is configured
      if (isSarvamConfigured()) {
        try {
          const audioBase64 = await synthesizeWithSarvam(
            localizedSpokenText,
            concreteLang,
            safeGender,
            safeSpeed
          );
          if (audioBase64) {
            setBoundedCache(
              ttsAudioCache,
              cacheKey,
              {
                audioBase64,
                spokenText: localizedSpokenText,
                mimeType: 'audio/wav',
                engine: 'sarvam',
                voiceName: persona.sarvamSpeaker,
              },
              80
            );
            res.json({
              fallback: false,
              engine: 'sarvam',
              audioBase64,
              spokenText: localizedSpokenText,
              mimeType: 'audio/wav',
              voiceName: persona.sarvamSpeaker,
              voiceGender: safeGender,
              outputLanguage: concreteLang,
            });
            return;
          }
        } catch {
          // Fall through to Built-in Indian Neural Voices
        }
      }

      // Path 3: Built-in Zero-Key Indian Neural Human Voices (Telugu Shruti/Mohan, Tamil Pallavi/Valluvar, Marathi Aarohi/Manohar, Kannada Sapna/Gagan, Hindi Swara/Madhur, Indian English Neerja/Prabhat)
      try {
        const neural = await synthesizeWithIndianNeuralTts(
          localizedSpokenText,
          concreteLang,
          safeGender,
          safeSpeed
        );
        if (neural && neural.audioBase64.length > 0) {
          setBoundedCache(
            ttsAudioCache,
            cacheKey,
            {
              audioBase64: neural.audioBase64,
              spokenText: localizedSpokenText,
              mimeType: neural.mimeType,
              engine: 'neural-tts',
              voiceName: neural.voiceName,
            },
            80
          );
          res.json({
            fallback: false,
            engine: 'neural-tts',
            audioBase64: neural.audioBase64,
            spokenText: localizedSpokenText,
            mimeType: neural.mimeType,
            voiceName: neural.voiceName,
            voiceGender: safeGender,
            outputLanguage: concreteLang,
          });
          return;
        }
      } catch (neuralErr) {
        lastErrorReason =
          neuralErr instanceof Error ? neuralErr.message.slice(0, 180) : 'neural_tts_error';
        console.error('Indian Neural TTS fallback triggered:', lastErrorReason);
      }

      res.json({
        fallback: true,
        engine: 'offline',
        spokenText: localizedSpokenText,
        voiceGender: safeGender,
        outputLanguage: concreteLang,
        reason: lastErrorReason || 'neural_tts_unavailable',
      });
    } catch {
      res.status(502).json({ fallback: true, reason: 'voice_tts_error' });
    }
  });

  // Universal Direct-Mic Speech-to-Text Route (Sarvam Saaras v4 -> Gemini Multimodal Audio -> Zero-Key Graceful Fallback)
  app.post('/api/voice/stt', async (req, res) => {
    try {
      const { audioBase64, mimeType, hintLang } = req.body ?? {};
      if (
        typeof audioBase64 !== 'string' ||
        audioBase64.length === 0 ||
        audioBase64.length > 6_000_000
      ) {
        res.status(400).json({ error: 'Invalid audio payload' });
        return;
      }

      const rawMime = typeof mimeType === 'string' ? mimeType.trim() : 'audio/webm';
      const safeMime = /^audio\/(webm|wav|ogg|mpeg|mp4|mp3|aac)(;.*)?$/i.test(rawMime)
        ? rawMime
        : 'audio/webm';
      const baseMime = safeMime.split(';')[0].trim().toLowerCase();
      const safeLang =
        typeof hintLang === 'string' && ALLOWED_LANG_CODES.has(hintLang) ? hintLang : 'unknown';

      // Path 1: Sarvam Saaras v4 codemix STT if configured
      const sarvamKey = process.env.SARVAM_API_KEY?.trim();
      if (isConfiguredApiKey(sarvamKey)) {
        try {
          const audioBuffer = Buffer.from(audioBase64, 'base64');
          const formData = new FormData();
          const ext = baseMime.includes('wav')
            ? 'wav'
            : baseMime.includes('ogg')
            ? 'ogg'
            : baseMime.includes('mp4')
            ? 'mp4'
            : 'webm';
          formData.append('file', new Blob([audioBuffer], { type: safeMime }), `recording.${ext}`);
          formData.append('model', 'saaras:v4');
          formData.append('mode', 'codemix');
          if (safeLang !== 'unknown') {
            formData.append('language_code', safeLang);
          }

          const upstream = await fetch(`${SARVAM_BASE_URL}/speech-to-text`, {
            method: 'POST',
            headers: { 'api-subscription-key': sarvamKey },
            body: formData,
            signal: AbortSignal.timeout(15000),
          });
          if (upstream.ok) {
            const data = (await upstream.json()) as {
              transcript?: string;
              language_code?: string;
            };
            const transcript = typeof data.transcript === 'string' ? data.transcript.trim() : '';
            res.json({
              fallback: false,
              engine: 'sarvam',
              transcript,
              languageCode: typeof data.language_code === 'string' ? data.language_code : safeLang,
              confidence: 0.94,
            });
            return;
          }
        } catch {
          // Fall through to Gemini STT
        }
      }

      // Path 2: Gemini Multimodal Audio Transcription if GEMINI_API_KEY is configured
      const sttAi = getGeminiTtsClient();
      if (sttAi) {
        const prompt = `Transcribe this short live microphone clip from an Indian Kirana shopkeeper speaking in English, Telugu, Hindi, or code-mixed Indian speech.
Keep exact item names (sugar, toor dal, kandipappu, sunflower oil, groundnuts, pallilu, wheat flour, atta, jaggery, bellam, rice, cardamom, etc.), quantities (ara kilo, half kilo, paavu, 250g, 500g, 1 kg, rendu, moodu, 20 rupees, 2 packets), customer names (Ramesh, Lakshmi, Suresh), and commands (checkout, bill done, paid, poured, edit rate, today's profit, eeroju labham entha).
Write Telugu/Hindi words in clean romanized Latin or native script faithfully.
If the clip contains only silence, breathing, mic clicks, or unintelligible background noise with no clear speech, reply with literally: EMPTY
Output ONLY the transcribed text (or EMPTY) with no quotes, markdown, or explanation.`;

        for (const modelName of ['gemini-3.5-transcribe', 'gemini-4-hydrogen']) {
          try {
            const response = await sttAi.models.generateContent({
              model: modelName,
              contents: [
                {
                  role: 'user',
                  parts: [
                    { text: prompt },
                    {
                      inlineData: {
                        mimeType: baseMime,
                        data: audioBase64,
                      },
                    },
                  ],
                },
              ],
            });
            const rawText = (response.text ?? '').trim();
            const cleaned = rawText
              .replace(/^["'`]+|["'`]+$/g, '')
              .replace(/\s+/g, ' ')
              .trim();
            const isEmpty =
              !cleaned ||
              /^empty\.?$/i.test(cleaned) ||
              /^\[?(silence|no speech|inaudible|noise)\]?\.?$/i.test(cleaned);
            res.json({
              fallback: false,
              engine: 'gemini-stt',
              transcript: isEmpty ? '' : cleaned,
              languageCode: safeLang,
              confidence: 0.93,
            });
            return;
          } catch {
            // Try next model
          }
        }
      }

      res.json({
        fallback: true,
        engine: 'offline',
        transcript: '',
        reason: 'no_cloud_stt_key',
      });
    } catch {
      res.status(502).json({ fallback: true, transcript: '', reason: 'voice_stt_error' });
    }
  });

  app.post('/api/sarvam/stt', async (req, res) => {
    const apiKey = process.env.SARVAM_API_KEY?.trim();
    if (!isConfiguredApiKey(apiKey)) {
      res.json({ fallback: true, reason: 'sarvam_not_configured' });
      return;
    }

    try {
      const { audioBase64, mimeType, languageCode } = req.body ?? {};
      if (typeof audioBase64 !== 'string' || audioBase64.length === 0 || audioBase64.length > 5_000_000) {
        res.status(400).json({ error: 'Invalid audio payload' });
        return;
      }
      const safeLang =
        typeof languageCode === 'string' && ALLOWED_LANG_CODES.has(languageCode)
          ? languageCode
          : 'unknown';
      const safeMime =
        typeof mimeType === 'string' && /^audio\/(webm|wav|ogg|mpeg|mp4|mp3)(;.*)?$/i.test(mimeType)
          ? mimeType
          : 'audio/webm';

      const audioBuffer = Buffer.from(audioBase64, 'base64');
      const formData = new FormData();
      const ext = safeMime.includes('wav') ? 'wav' : safeMime.includes('ogg') ? 'ogg' : 'webm';
      formData.append('file', new Blob([audioBuffer], { type: safeMime }), `recording.${ext}`);
      formData.append('model', 'saaras:v4');
      formData.append('mode', 'codemix');
      if (safeLang !== 'unknown') {
        formData.append('language_code', safeLang);
      }

      const upstream = await fetch(`${SARVAM_BASE_URL}/speech-to-text`, {
        method: 'POST',
        headers: {
          'api-subscription-key': apiKey,
        },
        body: formData,
        signal: AbortSignal.timeout(15000),
      });

      if (!upstream.ok) {
        res.status(502).json({ fallback: true, reason: 'sarvam_upstream_error', status: upstream.status });
        return;
      }

      const data = (await upstream.json()) as {
        transcript?: string;
        language_code?: string;
      };
      res.json({
        fallback: false,
        transcript: typeof data.transcript === 'string' ? data.transcript : '',
        languageCode: typeof data.language_code === 'string' ? data.language_code : safeLang,
        confidence: 0.94,
      });
    } catch {
      res.status(502).json({ fallback: true, reason: 'sarvam_network_error' });
    }
  });

  app.post('/api/sarvam/tts', async (req, res) => {
    if (!isSarvamConfigured()) {
      res.json({ fallback: true, reason: 'sarvam_not_configured' });
      return;
    }

    try {
      const { text, languageCode, voiceGender, speakingSpeed } = req.body ?? {};
      if (typeof text !== 'string' || text.trim().length === 0 || text.length > 500) {
        res.status(400).json({ error: 'Invalid TTS text' });
        return;
      }

      const safeLang =
        typeof languageCode === 'string' &&
        ALLOWED_LANG_CODES.has(languageCode) &&
        languageCode !== 'unknown'
          ? languageCode
          : 'en-IN';
      const safeGender: 'male' | 'female' = voiceGender === 'male' ? 'male' : 'female';
      const safeSpeed: 'relaxed' | 'normal' | 'brisk' =
        speakingSpeed === 'relaxed' || speakingSpeed === 'brisk' ? speakingSpeed : 'normal';

      const audioBase64 = await synthesizeWithSarvam(text, safeLang, safeGender, safeSpeed);
      res.json({
        fallback: audioBase64.length === 0,
        audioBase64,
      });
    } catch {
      res.status(502).json({ fallback: true, reason: 'sarvam_network_error' });
    }
  });

  app.post('/api/sarvam/translate', async (req, res) => {
    const apiKey = process.env.SARVAM_API_KEY?.trim();
    if (!isConfiguredApiKey(apiKey)) {
      res.json({ fallback: true, reason: 'sarvam_not_configured' });
      return;
    }

    try {
      const { text, sourceLanguage, targetLanguage } = req.body ?? {};
      if (typeof text !== 'string' || text.trim().length === 0 || text.length > 500) {
        res.status(400).json({ error: 'Invalid translation text' });
        return;
      }

      const src =
        typeof sourceLanguage === 'string' && ALLOWED_LANG_CODES.has(sourceLanguage)
          ? sourceLanguage
          : 'en-IN';
      const tgt =
        typeof targetLanguage === 'string' &&
        ALLOWED_LANG_CODES.has(targetLanguage) &&
        targetLanguage !== 'unknown'
          ? targetLanguage
          : 'en-IN';

      const upstream = await fetch(`${SARVAM_BASE_URL}/translate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-subscription-key': apiKey,
        },
        body: JSON.stringify({
          input: text.trim(),
          source_language_code: src,
          target_language_code: tgt,
          model: 'mayura:v1',
          mode: 'code-mixed',
        }),
        signal: AbortSignal.timeout(12000),
      });

      if (!upstream.ok) {
        res.status(502).json({ fallback: true, reason: 'sarvam_upstream_error', status: upstream.status });
        return;
      }

      const data = (await upstream.json()) as { translated_text?: string };
      res.json({
        fallback: false,
        translatedText: typeof data.translated_text === 'string' ? data.translated_text : text,
      });
    } catch {
      res.status(502).json({ fallback: true, reason: 'sarvam_network_error' });
    }
  });

  // Return JSON 404 for unknown API routes instead of falling through to SPA HTML
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  const distDir = path.resolve(__dirname, 'dist');
  const hasBuiltDist = fs.existsSync(path.join(distDir, 'index.html'));

  if (process.env.NODE_ENV !== 'production' || !hasBuiltDist) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`ManaKirana server running on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer();
