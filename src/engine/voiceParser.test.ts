import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_STATE } from './seedData';
import {
  addMissingDemandEntry,
  applyUdhaarRepayment,
  computeProfitSummary,
  finalizeActiveBill,
  getLowStockItems,
  processVoiceTranscript,
} from './kiranaReducer';
import { pickBestTranscriptAlternative } from './voiceParser';
import {
  resolveEffectiveOutputLang,
  selectOfflineHumanVoice,
  selectOfflineHumanVoiceDetailed,
} from './speechService';
import {
  getVoicePersonaConfig,
  hasUntranslatedLatinWords,
} from './voiceConfig';
import { localizeVoiceResponse } from './voiceLocalizer';
import { isConfiguredApiKey } from './apiKeyUtils';

test('Step 1: Stock-In updates Sugar drum to 25 kg with wholesale 41 and selling 46', () => {
  const result = processVoiceTranscript(
    INITIAL_STATE,
    'Poured 25 kg sugar in drum, wholesale 41, selling 46'
  );
  const sugar = result.state.items.find((i) => i.id === 'sugar');
  assert.ok(sugar);
  assert.equal(sugar.stockQty, 25);
  assert.equal(sugar.wholesalePrice, 41);
  assert.equal(sugar.sellingPrice, 46);
  assert.match(result.spokenResponse, /Sugar drum updated to 25 kilos, wholesale 41, selling 46/i);
});

test('Step 1: Edit Toor Dal rate to 135 and add new item Ragi flour', () => {
  const r1 = processVoiceTranscript(INITIAL_STATE, 'Edit toor dal rate to 135');
  const dal = r1.state.items.find((i) => i.id === 'toor-dal');
  assert.equal(dal?.sellingPrice, 135);

  const r2 = processVoiceTranscript(
    r1.state,
    'Add new item Ragi flour, 20 kilos at 55 rupees per kilo'
  );
  const ragi = r2.state.items.find((i) => i.name.toLowerCase() === 'ragi flour');
  assert.ok(ragi);
  assert.equal(ragi.stockQty, 20);
  assert.equal(ragi.sellingPrice, 55);
  assert.equal(ragi.unit, 'kg');
});

test('Step 2: Rush-hour billing converts ₹20 pallilu to 167g, deducts 1.5% tarugu, bills ₹319 to Ramesh Udhaar, warns low Toor Dal', () => {
  const sugarBefore = INITIAL_STATE.items.find((i) => i.id === 'sugar')!.stockQty;
  const groundnutsBefore = INITIAL_STATE.items.find((i) => i.id === 'groundnuts')!.stockQty;
  const rameshBefore = INITIAL_STATE.udhaarAccounts.find((a) => a.id === 'ramesh')!.balance;

  const res = processVoiceTranscript(
    INITIAL_STATE,
    'Ara kilo sugar, rendu oil packets, 20 rupees pallilu, add to Ramesh account, Bill done'
  );

  // Bill should reset hands-free after completion
  assert.equal(res.state.activeBill.length, 0);

  // Ramesh balance increased by exact ₹319 (23 + 276 + 20)
  const rameshAfter = res.state.udhaarAccounts.find((a) => a.id === 'ramesh')!;
  assert.equal(rameshAfter.balance - rameshBefore, 319);
  assert.equal(rameshAfter.balance, 850);

  // Sugar deducted 0.5kg + 1.5% tarugu (0.5075 kg)
  const sugarAfter = res.state.items.find((i) => i.id === 'sugar')!.stockQty;
  assert.equal(Math.round((sugarBefore - sugarAfter) * 10000) / 10000, 0.5075);

  // Groundnuts deducted 0.167kg + 1.5% tarugu (0.1695 kg)
  const groundnutsAfter = res.state.items.find((i) => i.id === 'groundnuts')!.stockQty;
  assert.ok(groundnutsBefore - groundnutsAfter > 0.167);

  // Low-stock warning for Toor Dal (3 kg left <= 15% of 25kg)
  assert.match(res.spokenResponse, /319 rupees added to Ramesh account/i);
  assert.match(res.spokenResponse, /Toor Dal only 3 kilos left/i);
  assert.match(res.spokenResponse, /Ready for next customer/i);

  const lowStock = getLowStockItems(res.state.items);
  assert.ok(lowStock.some((i) => i.id === 'toor-dal'));
});

test('Step 3: Missing customer demand (Brown Rice) & Ramesh ₹200 cash repayment -> ₹650 remaining', () => {
  // First run Step 2 so Ramesh balance is ₹850
  const afterBill = processVoiceTranscript(
    INITIAL_STATE,
    'Ara kilo sugar, rendu oil packets, 20 rupees pallilu, add to Ramesh account, Bill done'
  ).state;

  const res = processVoiceTranscript(
    afterBill,
    'Customer asked for Brown Rice, add to supply list. Ramesh paid 200 rupees cash'
  );

  assert.ok(res.state.missingDemand.some((m) => m.name.toLowerCase() === 'brown rice'));
  const ramesh = res.state.udhaarAccounts.find((a) => a.id === 'ramesh')!;
  assert.equal(ramesh.balance, 650);
  assert.match(res.spokenResponse, /Brown Rice added to supply list/i);
  assert.match(res.spokenResponse, /Ramesh remaining Udhaar is 650 rupees/i);
});

test('Step 4: Daily spends (1,450 milk van + 220 Mandi auto = 1,670) & AI Profit Briefing', () => {
  const res = processVoiceTranscript(
    INITIAL_STATE,
    "Paid 1,450 to milk van, 220 Mandi auto. Eeroju labham entha? What is today's profit?"
  );

  const summary = computeProfitSummary(res.state);
  assert.equal(summary.totalSales, 7420);
  assert.equal(summary.totalSpends, 1670);
  assert.equal(summary.netProfit, 1940);
  assert.equal(summary.topProfitItem?.id, 'toor-dal');
  assert.equal(summary.topProfitItem?.todayNetProfit, 409);
  assert.equal(summary.mostSoldItem?.id, 'sugar');
  assert.match(res.spokenResponse, /Sales 7,420 rupees, spends 1,670 rupees, net profit 1,940 rupees/i);
  assert.match(res.spokenResponse, /Top profit item: Toor Dal at 409 rupees/i);
});

test('Edge cases: Mid-sentence self-correction (vaddu), rhyming disambiguation, and noise filtering', () => {
  // 1. Mid-sentence correction
  const corr = processVoiceTranscript(
    INITIAL_STATE,
    'Rendu kg sugar—vaddu, make it moodu kg sugar'
  );
  assert.equal(corr.state.activeBill.length, 1);
  assert.equal(corr.state.activeBill[0].quantity, 3);
  assert.match(corr.spokenResponse, /Updated sugar to 3 kilos/i);

  // 2. Rhyming / low confidence disambiguation pauses stock deduction
  const disambig = processVoiceTranscript(INITIAL_STATE, '2 kilos salt', { confidence: 0.68 });
  assert.equal(disambig.state.lastVoiceStatus, 'disambiguate');
  assert.ok(disambig.state.pendingDisambiguation);
  assert.equal(disambig.state.activeBill.length, 0);
  assert.match(disambig.spokenResponse, /Did you mean 2 kilos sugar or 2 kilos salt\? Say yes for sugar/i);

  // Saying "yes" resolves and adds 2 kg Sugar
  const resolved = processVoiceTranscript(disambig.state, 'yes');
  assert.equal(resolved.state.pendingDisambiguation, null);
  assert.equal(resolved.state.activeBill.length, 1);
  assert.equal(resolved.state.activeBill[0].itemId, 'sugar');
  assert.equal(resolved.state.activeBill[0].quantity, 2);

  // 3. Street noise ignored without mutating state
  const noisy = processVoiceTranscript(
    INITIAL_STATE,
    'Auto horn, brother park outside near the tea stall'
  );
  assert.equal(noisy.command.type, 'noise');
  assert.equal(noisy.state.activeBill.length, 0);
  assert.equal(noisy.state.dailySpends.length, 0);
});

test('Automatic language detection identifies Telugu, Hindi, and Indian English code-mix without manual tabs', () => {
  const teRes = processVoiceTranscript(
    INITIAL_STATE,
    'Ara kilo sugar, rendu oil packets, 20 rupees pallilu'
  );
  assert.equal(teRes.state.voiceLang, 'te-IN');

  const hiRes = processVoiceTranscript(INITIAL_STATE, 'Adha kilo cheeni, paanch packet oil');
  assert.equal(hiRes.state.voiceLang, 'hi-IN');

  const enRes = processVoiceTranscript(INITIAL_STATE, 'Poured 25 kg sugar in drum, wholesale 41');
  assert.equal(enRes.state.voiceLang, 'en-IN');
});

test('Voice intake clarity repairs Indian-accented ASR mishearings, picks best alternative, and emits structured tokens', () => {
  // Common ASR mishearings: "are a kilo", "render", "palli loo"
  const phoneticRes = processVoiceTranscript(
    INITIAL_STATE,
    'are a kilo sugar, render oil packets, 20 rupees palli loo'
  );
  assert.equal(phoneticRes.state.activeBill.length, 3);
  assert.equal(phoneticRes.state.activeBill[0].quantity, 0.5);
  assert.equal(phoneticRes.state.activeBill[1].quantity, 2);
  assert.equal(phoneticRes.state.activeBill[2].displayQty, '167g');
  assert.equal(phoneticRes.state.lastVoiceClarity?.wasPhoneticRepaired, true);
  assert.ok(
    phoneticRes.state.lastVoiceClarity?.understoodTokens.some((t) => /Sugar · 500g/i.test(t))
  );

  // Multi-alternative picker selects valid Kirana alternative over generic noise
  const picked = pickBestTranscriptAlternative(
    [
      { transcript: 'hello render', confidence: 0.72 },
      { transcript: 'rendu kg sugar', confidence: 0.81 },
    ],
    INITIAL_STATE.items,
    INITIAL_STATE.udhaarAccounts
  );
  assert.equal(picked.transcript, 'rendu kg sugar');
});

test('Profile output voice settings route output language override and pick natural Male/Female voices', () => {
  // Auto follows detected input language; explicit Profile output language overrides it
  assert.equal(resolveEffectiveOutputLang('auto', 'te-IN'), 'te-IN');
  assert.equal(resolveEffectiveOutputLang('hi-IN', 'te-IN'), 'hi-IN');
  assert.equal(resolveEffectiveOutputLang('ta-IN', 'en-IN'), 'ta-IN');

  const mockVoices = [
    { name: 'eSpeak Robotic English', lang: 'en-IN' },
    { name: 'Microsoft Neerja Online (Natural) - English (India)', lang: 'en-IN' },
    { name: 'Microsoft Prabhat Online (Natural) - English (India)', lang: 'en-IN' },
    { name: 'Microsoft Shruti Online (Natural) - Telugu (India)', lang: 'te-IN' },
    { name: 'Microsoft Mohan Online (Natural) - Telugu (India)', lang: 'te-IN' },
  ];

  const femaleTe = selectOfflineHumanVoice(mockVoices, 'te-IN', 'female');
  assert.equal(femaleTe?.name, 'Microsoft Shruti Online (Natural) - Telugu (India)');

  const maleTe = selectOfflineHumanVoice(mockVoices, 'te-IN', 'male');
  assert.equal(maleTe?.name, 'Microsoft Mohan Online (Natural) - Telugu (India)');

  const maleEn = selectOfflineHumanVoice(mockVoices, 'en-IN', 'male');
  assert.equal(maleEn?.name, 'Microsoft Prabhat Online (Natural) - English (India)');
});

test('Voice Checkout finalizes bills inline ("...checkout") and standalone ("checkout", "UPI checkout")', () => {
  // 1. Inline checkout with Udhaar customer
  const inlineRes = processVoiceTranscript(
    INITIAL_STATE,
    'Ara kilo sugar, rendu oil packets, 20 rupees pallilu, add to Ramesh account, checkout'
  );
  assert.equal(inlineRes.state.activeBill.length, 0);
  assert.equal(inlineRes.state.salesHistory[0]?.totalAmount, 319);
  assert.equal(inlineRes.state.salesHistory[0]?.paymentMethod, 'udhaar');
  assert.equal(inlineRes.state.lastBillSummary?.total, 319);
  assert.equal(inlineRes.state.lastBillSummary?.method, 'udhaar');
  assert.ok(
    inlineRes.state.lastVoiceClarity?.understoodTokens.includes('Checkout Complete')
  );

  // 2. Standalone "UPI checkout" on an active bill
  const added = processVoiceTranscript(INITIAL_STATE, 'Ara kilo sugar');
  assert.equal(added.state.activeBill.length, 1);

  const upiCheckout = processVoiceTranscript(added.state, 'UPI checkout');
  assert.equal(upiCheckout.state.activeBill.length, 0);
  assert.equal(upiCheckout.state.salesHistory[0]?.totalAmount, 23);
  assert.equal(upiCheckout.state.salesHistory[0]?.paymentMethod, 'upi');
  assert.equal(upiCheckout.state.lastBillSummary?.method, 'upi');
  assert.ok(
    upiCheckout.state.lastVoiceClarity?.understoodTokens.includes('Checkout Complete')
  );

  // 3. Standalone "checkout" defaults to cash when no customer attached
  const added2 = processVoiceTranscript(INITIAL_STATE, '1 kg atta');
  const cashCheckout = processVoiceTranscript(added2.state, 'checkout');
  assert.equal(cashCheckout.state.activeBill.length, 0);
  assert.equal(cashCheckout.state.salesHistory[0]?.paymentMethod, 'cash');
});

test('Natural local Telugu, Hindi, Tamil, Kannada, and Marathi output localizer uses everyday spoken phrasing, local weight idioms, and native customer names with zero English leakage', () => {
  // 1. Giving a list of items -> Natural local Telugu (500g -> అర కిలో, Sugar -> పంచదార)
  const itemListEn = 'Added Sugar 500g, Sunflower Oil 2 packets, Groundnuts 167g. Current bill total is 319 rupees.';
  const itemListTe = localizeVoiceResponse(itemListEn, 'te-IN');
  assert.match(itemListTe, /పంచదార అర కిలో/);
  assert.match(itemListTe, /సన్‌ఫ్లవర్ నూనె 2 ప్యాకెట్లు/);
  assert.match(itemListTe, /పల్లీలు 167 గ్రాములు/);
  assert.match(itemListTe, /319 రూపాయలు/);
  assert.equal(hasUntranslatedLatinWords(itemListTe, 'te-IN'), false);

  // 2. Giving a list of items -> Natural local Hindi (500g -> आधा किलो)
  const itemListHi = localizeVoiceResponse(itemListEn, 'hi-IN');
  assert.match(itemListHi, /चीनी आधा किलो/);
  assert.match(itemListHi, /सनफ्लावर तेल 2 पैकेट/);
  assert.match(itemListHi, /मूंगफली 167 ग्राम/);
  assert.match(itemListHi, /319 रुपये/);
  assert.equal(hasUntranslatedLatinWords(itemListHi, 'hi-IN'), false);

  // 3. Full checkout + low-stock warning -> Telugu, Hindi, Tamil, Kannada, Marathi (with native customer name Ramesh!)
  const checkoutEn =
    'Sugar 500g, 2 sunflower oil packets, Groundnuts 167g. Total 319 rupees added to Ramesh account. Warning: Toor Dal only 3 kilos left—added to wholesale refill list. Ready for next customer.';
  const checkoutTe = localizeVoiceResponse(checkoutEn, 'te-IN');
  assert.match(checkoutTe, /రమేష్ గారి ఖాతాలో రాసేశానండీ/);
  assert.match(checkoutTe, /కందిపప్పు ఇంకా 3 కిలోలు మాత్రమే మిగిలింది/);
  assert.match(checkoutTe, /తర్వాత కస్టమర్ కి రెడీగా ఉన్నామండీ/);
  assert.equal(hasUntranslatedLatinWords(checkoutTe, 'te-IN'), false);

  const checkoutHi = localizeVoiceResponse(checkoutEn, 'hi-IN');
  assert.match(checkoutHi, /रमेश जी के खाते में लिख दिया है/);
  assert.match(checkoutHi, /तूर दाल अब सिर्फ 3 किलो बचा है/);
  assert.match(checkoutHi, /अगले ग्राहक के लिए तैयार हैं जी/);
  assert.equal(hasUntranslatedLatinWords(checkoutHi, 'hi-IN'), false);

  const checkoutTa = localizeVoiceResponse(checkoutEn, 'ta-IN');
  assert.match(checkoutTa, /ரமேஷ் கணக்குல எழுதிட்டேங்க/);
  assert.equal(hasUntranslatedLatinWords(checkoutTa, 'ta-IN'), false);

  const checkoutKn = localizeVoiceResponse(checkoutEn, 'kn-IN');
  assert.match(checkoutKn, /ರಮೇಶ್ ಅವರ ಖಾತೆಗೆ ಬರೆದಿದ್ದೀನಿ/);
  assert.equal(hasUntranslatedLatinWords(checkoutKn, 'kn-IN'), false);

  const checkoutMr = localizeVoiceResponse(checkoutEn, 'mr-IN');
  assert.match(checkoutMr, /रमेश यांच्या खात्यात लिहिलं आहे/);
  assert.equal(hasUntranslatedLatinWords(checkoutMr, 'mr-IN'), false);

  // 4. Drum stock-in, profit briefing, clear bill, undo & low-clarity disambiguation -> zero English leakage
  const drumTe = localizeVoiceResponse(
    'Sugar drum updated to 25 kilos, wholesale 41, selling 46 rupees per kilo.',
    'te-IN'
  );
  assert.match(drumTe, /పంచదార డ్రమ్ 25 కిలోలు/);
  assert.match(drumTe, /46 రూపాయలు/);
  assert.equal(hasUntranslatedLatinWords(drumTe, 'te-IN'), false);

  const profitHi = localizeVoiceResponse(
    'Sales 7,420 rupees, spends 1,670 rupees, net profit 1,940 rupees. Top profit item: Toor Dal at 409 rupees.',
    'hi-IN'
  );
  assert.match(profitHi, /7,420 रुपये/);
  assert.match(profitHi, /तूर दाल से हुआ है, 409 रुपये/);
  assert.equal(hasUntranslatedLatinWords(profitHi, 'hi-IN'), false);

  const clearTe = localizeVoiceResponse('Bill cleared. Ready for next customer.', 'te-IN');
  assert.equal(hasUntranslatedLatinWords(clearTe, 'te-IN'), false);

  const undoTe = localizeVoiceResponse('Undid last voice action. Ready for next command.', 'te-IN');
  assert.equal(hasUntranslatedLatinWords(undoTe, 'te-IN'), false);

  const disambigTe = localizeVoiceResponse(
    'Low voice clarity (68%). Did you mean 2 kilos sugar or 2 kilos salt? Say yes for sugar.',
    'te-IN'
  );
  assert.equal(hasUntranslatedLatinWords(disambigTe, 'te-IN'), false);

  // Custom untranslated English item name triggers Latin word detection for Gemini native rewrite
  const customTe = localizeVoiceResponse('Added Biscuits 2 packets to bill.', 'te-IN');
  assert.equal(hasUntranslatedLatinWords(customTe, 'te-IN'), true);
});

test('Male and Female human voice personas map accurately for every supported language (neural + offline fallback)', () => {
  const expectedNeuralVoices: Record<
    'te-IN' | 'hi-IN' | 'ta-IN' | 'kn-IN' | 'mr-IN' | 'en-IN',
    { male: string; female: string }
  > = {
    'te-IN': { male: 'te-IN-MohanNeural', female: 'te-IN-ShrutiNeural' },
    'hi-IN': { male: 'hi-IN-MadhurNeural', female: 'hi-IN-SwaraNeural' },
    'ta-IN': { male: 'ta-IN-ValluvarNeural', female: 'ta-IN-PallaviNeural' },
    'kn-IN': { male: 'kn-IN-GaganNeural', female: 'kn-IN-SapnaNeural' },
    'mr-IN': { male: 'mr-IN-ManoharNeural', female: 'mr-IN-AarohiNeural' },
    'en-IN': { male: 'en-IN-PrabhatNeural', female: 'en-IN-NeerjaNeural' },
  };
  const langs = ['te-IN', 'hi-IN', 'ta-IN', 'kn-IN', 'mr-IN', 'en-IN'] as const;
  for (const lang of langs) {
    const male = getVoicePersonaConfig(lang, 'male', 'normal');
    const female = getVoicePersonaConfig(lang, 'female', 'normal');
    assert.equal(male.geminiVoiceName, 'Charon');
    assert.equal(female.geminiVoiceName, 'Kore');
    assert.equal(male.sarvamSpeaker, 'arvind');
    assert.equal(female.sarvamSpeaker, 'meera');
    assert.equal(male.edgeVoiceName, expectedNeuralVoices[lang].male);
    assert.equal(female.edgeVoiceName, expectedNeuralVoices[lang].female);
    assert.equal(male.edgeRate, '+0%');
    assert.equal(getVoicePersonaConfig(lang, 'male', 'relaxed').edgeRate, '-8%');
    assert.equal(getVoicePersonaConfig(lang, 'female', 'brisk').edgeRate, '+10%');
    assert.match(male.stylePrompt, /male/i);
    assert.match(female.stylePrompt, /female/i);
    assert.notEqual(male.stylePrompt, female.stylePrompt);
  }

  // Offline voice selection respects exact language + gender and reports genderMatched accurately
  const allLangVoices = [
    { name: 'Microsoft Shruti Online (Natural) - Telugu (India)', lang: 'te-IN' },
    { name: 'Microsoft Mohan Online (Natural) - Telugu (India)', lang: 'te-IN' },
    { name: 'Microsoft Swara Online (Natural) - Hindi (India)', lang: 'hi-IN' },
    { name: 'Microsoft Madhur Online (Natural) - Hindi (India)', lang: 'hi-IN' },
    { name: 'Microsoft Pallavi Online (Natural) - Tamil (India)', lang: 'ta-IN' },
    { name: 'Microsoft Valluvar Online (Natural) - Tamil (India)', lang: 'ta-IN' },
    { name: 'Microsoft Sapna Online (Natural) - Kannada (India)', lang: 'kn-IN' },
    { name: 'Microsoft Gagan Online (Natural) - Kannada (India)', lang: 'kn-IN' },
    { name: 'Microsoft Aarohi Online (Natural) - Marathi (India)', lang: 'mr-IN' },
    { name: 'Microsoft Manohar Online (Natural) - Marathi (India)', lang: 'mr-IN' },
    { name: 'Microsoft Neerja Online (Natural) - English (India)', lang: 'en-IN' },
    { name: 'Microsoft Prabhat Online (Natural) - English (India)', lang: 'en-IN' },
  ];

  for (const lang of langs) {
    const selMale = selectOfflineHumanVoiceDetailed(allLangVoices, lang, 'male');
    const selFemale = selectOfflineHumanVoiceDetailed(allLangVoices, lang, 'female');
    assert.equal(selMale.voice?.lang, lang);
    assert.equal(selFemale.voice?.lang, lang);
    assert.equal(selMale.genderMatched, 'matched');
    assert.equal(selFemale.genderMatched, 'matched');
    assert.notEqual(selMale.voice?.name, selFemale.voice?.name);
  }

  // If device only has a female Telugu voice and owner chooses Male, never falls back to English; flags 'opposite' so pitch adapts
  const singleTeluguVoice = [
    { name: 'Microsoft Prabhat Online (Natural) - English (India)', lang: 'en-IN' },
    { name: 'Microsoft Shruti Online (Natural) - Telugu (India)', lang: 'te-IN' },
  ];
  const maleFallback = selectOfflineHumanVoiceDetailed(singleTeluguVoice, 'te-IN', 'male');
  assert.equal(maleFallback.voice?.lang, 'te-IN');
  assert.equal(maleFallback.genderMatched, 'opposite');
});

test('Live microphone transcripts without commas parse all items accurately (prefix & suffix quantities)', () => {
  const noComma = processVoiceTranscript(
    INITIAL_STATE,
    'ara kilo sugar rendu oil packets 20 rupees pallilu add to ramesh account checkout'
  );
  assert.equal(noComma.state.activeBill.length, 0);
  assert.equal(noComma.state.salesHistory[0]?.totalAmount, 319);
  assert.equal(noComma.state.salesHistory[0]?.paymentMethod, 'udhaar');

  const suffixQty = processVoiceTranscript(
    INITIAL_STATE,
    'sugar 1 kg toor dal 500 grams'
  );
  assert.equal(suffixQty.state.activeBill.length, 2);
  assert.equal(suffixQty.state.activeBill[0].itemId, 'sugar');
  assert.equal(suffixQty.state.activeBill[0].quantity, 1);
  assert.equal(suffixQty.state.activeBill[1].itemId, 'toor-dal');
  assert.equal(suffixQty.state.activeBill[1].quantity, 0.5);
});

test('Native Telugu and Hindi Unicode transcripts from live SpeechRecognition parse directly into bill items', () => {
  const teluguLive = processVoiceTranscript(
    INITIAL_STATE,
    'అర కిలో చక్కెర రెండు నూనె ప్యాకెట్లు 20 రూపాయల పల్లీలు'
  );
  assert.equal(teluguLive.state.activeBill.length, 3);
  assert.equal(teluguLive.state.activeBill[0].itemId, 'sugar');
  assert.equal(teluguLive.state.activeBill[0].quantity, 0.5);
  assert.equal(teluguLive.state.activeBill[1].itemId, 'sunflower-oil');
  assert.equal(teluguLive.state.activeBill[1].quantity, 2);
  assert.equal(teluguLive.state.activeBill[2].itemId, 'groundnuts');
  assert.equal(teluguLive.state.activeBill[2].displayQty, '167g');

  const hindiLive = processVoiceTranscript(
    INITIAL_STATE,
    'आधा किलो चीनी दो तेल पैकेट 20 रुपये मूंगफली'
  );
  assert.equal(hindiLive.state.activeBill.length, 3);
  assert.equal(hindiLive.state.activeBill[0].itemId, 'sugar');
  assert.equal(hindiLive.state.activeBill[0].quantity, 0.5);
  assert.equal(hindiLive.state.activeBill[1].itemId, 'sunflower-oil');
  assert.equal(hindiLive.state.activeBill[1].quantity, 2);
  assert.equal(hindiLive.state.activeBill[2].itemId, 'groundnuts');
  assert.equal(hindiLive.state.activeBill[2].displayQty, '167g');
});

test('API key validation treats missing, empty, and .env.example placeholder keys as unset', () => {
  assert.equal(isConfiguredApiKey(undefined), false);
  assert.equal(isConfiguredApiKey(''), false);
  assert.equal(isConfiguredApiKey('   '), false);
  assert.equal(isConfiguredApiKey('MY_GEMINI_API_KEY'), false);
  assert.equal(isConfiguredApiKey('your_api_key_here'), false);
  assert.equal(isConfiguredApiKey('your_gemini_api_key_here'), false);
  assert.equal(isConfiguredApiKey('your_sarvam_api_key_here'), false);
  assert.equal(isConfiguredApiKey('placeholder_key'), false);
  assert.equal(isConfiguredApiKey('AIzaSyRealExampleKey12345'), true);
});

test('Invalid or zero numeric voice commands never corrupt catalog prices, stock, or Udhaar balances', () => {
  const toorBefore = INITIAL_STATE.items.find((i) => i.id === 'toor-dal')!;
  const zeroRate = processVoiceTranscript(INITIAL_STATE, 'Edit toor dal rate to 0');
  assert.equal(zeroRate.command.type, 'noise');
  assert.equal(
    zeroRate.state.items.find((i) => i.id === 'toor-dal')?.sellingPrice,
    toorBefore.sellingPrice
  );

  const rameshBefore = INITIAL_STATE.udhaarAccounts.find((a) => a.name === 'Ramesh')!;
  const zeroPay = processVoiceTranscript(INITIAL_STATE, 'Ramesh paid 0 rupees cash');
  assert.equal(zeroPay.command.type, 'noise');
  assert.equal(
    zeroPay.state.udhaarAccounts.find((a) => a.id === rameshBefore.id)?.balance,
    rameshBefore.balance
  );

  // Zero-gram order must never create a ₹0 / 0-quantity bill line
  const zeroGrams = processVoiceTranscript(INITIAL_STATE, '0 grams sugar');
  assert.ok(zeroGrams.state.activeBill.every((line) => line.quantity > 0 && line.lineTotal > 0));
});

test('Deterministic Udhaar repayment and customer detection target exact customer IDs including overlapping and Unicode names', () => {
  const rameshAccount = INITIAL_STATE.udhaarAccounts.find((a) => a.name === 'Ramesh')!;
  const stateWithOverlap = {
    ...INITIAL_STATE,
    udhaarAccounts: [
      ...INITIAL_STATE.udhaarAccounts,
      {
        id: 'cust-ramesh-kumar',
        name: 'Ramesh Kumar',
        phone: '9999900000',
        balance: 500,
        lastUpdated: 'Today',
        transactions: [],
      },
      {
        id: 'cust-telugu',
        name: 'సురేష్ రావు',
        phone: '9999911111',
        balance: 300,
        lastUpdated: 'Today',
        transactions: [],
      },
    ],
  };

  // Voice repayment prefers exact full name "Ramesh Kumar" over shorter "Ramesh"
  const voiceRes = processVoiceTranscript(
    stateWithOverlap,
    'Ramesh Kumar paid 150 rupees upi'
  );
  assert.equal(
    voiceRes.state.udhaarAccounts.find((a) => a.id === 'cust-ramesh-kumar')?.balance,
    350
  );
  assert.equal(
    voiceRes.state.udhaarAccounts.find((a) => a.id === rameshAccount.id)?.balance,
    rameshAccount.balance
  );

  // Direct UI helper applies repayment reliably to Telugu Unicode customer name
  const directRes = applyUdhaarRepayment(stateWithOverlap, 'cust-telugu', 100, 'cash');
  assert.equal(directRes.applied, true);
  assert.equal(
    directRes.state.udhaarAccounts.find((a) => a.id === 'cust-telugu')?.balance,
    200
  );

  // Udhaar checkout with zero accounts does not drop the bill silently
  const withBill = processVoiceTranscript(
    { ...INITIAL_STATE, udhaarAccounts: [] },
    '1 kg sugar'
  ).state;
  const blockedCheckout = finalizeActiveBill(withBill, 'udhaar');
  assert.equal(blockedCheckout.state.activeBill.length, 1);
  assert.match(blockedCheckout.spokenResponse, /select or create a customer/i);
});

test('Missing demand helper accepts alphanumeric and Unicode item names without dropping input', () => {
  const res1 = addMissingDemandEntry(INITIAL_STATE, 'A2 Milk 500ml');
  assert.equal(res1.added, true);
  assert.equal(res1.state.missingDemand[0]?.name, 'A2 Milk 500ml');

  const res2 = addMissingDemandEntry(res1.state, 'బ్రౌన్ రైస్');
  assert.equal(res2.added, true);
  assert.equal(res2.state.missingDemand[0]?.name, 'బ్రౌన్ రైస్');

  // Duplicate increments requestedCount instead of creating duplicate row
  const res3 = addMissingDemandEntry(res2.state, 'a2 milk 500ml');
  assert.equal(
    res3.state.missingDemand.find((m) => m.name === 'A2 Milk 500ml')?.requestedCount,
    2
  );
});



