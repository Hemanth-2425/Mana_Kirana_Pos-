import type { OutputVoiceLanguage, VoiceGender } from './types.ts';

export type ConcreteOutputLang = Exclude<OutputVoiceLanguage, 'auto'>;

const NATIVE_SCRIPT_CHECK: Record<string, RegExp> = {
  'te-IN': /[\u0C00-\u0C7F]/,
  'hi-IN': /[\u0900-\u097F]/,
  'ta-IN': /[\u0B80-\u0BFF]/,
  'kn-IN': /[\u0C80-\u0CFF]/,
  'mr-IN': /[\u0900-\u097F]/,
};

interface LangPack {
  items: Array<[RegExp, string]>;
  names: Array<[RegExp, string]>;
  idioms: {
    halfKilo: string;
    quarterKilo: string;
    threeQuarterKilo: string;
    oneKilo: string;
  };
  units: {
    grams: string;
    kilos: string;
    kilo: string;
    packets: string;
    packet: string;
    rupees: string;
  };
  payment: {
    cash: string;
    upi: string;
  };
}

const LANG_PACKS: Record<Exclude<ConcreteOutputLang, 'en-IN'>, LangPack> = {
  'te-IN': {
    items: [
      [/\bwheat flour\s*\(atta\)/gi, 'గోధుమ పిండి'],
      [/\bwheat flour\b/gi, 'గోధుమ పిండి'],
      [/\batta\b/gi, 'గోధుమ పిండి'],
      [/\bsunflower oil\b/gi, 'సన్‌ఫ్లవర్ నూనె'],
      [/\bcooking oil\b/gi, 'వంట నూనె'],
      [/\boil\b/gi, 'నూనె'],
      [/\btoor dal\b/gi, 'కందిపప్పు'],
      [/\bsugar\b/gi, 'పంచదార'],
      [/\bgroundnuts?\b/gi, 'పల్లీలు'],
      [/\bjaggery\b/gi, 'బెల్లం'],
      [/\bsalt\b/gi, 'ఉప్పు'],
      [/\bbrown rice\b/gi, 'బ్రౌన్ రైస్'],
      [/\brice\b/gi, 'బియ్యం'],
      [/\bragi flour\b/gi, 'రాగి పిండి'],
      [/\bcardamom\b/gi, 'ఏలకులు'],
      [/\bmilk van\b/gi, 'పాల వ్యాన్'],
      [/\bmandi auto\b/gi, 'మండి ఆటో'],
    ],
    names: [
      [/\bLakshmi Devi\b/gi, 'లక్ష్మి దేవి'],
      [/\bLakshmi\b/gi, 'లక్ష్మి'],
      [/\bRamesh\b/gi, 'రమేష్'],
      [/\bSuresh Rao\b/gi, 'సురేష్ రావు'],
      [/\bSuresh\b/gi, 'సురేష్'],
      [/\bAnitha Reddy\b/gi, 'అనిత రెడ్డి'],
      [/\bAnitha\b/gi, 'అనిత'],
      [/\bVenkat Reddy\b/gi, 'వెంకట్ రెడ్డి'],
      [/\bVenkat\b/gi, 'వెంకట్'],
      [/\bPadma Kumari\b/gi, 'పద్మ కుమారి'],
      [/\bPadma\b/gi, 'పద్మ'],
      [/\bRavi\b/gi, 'రవి'],
      [/\bKiran\b/gi, 'కిరణ్'],
      [/\bSrinivas\b/gi, 'శ్రీనివాస్'],
    ],
    idioms: {
      halfKilo: 'అర కిలో',
      quarterKilo: 'పావు కిలో',
      threeQuarterKilo: 'ముప్పావు కిలో',
      oneKilo: 'ఒక కిలో',
    },
    units: {
      grams: 'గ్రాములు',
      kilos: 'కిలోలు',
      kilo: 'కిలో',
      packets: 'ప్యాకెట్లు',
      packet: 'ప్యాకెట్',
      rupees: 'రూపాయలు',
    },
    payment: {
      cash: 'నగదు',
      upi: 'యూపీఐ',
    },
  },
  'hi-IN': {
    items: [
      [/\bwheat flour\s*\(atta\)/gi, 'आटा'],
      [/\bwheat flour\b/gi, 'आटा'],
      [/\batta\b/gi, 'आटा'],
      [/\bsunflower oil\b/gi, 'सनफ्लावर तेल'],
      [/\bcooking oil\b/gi, 'खाने का तेल'],
      [/\boil\b/gi, 'तेल'],
      [/\btoor dal\b/gi, 'तूर दाल'],
      [/\bsugar\b/gi, 'चीनी'],
      [/\bgroundnuts?\b/gi, 'मूंगफली'],
      [/\bjaggery\b/gi, 'गुड़'],
      [/\bsalt\b/gi, 'नमक'],
      [/\bbrown rice\b/gi, 'ब्राउन चावल'],
      [/\brice\b/gi, 'चावल'],
      [/\bragi flour\b/gi, 'रागी आटा'],
      [/\bcardamom\b/gi, 'इलायची'],
      [/\bmilk van\b/gi, 'दूध वैन'],
      [/\bmandi auto\b/gi, 'मंडी ऑटो'],
    ],
    names: [
      [/\bLakshmi Devi\b/gi, 'लक्ष्मी देवी'],
      [/\bLakshmi\b/gi, 'लक्ष्मी'],
      [/\bRamesh\b/gi, 'रमेश'],
      [/\bSuresh Rao\b/gi, 'सुरेश राव'],
      [/\bSuresh\b/gi, 'सुरेश'],
      [/\bAnitha Reddy\b/gi, 'अनीता रेड्डी'],
      [/\bAnitha\b/gi, 'अनीता'],
      [/\bVenkat Reddy\b/gi, 'वेंकट रेड्डी'],
      [/\bVenkat\b/gi, 'वेंकट'],
      [/\bPadma Kumari\b/gi, 'पद्मा कुमारी'],
      [/\bPadma\b/gi, 'पद्मा'],
      [/\bRavi\b/gi, 'रवि'],
      [/\bKiran\b/gi, 'किरण'],
    ],
    idioms: {
      halfKilo: 'आधा किलो',
      quarterKilo: 'पाव किलो',
      threeQuarterKilo: 'तीन पाव',
      oneKilo: 'एक किलो',
    },
    units: {
      grams: 'ग्राम',
      kilos: 'किलो',
      kilo: 'किलो',
      packets: 'पैकेट',
      packet: 'पैकेट',
      rupees: 'रुपये',
    },
    payment: {
      cash: 'कैश',
      upi: 'यूपीआई',
    },
  },
  'ta-IN': {
    items: [
      [/\bwheat flour\s*\(atta\)/gi, 'கோதுமை மாவு'],
      [/\bwheat flour\b/gi, 'கோதுமை மாவு'],
      [/\batta\b/gi, 'கோதுமை மாவு'],
      [/\bsunflower oil\b/gi, 'சன்ஃபிளவர் எண்ணெய்'],
      [/\bcooking oil\b/gi, 'சமையல் எண்ணெய்'],
      [/\boil\b/gi, 'எண்ணெய்'],
      [/\btoor dal\b/gi, 'துவரம் பருப்பு'],
      [/\bsugar\b/gi, 'சர்க்கரை'],
      [/\bgroundnuts?\b/gi, 'வேர்க்கடலை'],
      [/\bjaggery\b/gi, 'வெல்லம்'],
      [/\bsalt\b/gi, 'உப்பு'],
      [/\bbrown rice\b/gi, 'பிரவுன் அரிசி'],
      [/\brice\b/gi, 'அரிசி'],
      [/\bragi flour\b/gi, 'ராகி மாவு'],
      [/\bcardamom\b/gi, 'ஏலக்காய்'],
    ],
    names: [
      [/\bLakshmi Devi\b/gi, 'லட்சுமி தேவி'],
      [/\bLakshmi\b/gi, 'லட்சுமி'],
      [/\bRamesh\b/gi, 'ரமேஷ்'],
      [/\bSuresh Rao\b/gi, 'சுரேஷ் ராவ்'],
      [/\bSuresh\b/gi, 'சுரேஷ்'],
      [/\bAnitha Reddy\b/gi, 'அனிதா ரெட்டி'],
      [/\bAnitha\b/gi, 'அனிதா'],
      [/\bVenkat Reddy\b/gi, 'வெங்கட் ரெட்டி'],
      [/\bVenkat\b/gi, 'வெங்கட்'],
      [/\bPadma Kumari\b/gi, 'பத்மா குமாரி'],
      [/\bPadma\b/gi, 'பத்மா'],
    ],
    idioms: {
      halfKilo: 'அரை கிலோ',
      quarterKilo: 'கால் கிலோ',
      threeQuarterKilo: 'முக்கால் கிலோ',
      oneKilo: 'ஒரு கிலோ',
    },
    units: {
      grams: 'கிராம்',
      kilos: 'கிலோ',
      kilo: 'கிலோ',
      packets: 'பாக்கெட்',
      packet: 'பாக்கெட்',
      rupees: 'ரூபாய்',
    },
    payment: {
      cash: 'கேஷ்',
      upi: 'யூபிஐ',
    },
  },
  'kn-IN': {
    items: [
      [/\bwheat flour\s*\(atta\)/gi, 'ಗೋಧಿ ಹಿಟ್ಟು'],
      [/\bwheat flour\b/gi, 'ಗೋಧಿ ಹಿಟ್ಟು'],
      [/\batta\b/gi, 'ಗೋಧಿ ಹಿಟ್ಟು'],
      [/\bsunflower oil\b/gi, 'ಸನ್‌ಫ್ಲವರ್ ಎಣ್ಣೆ'],
      [/\bcooking oil\b/gi, 'ಅಡುಗೆ ಎಣ್ಣೆ'],
      [/\boil\b/gi, 'ಎಣ್ಣೆ'],
      [/\btoor dal\b/gi, 'ತೊಗರಿ ಬೇಳೆ'],
      [/\bsugar\b/gi, 'ಸಕ್ಕರೆ'],
      [/\bgroundnuts?\b/gi, 'ಶೇಂಗಾ'],
      [/\bjaggery\b/gi, 'ಬೆಲ್ಲ'],
      [/\bsalt\b/gi, 'ಉಪ್ಪು'],
      [/\bbrown rice\b/gi, 'ಬ್ರೌನ್ ಅಕ್ಕಿ'],
      [/\brice\b/gi, 'ಅಕ್ಕಿ'],
      [/\bragi flour\b/gi, 'ರಾಗಿ ಹಿಟ್ಟು'],
      [/\bcardamom\b/gi, 'ಏಲಕ್ಕಿ'],
    ],
    names: [
      [/\bLakshmi Devi\b/gi, 'ಲಕ್ಷ್ಮಿ ದೇವಿ'],
      [/\bLakshmi\b/gi, 'ಲಕ್ಷ್ಮಿ'],
      [/\bRamesh\b/gi, 'ರಮೇಶ್'],
      [/\bSuresh Rao\b/gi, 'ಸುರೇಶ್ ರಾವ್'],
      [/\bSuresh\b/gi, 'ಸುರೇಶ್'],
      [/\bAnitha Reddy\b/gi, 'ಅನಿತಾ ರೆಡ್ಡಿ'],
      [/\bAnitha\b/gi, 'ಅನಿತಾ'],
      [/\bVenkat Reddy\b/gi, 'ವೆಂಕಟ್ ರೆಡ್ಡಿ'],
      [/\bVenkat\b/gi, 'ವೆಂಕಟ್'],
      [/\bPadma Kumari\b/gi, 'ಪದ್ಮಾ ಕುಮಾರಿ'],
      [/\bPadma\b/gi, 'ಪದ್ಮಾ'],
    ],
    idioms: {
      halfKilo: 'ಅರ್ಧ ಕಿಲೋ',
      quarterKilo: 'ಕಾಲು ಕಿಲೋ',
      threeQuarterKilo: 'ಮುಕ್ಕಾಲು ಕಿಲೋ',
      oneKilo: 'ಒಂದು ಕಿಲೋ',
    },
    units: {
      grams: 'ಗ್ರಾಂ',
      kilos: 'ಕಿಲೋ',
      kilo: 'ಕಿಲೋ',
      packets: 'ಪ್ಯಾಕೆಟ್',
      packet: 'ಪ್ಯಾಕೆಟ್',
      rupees: 'ರೂಪಾಯಿ',
    },
    payment: {
      cash: 'ಕ್ಯಾಶ್',
      upi: 'ಯುಪಿಐ',
    },
  },
  'mr-IN': {
    items: [
      [/\bwheat flour\s*\(atta\)/gi, 'गव्हाचं पीठ'],
      [/\bwheat flour\b/gi, 'गव्हाचं पीठ'],
      [/\batta\b/gi, 'गव्हाचं पीठ'],
      [/\bsunflower oil\b/gi, 'सनफ्लॉवर तेल'],
      [/\bcooking oil\b/gi, 'स्वयंपाकाचं तेल'],
      [/\boil\b/gi, 'तेल'],
      [/\btoor dal\b/gi, 'तूर डाळ'],
      [/\bsugar\b/gi, 'साखर'],
      [/\bgroundnuts?\b/gi, 'शेंगदाणे'],
      [/\bjaggery\b/gi, 'गूळ'],
      [/\bsalt\b/gi, 'मीठ'],
      [/\bbrown rice\b/gi, 'ब्राऊन तांदूळ'],
      [/\brice\b/gi, 'तांदूळ'],
      [/\bragi flour\b/gi, 'नाचणी पीठ'],
      [/\bcardamom\b/gi, 'वेलदोडे'],
    ],
    names: [
      [/\bLakshmi Devi\b/gi, 'लक्ष्मी देवी'],
      [/\bLakshmi\b/gi, 'लक्ष्मी'],
      [/\bRamesh\b/gi, 'रमेश'],
      [/\bSuresh Rao\b/gi, 'सुरेश राव'],
      [/\bSuresh\b/gi, 'सुरेश'],
      [/\bAnitha Reddy\b/gi, 'अनिता रेड्डी'],
      [/\bAnitha\b/gi, 'अनिता'],
      [/\bVenkat Reddy\b/gi, 'व्यंकट रेड्डी'],
      [/\bVenkat\b/gi, 'व्यंकट'],
      [/\bPadma Kumari\b/gi, 'पद्मा कुमारी'],
      [/\bPadma\b/gi, 'पद्मा'],
    ],
    idioms: {
      halfKilo: 'अर्धा किलो',
      quarterKilo: 'पाव किलो',
      threeQuarterKilo: 'पाऊण किलो',
      oneKilo: 'एक किलो',
    },
    units: {
      grams: 'ग्रॅम',
      kilos: 'किलो',
      kilo: 'किलो',
      packets: 'पॅकेट',
      packet: 'पॅकेट',
      rupees: 'रुपये',
    },
    payment: {
      cash: 'रोख',
      upi: 'यूपीआय',
    },
  },
};

export function localizePersonName(
  name: string,
  targetLang: ConcreteOutputLang
): string {
  if (targetLang === 'en-IN') return name;
  const pack = LANG_PACKS[targetLang];
  let out = name;
  for (const [pattern, replacement] of pack.names) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

export function localizeItemPhrase(
  phrase: string,
  targetLang: ConcreteOutputLang
): string {
  if (targetLang === 'en-IN') return phrase;
  const pack = LANG_PACKS[targetLang];
  let out = phrase;

  for (const [pattern, replacement] of pack.items) {
    out = out.replace(pattern, replacement);
  }
  for (const [pattern, replacement] of pack.names) {
    out = out.replace(pattern, replacement);
  }

  // Convert common Indian counter weights into natural everyday spoken idioms first
  out = out
    .replace(/\b(?:500\s*g|500\s*grams?|0\.5\s*kg|0\.5\s*kilos?)\b/gi, pack.idioms.halfKilo)
    .replace(/\b(?:250\s*g|250\s*grams?|0\.25\s*kg|0\.25\s*kilos?)\b/gi, pack.idioms.quarterKilo)
    .replace(
      /\b(?:750\s*g|750\s*grams?|0\.75\s*kg|0\.75\s*kilos?)\b/gi,
      pack.idioms.threeQuarterKilo
    )
    .replace(/\b1\s*(?:kg|kilo)\b/gi, pack.idioms.oneKilo);

  out = out
    .replace(/(\d+(?:\.\d+)?)\s*g\b/gi, `$1 ${pack.units.grams}`)
    .replace(/(\d+(?:\.\d+)?)\s*grams?\b/gi, `$1 ${pack.units.grams}`)
    .replace(/(\d+(?:\.\d+)?)\s*(?:kg|kilos)\b/gi, `$1 ${pack.units.kilos}`)
    .replace(/(\d+(?:\.\d+)?)\s*kilo\b/gi, `$1 ${pack.units.kilo}`)
    .replace(/(\d+(?:\.\d+)?)\s*packets\b/gi, `$1 ${pack.units.packets}`)
    .replace(/(\d+(?:\.\d+)?)\s*packet\b/gi, `$1 ${pack.units.packet}`)
    .replace(/\bpackets\b/gi, pack.units.packets)
    .replace(/\bpacket\b/gi, pack.units.packet)
    .replace(/\bkilos\b/gi, pack.units.kilos)
    .replace(/\bkilo\b/gi, pack.units.kilo)
    .replace(/\bgrams?\b/gi, pack.units.grams)
    .replace(/\brupees\b/gi, pack.units.rupees);

  return out;
}

function translateSingleSentence(
  sentence: string,
  lang: Exclude<ConcreteOutputLang, 'en-IN'>,
  voiceGender: VoiceGender = 'female'
): string {
  const s = sentence.trim();
  if (!s) return '';

  const scriptRegex = NATIVE_SCRIPT_CHECK[lang];
  // If already in the target native script with no English boilerplate, preserve it directly
  if (
    scriptRegex.test(s) &&
    !/\b(Added|Total|Warning|Updated|Ready|Sales|Current|Confirmed|Cancelled|Bill|No|Ignored|Undid)\b/i.test(
      s
    )
  ) {
    return s;
  }

  const pack = LANG_PACKS[lang];

  // 1. Welcome / ready banner
  if (/^ManaKirana ready\b/i.test(s)) {
    const map: Record<typeof lang, string> = {
      'te-IN':
        'నమస్కారం అండీ, మనకిరాణా రెడీగా ఉంది. మైక్ ఆన్ చేసి వస్తువులు చెప్పండి, బిల్లు అయిపోయాక చెక్అవుట్ అనండి.',
      'hi-IN':
        voiceGender === 'male'
          ? 'नमस्ते जी, मनाकिराना तैयार है। माइक चालू करके सामान बोलिए, बिल पूरा होते ही चेकआउट बोल दीजिए।'
          : 'नमस्ते जी, मनाकिराना तैयार है। माइक चालू करके सामान बताइए, बिल पूरा होते ही चेकआउट कह दीजिए।',
      'ta-IN':
        'வணக்கம்ங்க, மனகிரானா ரெடியா இருக்கு. மைக் ஆன் பண்ணி பொருட்களை சொல்லுங்க, முடிஞ்சதும் செக்அவுட் சொல்லுங்க.',
      'kn-IN':
        'ನಮಸ್ಕಾರ, ಮನಕಿರಾಣಾ ರೆಡಿ ಇದೆ. ಮೈಕ್ ಆನ್ ಮಾಡಿ ವಸ್ತುಗಳನ್ನು ಹೇಳಿ, ಬಿಲ್ ಮುಗಿದ ಮೇಲೆ ಚೆಕ್‌ಔಟ್ ಅಂತ ಹೇಳಿ.',
      'mr-IN':
        'नमस्कार, मनाकिराणा तयार आहे. माईक सुरू करून वस्तू सांगा, बिल झाल्यावर चेकआउट म्हणा.',
    };
    return map[lang];
  }

  // 2. Ready for next customer
  if (/^Ready for next customer\.?$/i.test(s)) {
    const map: Record<typeof lang, string> = {
      'te-IN': 'తర్వాత కస్టమర్ కి రెడీగా ఉన్నామండీ.',
      'hi-IN': 'अगले ग्राहक के लिए तैयार हैं जी।',
      'ta-IN': 'அடுத்த கஸ்டமருக்கு ரெடியா இருக்கோம்ங்க.',
      'kn-IN': 'ಮುಂದಿನ ಗ್ರಾಹಕರಿಗೆ ರೆಡಿ ಇದ್ದೀವಿ.',
      'mr-IN': 'पुढच्या ग्राहकासाठी तयार आहोत.',
    };
    return map[lang];
  }

  // 2b. Ready for next item / command
  if (/^Ready for next (item|command)\.?$/i.test(s)) {
    const isItem = /item/i.test(s);
    const map: Record<typeof lang, string> = {
      'te-IN': isItem ? 'తర్వాత వస్తువు చెప్పండి అండీ.' : 'తర్వాత ఆదేశం చెప్పండి అండీ.',
      'hi-IN': isItem ? 'अगला सामान बताइए जी।' : 'अगला आदेश बताइए जी।',
      'ta-IN': isItem ? 'அடுத்த பொருளைச் சொல்லுங்க.' : 'அடுத்ததைச் சொல்லுங்க.',
      'kn-IN': isItem ? 'ಮುಂದಿನ ವಸ್ತು ಹೇಳಿ.' : 'ಮುಂದಿನದು ಹೇಳಿ.',
      'mr-IN': isItem ? 'पुढची वस्तू सांगा.' : 'पुढचं सांगा.',
    };
    return map[lang];
  }

  // 3. Added <items> to bill
  let m = s.match(/^Added (.+?) to bill\.?$/i);
  if (m) {
    const items = localizeItemPhrase(m[1], lang);
    const map: Record<typeof lang, string> = {
      'te-IN': `${items} బిల్లులో వేసేశానండీ.`,
      'hi-IN': `${items} बिल में जोड़ दिया है जी।`,
      'ta-IN': `${items} பில்லில் சேர்த்துட்டேங்க.`,
      'kn-IN': `${items} ಬಿಲ್‌ಗೆ ಸೇರಿಸಿದ್ದೀನಿ.`,
      'mr-IN': `${items} बिलात जोडलं आहे.`,
    };
    return map[lang];
  }

  // 4. Added <items> (first sentence of bill_items reply)
  m = s.match(/^Added (.+?)\.?$/i);
  if (m && !/at\s+\d+\s+rupees/i.test(m[1])) {
    const items = localizeItemPhrase(m[1], lang);
    const map: Record<typeof lang, string> = {
      'te-IN': `${items} బిల్లులో వేసేశానండీ.`,
      'hi-IN': `${items} बिल में जोड़ दिया है जी।`,
      'ta-IN': `${items} பில்லில் சேர்த்துட்டேங்க.`,
      'kn-IN': `${items} ಬಿಲ್‌ಗೆ ಸೇರಿಸಿದ್ದೀನಿ.`,
      'mr-IN': `${items} बिलात जोडलं आहे.`,
    };
    return map[lang];
  }

  // 5. Current bill total is <N> rupees
  m = s.match(/^Current bill total is ([\d,]+) rupees\.?$/i);
  if (m) {
    const amt = m[1];
    const map: Record<typeof lang, string> = {
      'te-IN': `ఇప్పటివరకు మొత్తం బిల్లు ${amt} రూపాయలు అయ్యిందండీ.`,
      'hi-IN': `अभी तक कुल बिल ${amt} रुपये हो गया है जी।`,
      'ta-IN': `இப்போ வரைக்கும் மொத்தம் ${amt} ரூபாய் ஆச்சுங்க.`,
      'kn-IN': `ಇಲ್ಲಿಯವರೆಗೆ ಒಟ್ಟು ಬಿಲ್ ${amt} ರೂಪಾಯಿ ಆಗಿದೆ.`,
      'mr-IN': `आत्तापर्यंत एकूण बिल ${amt} रुपये झालं आहे.`,
    };
    return map[lang];
  }

  // 6. Total <N> rupees added to <Name> account
  m = s.match(/^Total ([\d,]+) rupees added to (.+?) account\.?$/i);
  if (m) {
    const amt = m[1];
    const cust = localizePersonName(m[2], lang);
    const map: Record<typeof lang, string> = {
      'te-IN': `మొత్తం ${amt} రూపాయలు ${cust} గారి ఖాతాలో రాసేశానండీ.`,
      'hi-IN': `कुल ${amt} रुपये ${cust} जी के खाते में लिख दिया है।`,
      'ta-IN': `மொத்தம் ${amt} ரூபாய் ${cust} கணக்குல எழுதிட்டேங்க.`,
      'kn-IN': `ಒಟ್ಟು ${amt} ರೂಪಾಯಿ ${cust} ಅವರ ಖಾತೆಗೆ ಬರೆದಿದ್ದೀನಿ.`,
      'mr-IN': `एकूण ${amt} रुपये ${cust} यांच्या खात्यात लिहिलं आहे.`,
    };
    return map[lang];
  }

  // 7. Total <N> rupees received via CASH/UPI
  m = s.match(/^Total ([\d,]+) rupees received via (CASH|UPI|UDHAAR)\.?$/i);
  if (m) {
    const amt = m[1];
    const methodKey = m[2].toLowerCase() === 'upi' ? 'upi' : 'cash';
    const methodWord = pack.payment[methodKey];
    const map: Record<typeof lang, string> = {
      'te-IN': `మొత్తం ${amt} రూపాయలు ${methodWord} లో వచ్చేసాయండీ.`,
      'hi-IN': `कुल ${amt} रुपये ${methodWord} में मिल गए हैं जी।`,
      'ta-IN': `மொத்தம் ${amt} ரூபாய் ${methodWord}ல வந்துடுச்சுங்க.`,
      'kn-IN': `ಒಟ್ಟು ${amt} ರೂಪಾಯಿ ${methodWord} ಮೂಲಕ ಬಂದಿದೆ.`,
      'mr-IN': `एकूण ${amt} रुपये ${methodWord} मध्ये जमा झाले आहेत.`,
    };
    return map[lang];
  }

  // 8. Low-stock warning
  m = s.match(
    /^Warning:\s*(.+?)\s+only\s+([\d.]+)\s+(\w+)\s+left[—\-–]+added to wholesale refill list\.?$/i
  );
  if (m) {
    const item = localizeItemPhrase(m[1], lang);
    const qty = localizeItemPhrase(`${m[2]} ${m[3]}`, lang);
    const map: Record<typeof lang, string> = {
      'te-IN': `ఒక్క నిమిషం అండీ, ${item} ఇంకా ${qty} మాత్రమే మిగిలింది — హోల్‌సేల్ లిస్ట్‌లో రాసి పెట్టేశాను.`,
      'hi-IN': `ध्यान दीजिए जी, ${item} अब सिर्फ ${qty} बचा है — होलसेल लिस्ट में लिख दिया है।`,
      'ta-IN': `கொஞ்சம் பாருங்க, ${item} இன்னும் ${qty} தான் மிச்சம் இருக்கு — ஹோல்சேல் லிஸ்ட்ல எழுதி வெச்சுட்டேன்.`,
      'kn-IN': `ಒಂದು ಮಾತು, ${item} ಇನ್ನೂ ${qty} ಮಾತ್ರ ಉಳಿದಿದೆ — ಹೋಲ್‌ಸೇಲ್ ಲಿಸ್ಟ್‌ನಲ್ಲಿ ಬರೆದಿಟ್ಟಿದ್ದೀನಿ.`,
      'mr-IN': `लक्ष द्या, ${item} आता फक्त ${qty} शिल्लक आहे — होलसेल यादीत लिहून ठेवलं आहे.`,
    };
    return map[lang];
  }

  // 9. Drum stock-in update
  m = s.match(
    /^(.+?)\s+drum updated to\s+([\d.]+)\s+(\w+),\s*wholesale\s*([\d.]*),\s*selling\s*([\d.]*)\s*rupees per\s+(\w+)\.?$/i
  );
  if (m) {
    const item = localizeItemPhrase(m[1], lang);
    const qty = localizeItemPhrase(`${m[2]} ${m[3]}`, lang);
    const wholesale = m[4];
    const selling = m[5];
    const unit = localizeItemPhrase(m[6], lang);
    const map: Record<typeof lang, string> = {
      'te-IN': `${item} డ్రమ్ ${qty}కి అప్‌డేట్ చేశానండీ. హోల్‌సేల్ ${wholesale} రూపాయలు, అమ్మకం రేటు ${unit}కి ${selling} రూపాయలు పెట్టాను.`,
      'hi-IN': `${item} का ड्रम ${qty} पर अपडेट कर दिया है जी। होलसेल ${wholesale} रुपये और बिक्री भाव ${selling} रुपये प्रति ${unit} सेट कर दिया है।`,
      'ta-IN': `${item} டிரம் ${qty}க்கு அப்டேட் பண்ணிட்டேங்க. மொத்த விலை ${wholesale} ரூபாய், விற்பனை விலை ${unit}க்கு ${selling} ரூபாய்.`,
      'kn-IN': `${item} ಡ್ರಮ್ ${qty} ಗೆ ಅಪ್‌ಡೇಟ್ ಮಾಡಿದ್ದೀನಿ. ಹೋಲ್‌ಸೇಲ್ ${wholesale} ರೂಪಾಯಿ, ಮಾರಾಟ ದರ ಪ್ರತಿ ${unit}ಗೆ ${selling} ರೂಪಾಯಿ.`,
      'mr-IN': `${item} चा ड्रम ${qty} वर अपडेट केला आहे. होलसेल ${wholesale} रुपये आणि विक्री दर प्रति ${unit} ${selling} रुपये ठेवला आहे.`,
    };
    return map[lang];
  }

  // 10. Drum quick refill
  m = s.match(/^(.+?)\s+drum refilled to\s+([\d.]+)\s+(\w+)\.?$/i);
  if (m) {
    const item = localizeItemPhrase(m[1], lang);
    const qty = localizeItemPhrase(`${m[2]} ${m[3]}`, lang);
    const map: Record<typeof lang, string> = {
      'te-IN': `${item} డ్రమ్ ${qty}కి ఫుల్ గా నింపేశానండీ.`,
      'hi-IN': `${item} का ड्रम ${qty} तक पूरा भर दिया है जी।`,
      'ta-IN': `${item} டிரம் ${qty}க்கு முழுசா நிரப்பிட்டேங்க.`,
      'kn-IN': `${item} ಡ್ರಮ್ ${qty} ಗೆ ಪೂರ್ತಿ ತುಂಬಿಸಿದ್ದೀನಿ.`,
      'mr-IN': `${item} चा ड्रम ${qty} पर्यंत पूर्ण भरला आहे.`,
    };
    return map[lang];
  }

  // 11. Edit selling rate
  m = s.match(/^Updated\s+(.+?)\s+selling rate to\s+([\d.]+)\s+rupees\.?$/i);
  if (m) {
    const item = localizeItemPhrase(m[1], lang);
    const price = m[2];
    const map: Record<typeof lang, string> = {
      'te-IN': `${item} అమ్మకం రేటు ${price} రూపాయలకు మార్చేశానండీ.`,
      'hi-IN': `${item} का बिक्री भाव ${price} रुपये कर दिया है जी।`,
      'ta-IN': `${item} விற்பனை விலையை ${price} ரூபாயா மாத்திட்டேங்க.`,
      'kn-IN': `${item} ಮಾರಾಟ ದರವನ್ನು ${price} ರೂಪಾಯಿಗೆ ಬದಲಾಯಿಸಿದ್ದೀನಿ.`,
      'mr-IN': `${item} चा विक्री दर ${price} रुपये केला आहे.`,
    };
    return map[lang];
  }

  // 12. Add new catalog item
  m = s.match(/^Added\s+(.+?),\s+([\d.]+)\s+(\w+)\s+at\s+([\d.]+)\s+rupees per\s+(\w+)\.?$/i);
  if (m) {
    const item = localizeItemPhrase(m[1], lang);
    const qty = localizeItemPhrase(`${m[2]} ${m[3]}`, lang);
    const price = m[4];
    const unit = localizeItemPhrase(m[5], lang);
    const map: Record<typeof lang, string> = {
      'te-IN': `${item} కొత్తగా ${qty}, ${unit}కి ${price} రూపాయల చొప్పున చేర్చేశానండీ.`,
      'hi-IN': `नया सामान ${item}, ${qty}, ${price} रुपये प्रति ${unit} के भाव से जोड़ दिया है जी।`,
      'ta-IN': `புது பொருள் ${item}, ${qty}, ${unit}க்கு ${price} ரூபாய்க்கு சேர்த்துட்டேங்க.`,
      'kn-IN': `ಹೊಸ ವಸ್ತು ${item}, ${qty}, ಪ್ರತಿ ${unit}ಗೆ ${price} ರೂಪಾಯಿಗೆ ಸೇರಿಸಿದ್ದೀನಿ.`,
      'mr-IN': `नवीन वस्तू ${item}, ${qty}, प्रति ${unit} ${price} रुपये दराने जोडली आहे.`,
    };
    return map[lang];
  }

  // 12b. Updated <item> to <qty> <unit> at <price> rupees
  m = s.match(/^Updated\s+(.+?)\s+to\s+([\d.]+)\s+(\w+)\s+at\s+([\d.]+)\s+rupees\.?$/i);
  if (m) {
    const item = localizeItemPhrase(m[1], lang);
    const qty = localizeItemPhrase(`${m[2]} ${m[3]}`, lang);
    const price = m[4];
    const map: Record<typeof lang, string> = {
      'te-IN': `${item} స్టాక్ ${qty}కి, రేటు ${price} రూపాయలకు మార్చేశానండీ.`,
      'hi-IN': `${item} को ${qty} और भाव ${price} रुपये पर अपडेट कर दिया है जी।`,
      'ta-IN': `${item} ${qty}க்கு, விலை ${price} ரூபாயா மாத்திட்டேங்க.`,
      'kn-IN': `${item} ಅನ್ನು ${qty} ಗೆ ಮತ್ತು ಬೆಲೆ ${price} ರೂಪಾಯಿಗೆ ಅಪ್‌ಡೇಟ್ ಮಾಡಿದ್ದೀನಿ.`,
      'mr-IN': `${item} बदलून ${qty} आणि दर ${price} रुपये केला आहे.`,
    };
    return map[lang];
  }

  // 13. Mid-sentence correction ("Updated sugar to 3 kilos.")
  m = s.match(/^Updated\s+(.+?)\s+to\s+(.+?)\.?$/i);
  if (m) {
    const item = localizeItemPhrase(m[1], lang);
    const qty = localizeItemPhrase(m[2], lang);
    const map: Record<typeof lang, string> = {
      'te-IN': `సరే అండీ, ${item}ను ${qty}కి మార్చేశాను.`,
      'hi-IN': `ठीक है जी, ${item} को बदलकर ${qty} कर दिया है।`,
      'ta-IN': `சரிங்க, ${item} அளவை ${qty} ஆக மாத்திட்டேன்.`,
      'kn-IN': `ಸರಿ, ${item} ಅನ್ನು ${qty} ಗೆ ಬದಲಾಯಿಸಿದ್ದೀನಿ.`,
      'mr-IN': `ठीक आहे, ${item} बदलून ${qty} केलं आहे.`,
    };
    return map[lang];
  }

  // 14. Missing customer demand
  m = s.match(/^(.+?)\s+added to supply list\.?$/i);
  if (m) {
    const item = localizeItemPhrase(m[1], lang);
    const map: Record<typeof lang, string> = {
      'te-IN': `${item} సప్లై లిస్ట్‌లో రాసి పెట్టేశానండీ.`,
      'hi-IN': `${item} सप्लाई लिस्ट में लिख दिया है जी।`,
      'ta-IN': `${item} சப்ளை லிஸ்ட்ல எழுதி வெச்சுட்டேங்க.`,
      'kn-IN': `${item} ಸಪ್ಲೈ ಲಿಸ್ಟ್‌ನಲ್ಲಿ ಬರೆದಿಟ್ಟಿದ್ದೀನಿ.`,
      'mr-IN': `${item} सप्लाय यादीत लिहून ठेवलं आहे.`,
    };
    return map[lang];
  }

  // 15. Udhaar repayment
  m = s.match(/^(.+?)\s+remaining Udhaar is\s+([\d,]+)\s+rupees\.?$/i);
  if (m) {
    const cust = localizePersonName(m[1], lang);
    const amt = m[2];
    const map: Record<typeof lang, string> = {
      'te-IN': `${cust} గారి బాకీ ఇంకా ${amt} రూపాయలు మిగిలిందండీ.`,
      'hi-IN': `${cust} जी का बाकी उधार अब ${amt} रुपये बचा है।`,
      'ta-IN': `${cust} மீதி கடன் இன்னும் ${amt} ரூபாய் இருக்குங்க.`,
      'kn-IN': `${cust} ಅವರ ಬಾಕಿ ಉಧಾರ್ ಇನ್ನೂ ${amt} ರೂಪಾಯಿ ಇದೆ.`,
      'mr-IN': `${cust} यांची शिल्लक उधारी आता ${amt} रुपये आहे.`,
    };
    return map[lang];
  }

  // 16. Profit summary
  m = s.match(
    /^Sales\s+([\d,]+)\s+rupees,\s*spends\s+([\d,]+)\s+rupees,\s*net profit\s+(-?[\d,]+)\s+rupees\.?$/i
  );
  if (m) {
    const [, sales, spends, profit] = m;
    const map: Record<typeof lang, string> = {
      'te-IN': `ఈరోజు మొత్తం అమ్మకాలు ${sales} రూపాయలు అండీ, ఖర్చులు ${spends} రూపాయలు పోగా, చేతికి మిగిలిన నికర లాభం ${profit} రూపాయలు.`,
      'hi-IN': `आज कुल बिक्री ${sales} रुपये की हुई है जी, ${spends} रुपये खर्च के बाद शुद्ध मुनाफ़ा ${profit} रुपये बचा है।`,
      'ta-IN': `இன்னைக்கு மொத்த விற்பனை ${sales} ரூபாய்ங்க, செலவு ${spends} ரூபாய் போக நிகர லாபம் ${profit} ரூபாய்.`,
      'kn-IN': `ಇವತ್ತು ಒಟ್ಟು ಮಾರಾಟ ${sales} ರೂಪಾಯಿ ಆಗಿದೆ, ಖರ್ಚು ${spends} ರೂಪಾಯಿ ಕಳೆದು ನಿವ್ವಳ ಲಾಭ ${profit} ರೂಪಾಯಿ.`,
      'mr-IN': `आज एकूण विक्री ${sales} रुपये झाली आहे, खर्च ${spends} रुपये वजा जाता निव्वळ नफा ${profit} रुपये आहे.`,
    };
    return map[lang];
  }

  // 17. Top profit item
  m = s.match(/^Top profit item:\s*(.+?)\s+at\s+([\d,]+)\s+rupees\.?$/i);
  if (m) {
    const item = localizeItemPhrase(m[1], lang);
    const amt = m[2];
    const map: Record<typeof lang, string> = {
      'te-IN': `ఈరోజు ఎక్కువ లాభం తెచ్చింది ${item}, ${amt} రూపాయలు అండీ.`,
      'hi-IN': `आज सबसे ज्यादा मुनाफ़ा ${item} से हुआ है, ${amt} रुपये।`,
      'ta-IN': `இன்னைக்கு அதிக லாபம் தந்தது ${item}, ${amt} ரூபாய்ங்க.`,
      'kn-IN': `ಇವತ್ತು ಅತಿ ಹೆಚ್ಚು ಲಾಭ ತಂದಿದ್ದು ${item}, ${amt} ರೂಪಾಯಿ.`,
      'mr-IN': `आज सर्वात जास्त नफा ${item} मधून मिळाला, ${amt} रुपये.`,
    };
    return map[lang];
  }

  // 18. Logged spends
  m = s.match(/^Logged\s+([\d,]+)\s+rupees spend\.?$/i);
  if (m) {
    const amt = m[1];
    const map: Record<typeof lang, string> = {
      'te-IN': `${amt} రూపాయల ఖర్చు రాసేశానండీ.`,
      'hi-IN': `${amt} रुपये का खर्च लिख दिया है जी।`,
      'ta-IN': `${amt} ரூபாய் செலவை எழுதிட்டேங்க.`,
      'kn-IN': `${amt} ರೂಪಾಯಿ ಖರ್ಚು ಬರೆದಿಟ್ಟಿದ್ದೀನಿ.`,
      'mr-IN': `${amt} रुपये खर्च लिहून ठेवला आहे.`,
    };
    return map[lang];
  }

  m = s.match(/^Today's net profit is\s+(-?[\d,]+)\s+rupees\.?$/i);
  if (m) {
    const amt = m[1];
    const map: Record<typeof lang, string> = {
      'te-IN': `ఈరోజు నికర లాభం ${amt} రూపాయలు అండీ.`,
      'hi-IN': `आज का शुद्ध मुनाफ़ा ${amt} रुपये है जी।`,
      'ta-IN': `இன்றைய நிகர லாபம் ${amt} ரூபாய்ங்க.`,
      'kn-IN': `ಇವತ್ತಿನ ನಿವ್ವಳ ಲಾಭ ${amt} ರೂಪಾಯಿ.`,
      'mr-IN': `आजचा निव्वळ नफा ${amt} रुपये आहे.`,
    };
    return map[lang];
  }

  // 19. Disambiguation prompt (with optional low voice clarity prefix)
  m = s.match(
    /^(?:Low voice clarity \(\d+%\)\.\s*)?Did you mean (.+?) or (.+?)\?\s*Say yes for (.+?)\.?$/i
  );
  if (m) {
    const optA = localizeItemPhrase(m[1], lang);
    const optB = localizeItemPhrase(m[2], lang);
    const primary = localizeItemPhrase(m[3], lang);
    const map: Record<typeof lang, string> = {
      'te-IN': `ఒక్కసారి చెప్పండి అండీ, మీరు ${optA} అన్నారా లేక ${optB} అన్నారా? ${primary} అయితే అవును అనండి.`,
      'hi-IN': `ज़रा बताइए जी, आपने ${optA} कहा या ${optB}? ${primary} के लिए हाँ बोल दीजिए।`,
      'ta-IN': `ஒரு நிமிஷம்ங்க, நீங்க ${optA} சொன்னீங்களா இல்ல ${optB} சொன்னீங்களா? ${primary}ன்னா ஆமாம் சொல்லுங்க.`,
      'kn-IN': `ಒಂದು ನಿಮಿಷ, ನೀವು ${optA} ಹೇಳಿದಿರಾ ಅಥವಾ ${optB} ಹೇಳಿದಿರಾ? ${primary} ಆದರೆ ಹೌದು ಅಂತ ಹೇಳಿ.`,
      'mr-IN': `जरा सांगा, तुम्हाला ${optA} हवं आहे की ${optB}? ${primary} साठी हो म्हणा.`,
    };
    return map[lang];
  }

  // 20. Confirmed / Cancelled / Cleared / No items / Noise / Undo / No pending
  if (/^Confirmed\.?$/i.test(s)) {
    const map: Record<typeof lang, string> = {
      'te-IN': 'సరే అండీ, కన్ఫర్మ్ చేశాను.',
      'hi-IN': 'ठीक है जी, पक्का कर दिया।',
      'ta-IN': 'சரிங்க, கன்ஃபார்ம் பண்ணிட்டேன்.',
      'kn-IN': 'ಸರಿ, ಕನ್ಫರ್ಮ್ ಮಾಡಿದ್ದೀನಿ.',
      'mr-IN': 'ठीक आहे, कन्फर्म केलं.',
    };
    return map[lang];
  }

  if (/^Cancelled\.?$/i.test(s)) {
    const map: Record<typeof lang, string> = {
      'te-IN': 'సరే అండీ, క్యాన్సిల్ చేశాను.',
      'hi-IN': 'ठीक है जी, रद्द कर दिया।',
      'ta-IN': 'சரிங்க, கேன்சல் பண்ணிட்டேன்.',
      'kn-IN': 'ಸರಿ, ಕ್ಯಾನ್ಸಲ್ ಮಾಡಿದ್ದೀನಿ.',
      'mr-IN': 'ठीक आहे, रद्द केलं.',
    };
    return map[lang];
  }

  if (/^No pending confirmation\.?$/i.test(s)) {
    const map: Record<typeof lang, string> = {
      'te-IN': 'ఇప్పుడు కన్ఫర్మ్ చేయాల్సింది ఏమీ లేదండీ.',
      'hi-IN': 'अभी कोई पेंडिंग पुष्टि नहीं है जी।',
      'ta-IN': 'இப்போ உறுதிப்படுத்த எதுவும் இல்லைங்க.',
      'kn-IN': 'ಈಗ ಕನ್ಫರ್ಮ್ ಮಾಡುವುದು ಏನೂ ಇಲ್ಲ.',
      'mr-IN': 'सध्या काहीही कन्फर्म करायचं बाकी नाही.',
    };
    return map[lang];
  }

  if (/^Bill cleared\.?$/i.test(s)) {
    const map: Record<typeof lang, string> = {
      'te-IN': 'బిల్లు మొత్తం క్లియర్ చేశానండీ.',
      'hi-IN': 'बिल साफ़ कर दिया है जी।',
      'ta-IN': 'பில் கிளியர் பண்ணிட்டேங்க.',
      'kn-IN': 'ಬಿಲ್ ಕ್ಲಿಯರ್ ಮಾಡಿದ್ದೀನಿ.',
      'mr-IN': 'बिल साफ केलं आहे.',
    };
    return map[lang];
  }

  if (/^No items in the bill yet\b/i.test(s)) {
    const map: Record<typeof lang, string> = {
      'te-IN': 'బిల్లులో ఇంకా ఏ వస్తువు వేయలేదండీ. ముందు వస్తువు పేరు చెప్పండి.',
      'hi-IN': 'बिल में अभी कोई सामान नहीं जुड़ा है जी। पहले सामान का नाम बोलिए।',
      'ta-IN': 'பில்லில் இன்னும் எந்த பொருளும் சேர்க்கலங்க. முதல்ல பொருளைச் சொல்லுங்க.',
      'kn-IN': 'ಬಿಲ್‌ನಲ್ಲಿ ಇನ್ನೂ ಯಾವ ವಸ್ತುವೂ ಇಲ್ಲ. ಮೊದಲು ವಸ್ತುವಿನ ಹೆಸರು ಹೇಳಿ.',
      'mr-IN': 'बिलात अजून कोणतीही वस्तू नाही. आधी वस्तूचं नाव सांगा.',
    };
    return map[lang];
  }

  if (/^Ignored background chatter\b/i.test(s)) {
    const map: Record<typeof lang, string> = {
      'te-IN': 'బయటి మాటల్ని పక్కన పెట్టేశానండీ — కిరాణా వస్తువు ఏదీ వినిపించలేదు.',
      'hi-IN': 'बाहर की आवाज़ छोड़ दी जी — कोई किराना सामान नहीं सुनाई दिया।',
      'ta-IN': 'வெளி சத்தத்தை விட்டுட்டேங்க — மளிகைப் பொருள் எதுவும் கேட்கல.',
      'kn-IN': 'ಹೊರಗಿನ ಶಬ್ದ ಬಿಟ್ಟಿದ್ದೀನಿ — ಯಾವ ಕಿರಾಣಿ ವಸ್ತುವೂ ಕೇಳಿಸಲಿಲ್ಲ.',
      'mr-IN': 'बाहेरचा आवाज दुर्लक्षित केला — कोणतीही किराणा वस्तू ऐकू आली नाही.',
    };
    return map[lang];
  }

  if (/^Undid last voice action\b/i.test(s)) {
    const map: Record<typeof lang, string> = {
      'te-IN': 'చివరి ఎంట్రీని వెనక్కి తీసుకున్నానండీ.',
      'hi-IN': 'पिछली एंट्री वापस ले ली है जी।',
      'ta-IN': 'கடைசி என்ட்ரியை ரத்து பண்ணிட்டேங்க.',
      'kn-IN': 'ಕೊನೆಯ ಎಂಟ್ರಿ ವಾಪಸ್ ತೆಗೆದಿದ್ದೀನಿ.',
      'mr-IN': 'शेवटची नोंद मागे घेतली आहे.',
    };
    return map[lang];
  }

  // Fallback for item lists (e.g. "Sugar 500g, 2 sunflower oil packets, Groundnuts 167g.")
  return localizeItemPhrase(s, lang);
}

/**
 * Deterministically localizes any ManaKirana counter/billing/stock/profit spoken confirmation
 * into warm, natural, everyday local Telugu, Hindi, Tamil, Kannada, Marathi, or Indian English
 * so it sounds like a real person talking directly to the shopkeeper.
 */
export function localizeVoiceResponse(
  text: string,
  targetLang: ConcreteOutputLang,
  voiceGender: VoiceGender = 'female'
): string {
  const trimmed = text.trim();
  if (!trimmed || targetLang === 'en-IN') return trimmed;

  // Preserve full disambiguation prompt (including optional low-clarity prefix) as one unit
  const disambigMatch = trimmed.match(
    /^((?:Low voice clarity \(\d+%\)\.\s*)?Did you mean .+? Say yes for .+?\.?)$/i
  );
  if (disambigMatch) {
    return translateSingleSentence(disambigMatch[1], targetLang, voiceGender);
  }

  // Preserve full welcome banner as one unit
  if (/^ManaKirana ready\b/i.test(trimmed)) {
    return translateSingleSentence(trimmed, targetLang, voiceGender);
  }

  const sentences = trimmed
    .split(/(?<=[.!?।])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (sentences.length <= 1) {
    return translateSingleSentence(trimmed, targetLang, voiceGender);
  }

  return sentences
    .map((part) => translateSingleSentence(part, targetLang, voiceGender))
    .filter(Boolean)
    .join(' ');
}
