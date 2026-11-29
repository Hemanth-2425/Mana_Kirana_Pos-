import type { SpeakingSpeed, VoiceGender } from './types.ts';
import type { ConcreteOutputLang } from './voiceLocalizer.ts';

export interface VoicePersonaConfig {
  lang: ConcreteOutputLang;
  gender: VoiceGender;
  geminiVoiceName: 'Charon' | 'Kore';
  sarvamSpeaker: 'arvind' | 'meera';
  edgeVoiceName: string;
  edgeRate: string;
  sarvamPace: number;
  browserRate: number;
  personaLabel: string;
  languageName: string;
  nativeDialectPrompt: string;
  stylePrompt: string;
}

const LANGUAGE_VOICE_PROFILES: Record<
  ConcreteOutputLang,
  {
    languageName: string;
    nativeDialectPrompt: string;
    maleStyle: string;
    femaleStyle: string;
    maleLabel: string;
    femaleLabel: string;
    edgeMaleVoice: string;
    edgeFemaleVoice: string;
  }
> = {
  'te-IN': {
    languageName: 'Telugu',
    nativeDialectPrompt:
      'warm, everyday spoken local Telugu (Andhra Pradesh / Telangana colloquial conversational style, using natural Telugu script with everyday Kirana words like అండీ, పంచదార, కందిపప్పు, పల్లీలు, అర కిలో, పావు కిలో, వేసేశాను, అయ్యింది — never stiff formal bookish Telugu)',
    maleStyle:
      'Speak purely in authentic, natural spoken Telugu like a friendly local Telugu man from Hyderabad or Andhra Pradesh talking directly face-to-face to a Kirana shop owner. Warm, grounded, reassuring Indian male voice with genuine colloquial Telugu accent, natural human breathing, clear pronunciation of Telugu numbers and rupee amounts, and comfortable local rhythm. Never robotic, never formal newsreader, never English-accented.',
    femaleStyle:
      'Speak purely in authentic, natural spoken Telugu like a warm, helpful local Telugu woman from Hyderabad or Andhra Pradesh talking directly face-to-face to a Kirana shop owner. Soft, clear, friendly Indian female voice with genuine colloquial Telugu accent, natural melodic cadence, clear pronunciation of Telugu numbers and rupee amounts, and gentle everyday warmth. Never robotic, never formal newsreader, never English-accented.',
    maleLabel: 'Local Telugu Male',
    femaleLabel: 'Local Telugu Female',
    edgeMaleVoice: 'te-IN-MohanNeural',
    edgeFemaleVoice: 'te-IN-ShrutiNeural',
  },
  'hi-IN': {
    languageName: 'Hindi',
    nativeDialectPrompt:
      'warm, everyday spoken conversational Indian Hindi (natural Devanagari script like a helpful local dukaan assistant speaking directly to the shopkeeper with everyday words like जी, आधा किलो, पाव किलो, लिख दिया है, हो गया)',
    maleStyle:
      'Speak purely in authentic, natural spoken Indian Hindi like a warm, dependable local Hindi-speaking man talking directly to a Kirana shop owner at the counter. Calm, friendly male voice with natural North/Central Indian conversational cadence, clear Hindi numbers and rupee amounts, and natural human breath. Never stiff, never robotic.',
    femaleStyle:
      'Speak purely in authentic, natural spoken Indian Hindi like a warm, polite local Hindi-speaking woman talking directly to a Kirana shop owner at the counter. Smooth, friendly female voice with natural conversational Indian Hindi intonation, clear Hindi numbers and rupee amounts, and natural human warmth. Never stiff, never robotic.',
    maleLabel: 'Local Hindi Male',
    femaleLabel: 'Local Hindi Female',
    edgeMaleVoice: 'hi-IN-MadhurNeural',
    edgeFemaleVoice: 'hi-IN-SwaraNeural',
  },
  'ta-IN': {
    languageName: 'Tamil',
    nativeDialectPrompt:
      'warm, everyday colloquial spoken Tamil (natural Tamil script like a friendly local Chennai/Tamil Nadu shop helper speaking directly with polite -ங்க warmth and everyday words like அரை கிலோ, கால் கிலோ, சேர்த்துட்டேன், ஆச்சுங்க)',
    maleStyle:
      'Speak purely in authentic, natural everyday spoken Tamil like a friendly local Tamil man talking directly to a neighbourhood grocery shop owner. Warm, reassuring male voice with genuine colloquial Tamil pronunciation, polite local rhythm, and clear Tamil numbers and rupee amounts. Never stiff literary Tamil, never robotic.',
    femaleStyle:
      'Speak purely in authentic, natural everyday spoken Tamil like a warm, helpful local Tamil woman talking directly to a neighbourhood grocery shop owner. Smooth, friendly female voice with genuine colloquial Tamil pronunciation, warm local inflection, and clear Tamil numbers and rupee amounts. Never stiff literary Tamil, never robotic.',
    maleLabel: 'Local Tamil Male',
    femaleLabel: 'Local Tamil Female',
    edgeMaleVoice: 'ta-IN-ValluvarNeural',
    edgeFemaleVoice: 'ta-IN-PallaviNeural',
  },
  'kn-IN': {
    languageName: 'Kannada',
    nativeDialectPrompt:
      'warm, everyday spoken conversational Kannada (natural Kannada script like a friendly local Bengaluru/Karnataka shop helper using everyday words like ಅರ್ಧ ಕಿಲೋ, ಕಾಲು ಕಿಲೋ, ಸೇರಿಸಿದ್ದೀನಿ, ಆಗಿದೆ)',
    maleStyle:
      'Speak purely in authentic, natural everyday spoken Kannada like a friendly local Kannada man talking directly to a Kirana shop owner. Warm, calm male voice with genuine local Karnataka pronunciation, natural conversational flow, and clear Kannada numbers and rupee amounts. Never formal bookish Kannada, never robotic.',
    femaleStyle:
      'Speak purely in authentic, natural everyday spoken Kannada like a warm, helpful local Kannada woman talking directly to a Kirana shop owner. Smooth, pleasant female voice with genuine local Karnataka pronunciation, natural conversational warmth, and clear Kannada numbers and rupee amounts. Never formal bookish Kannada, never robotic.',
    maleLabel: 'Local Kannada Male',
    femaleLabel: 'Local Kannada Female',
    edgeMaleVoice: 'kn-IN-GaganNeural',
    edgeFemaleVoice: 'kn-IN-SapnaNeural',
  },
  'mr-IN': {
    languageName: 'Marathi',
    nativeDialectPrompt:
      'warm, everyday spoken conversational Marathi (natural Devanagari Marathi script like a friendly local Pune/Maharashtra shop helper using everyday words like अर्धा किलो, पाव किलो, जोडलं आहे, झालं आहे)',
    maleStyle:
      'Speak purely in authentic, natural everyday spoken Marathi like a friendly local Marathi man talking directly to a Kirana shop owner. Warm, grounded male voice with genuine Maharashtra conversational tone, natural breath, and clear Marathi numbers and rupee amounts. Never stiff newsreader style, never robotic.',
    femaleStyle:
      'Speak purely in authentic, natural everyday spoken Marathi like a warm, polite local Marathi woman talking directly to a Kirana shop owner. Smooth, friendly female voice with genuine Maharashtra conversational tone, natural melodic warmth, and clear Marathi numbers and rupee amounts. Never stiff newsreader style, never robotic.',
    maleLabel: 'Local Marathi Male',
    femaleLabel: 'Local Marathi Female',
    edgeMaleVoice: 'mr-IN-ManoharNeural',
    edgeFemaleVoice: 'mr-IN-AarohiNeural',
  },
  'en-IN': {
    languageName: 'Indian English',
    nativeDialectPrompt:
      'warm, natural conversational Indian English spoken directly at a neighbourhood Indian Kirana counter',
    maleStyle:
      'Speak in warm, natural conversational Indian English like a helpful local Indian shop assistant talking directly to the store owner. Calm, clear Indian male voice with authentic Indian accent, natural human breathing, and crisp pronunciation of rupee amounts and weights. Never robotic or monotone.',
    femaleStyle:
      'Speak in warm, natural conversational Indian English like a friendly local Indian shop assistant talking directly to the store owner. Smooth, clear Indian female voice with authentic Indian accent, warm conversational cadence, and crisp pronunciation of rupee amounts and weights. Never robotic or monotone.',
    maleLabel: 'Indian English Male',
    femaleLabel: 'Indian English Female',
    edgeMaleVoice: 'en-IN-PrabhatNeural',
    edgeFemaleVoice: 'en-IN-NeerjaNeural',
  },
};

export function getVoicePersonaConfig(
  lang: ConcreteOutputLang,
  gender: VoiceGender,
  speed: SpeakingSpeed = 'normal'
): VoicePersonaConfig {
  const profile = LANGUAGE_VOICE_PROFILES[lang] ?? LANGUAGE_VOICE_PROFILES['en-IN'];
  const isMale = gender === 'male';

  const paceNote =
    speed === 'relaxed'
      ? 'Keep a relaxed, unhurried, gentle everyday pace.'
      : speed === 'brisk'
      ? 'Keep a crisp, lively, rush-hour counter pace while staying clearly intelligible and warm.'
      : 'Keep a natural, smooth everyday conversational pace.';

  return {
    lang,
    gender,
    // Charon = unmistakably warm male; Kore = unmistakably warm female (Gemini 3.8 TTS prebuilt voices)
    geminiVoiceName: isMale ? 'Charon' : 'Kore',
    sarvamSpeaker: isMale ? 'arvind' : 'meera',
    edgeVoiceName: isMale ? profile.edgeMaleVoice : profile.edgeFemaleVoice,
    edgeRate: speed === 'relaxed' ? '-8%' : speed === 'brisk' ? '+10%' : '+0%',
    sarvamPace: speed === 'relaxed' ? 0.92 : speed === 'brisk' ? 1.1 : 1.0,
    browserRate: speed === 'relaxed' ? 0.9 : speed === 'brisk' ? 1.08 : 0.98,
    personaLabel: isMale ? profile.maleLabel : profile.femaleLabel,
    languageName: profile.languageName,
    nativeDialectPrompt: profile.nativeDialectPrompt,
    stylePrompt: `${isMale ? profile.maleStyle : profile.femaleStyle} ${paceNote}`,
  };
}

export const FEMALE_VOICE_HINTS: readonly string[] = [
  'female',
  'woman',
  'shruti',
  'chitra',
  'swara',
  'kalpana',
  'lekha',
  'pallavi',
  'vani',
  'sapna',
  'aarohi',
  'neerja',
  'heera',
  'veena',
  'isha',
  'sangeeta',
  'meera',
  'aditi',
  'raveena',
  'kajal',
  'ananya',
  'kavya',
  'samantha',
  'ava',
  'aria',
  'jenny',
  'sara',
  'zoe',
  'moira',
  'tessa',
  'karen',
  'serena',
  'kate',
  'te-in-standard-a',
  'te-in-standard-c',
  'te-in-wavenet-a',
  'te-in-x-tef',
  'hi-in-standard-a',
  'hi-in-standard-d',
  'hi-in-wavenet-a',
  'ta-in-standard-a',
  'ta-in-standard-c',
  'kn-in-standard-a',
  'mr-in-standard-a',
  'mr-in-standard-c',
];

export const MALE_VOICE_HINTS: readonly string[] = [
  'male',
  'man',
  'mohan',
  'madhur',
  'valluvar',
  'gagan',
  'manohar',
  'prabhat',
  'rishi',
  'ravi',
  'hemant',
  'arvind',
  'daniel',
  'alex',
  'guy',
  'ryan',
  'andrew',
  'brian',
  'christopher',
  'oliver',
  'te-in-standard-b',
  'te-in-standard-d',
  'te-in-wavenet-b',
  'te-in-x-tem',
  'hi-in-standard-b',
  'hi-in-standard-c',
  'hi-in-wavenet-b',
  'ta-in-standard-b',
  'ta-in-standard-d',
  'kn-in-standard-b',
  'mr-in-standard-b',
];

/**
 * Returns true if a non-English localized string still contains 2+ letter Latin words
 * (such as an untranslated custom item or customer name) that should be rewritten into
 * native script by Gemini before speaking aloud.
 */
export function hasUntranslatedLatinWords(
  text: string,
  targetLang: ConcreteOutputLang
): boolean {
  if (targetLang === 'en-IN') return false;
  return /[A-Za-z]{2,}/.test(text);
}
