let recognition = null;
let isListening = false;
let lastSpokenAdvice = '';
let liveWeather = { rain24h: 0, maxTemp: 31 };
let mediaState = { type: null, fileName: '', summary: null, soilType: null, guessedPlant: null, isLeaf: false, leafState: 'healthy' };

fetch('https://open-meteo.com')
  .then(r => r.json())
  .then(d => {
    liveWeather = {
      rain24h: d.daily.precipitation_sum.at(0) ?? 0,
      maxTemp: d.daily.temperature_2m_max.at(1) ?? 31
    };
    document.getElementById('weatherText').textContent = `${liveWeather.maxTemp}°C • Rain 24h: ${liveWeather.rain24h}mm`;
  })
  .catch(() => {});

if ('speechSynthesis' in window) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}

function toggleMic() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    document.getElementById('statusBadge').textContent = 'Use Edge/Chrome';
    return;
  }
  if (isListening && recognition) {
    recognition.stop();
    isListening = false;
    document.getElementById('micBtn').classList.remove('on');
    document.getElementById('micLabel').textContent = 'Speak';
    return;
  }

  isListening = true;
  document.getElementById('micBtn').classList.add('on');
  document.getElementById('micLabel').textContent = 'Stop';
  document.getElementById('statusBadge').textContent = 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ (Listening)...';

  recognition = new SR();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'kn-IN';

  recognition.onresult = (e) => {
    let out = '';
    for (let i = 0; i < e.results.length; i++) {
      out += e.results.item(i).item(0).transcript;
    }
    document.getElementById('transcriptInput').value = out;
    document.getElementById('statusBadge').textContent = 'Captured — press SEND';
  };
  recognition.onerror = () => {
    isListening = false;
    document.getElementById('micBtn').classList.remove('on');
    document.getElementById('micLabel').textContent = 'Speak';
    document.getElementById('statusBadge').textContent = 'Tap Speak again';
  };
  recognition.onend = () => {
    isListening = false;
    document.getElementById('micBtn').classList.remove('on');
    document.getElementById('micLabel').textContent = 'Speak';
  };
  try {
    recognition.start();
  } catch (err) {
    isListening = false;
    document.getElementById('micBtn').classList.remove('on');
    document.getElementById('micLabel').textContent = 'Speak';
  }
}

function detectPlantType(text) {
  const s = (text + ' ' + mediaState.fileName).toLowerCase();
  if (s.includes('ತೊಗರಿ') || s.includes('toor') || s.includes('tur') || s.includes('togar')) {
    return {
      en: 'Tur Dal (Togari) Leaf (ತೊಗರಿ ಎಲೆ)', kn: 'ತೊಗರಿ ಎಲೆ',
      healthyKn: 'ತೊಗರಿ ಬೆಳೆಯ ಎಲೆಗಳು ಹಸಿರಾಗಿ ಆರೋಗ್ಯವಾಗಿವೆ. ಹೂವು ಮತ್ತು ಕಾಯಿ ಕಟ್ಟುವ ಹಂತದಲ್ಲಿ ತೇವಾಂಶ ಕಾಪಾಡಿಕೊಳ್ಳಿ ಮತ್ತು 2% ಡಿಎಪಿ ದ್ರಾವಣ ಸಿಂಪಡಿಸಿ.',
      stressKn: 'ತೊಗರಿ ಎಲೆಗಳಲ್ಲಿ ಹಳದಿ/ಪೋಷಕಾಂಶದ ಕೊರತೆ ಕಂಡುಬಂದಿದೆ. ಬುಡಕ್ಕೆ ನೀರು ನಿಲ್ಲದಂತೆ ನೋಡಿಕೊಂಡು 2% ಡಿಎಪಿ (DAP) ಮತ್ತು ಜಿಂಕ್/ಬೋರಾನ್ ಸಿಂಪಡಿಸಿ.',
      waterNote: '45 mins/acre morning furrow/drip; avoid waterlogging to prevent wilt.',
      fertNote: '2% DAP (20g/L) + Zinc/Boron foliar spray for strong pod setting in Tur Dal.'
    };
  }
  if (s.includes('ಹತ್ತಿ') || s.includes('cotton') || s.includes('hatti')) {
    return {
      en: 'Cotton Leaf (ಹತ್ತಿ ಎಲೆ)', kn: 'ಹತ್ತಿ ಎಲೆ',
      healthyKn: 'ಹತ್ತಿ ಎಲೆಗಳು ಹಸಿರಾಗಿ ಆರೋಗ್ಯವಾಗಿವೆ. ಕಾಯಿ ಬಿಡುವ ಹಂತದಲ್ಲಿ ಹಗುರವಾಗಿ ನೀರು ಹಾಯಿಸಿ ಮತ್ತು ಸಮತೋಲಿತ ಯೂರಿಯಾ-ಪೊಟ್ಯಾಶ್ ನೀಡಿ.',
      stressKn: 'ಹತ್ತಿ ಎಲೆಗಳು ಹಳದಿ/ಕೆಂಪಾಗುತ್ತಿವೆ (ಮೆಗ್ನೀಶಿಯಮ್ ಕೊರತೆ). ಎಲೆಗಳ ಮೇಲೆ 1% ಮೆಗ್ನೀಶಿಯಮ್ ಸಲ್ಫೇಟ್ (MgSO4) ಸಿಂಪಡಿಸಿ ಮತ್ತು ಪ್ರತಿ ಎಕರೆಗೆ ಅರ್ಧ ಚೀಲ (25 ಕೆಜಿ) ಯೂರಿಯಾ ಹಾಕಿ.',
      waterNote: '60 mins/acre morning irrigation in black cotton soil.',
      fertNote: '1% Magnesium Sulphate (10g/L) foliar spray + 25 kg (half bag)/acre split Urea.'
    };
  }
  if (s.includes('ಪೇರಲೆ') || s.includes('ಸೀಬೆ') || s.includes('guava') || s.includes('gava')) {
    return {
      en: 'Guava Leaf (ಪೇರಲೆ ಎಲೆ)', kn: 'ಪೇರಲೆ ಎಲೆ',
      healthyKn: 'ಪೇರಲೆ ಮರದ ಎಲೆಗಳು ಹಸಿರಾಗಿ ಆರೋಗ್ಯವಾಗಿವೆ. ಹಣ್ಣಿನ ಗುಣಮಟ್ಟ ಹೆಚ್ಚಿಸಲು ಮರದ ಬುಡಕ್ಕೆ ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ ಮತ್ತು ಪೊಟ್ಯಾಶ್ ನೀಡಿ.',
      stressKn: 'ಪೇರಲೆ ಎಲೆಗಳಲ್ಲಿ ಹಳದಿ/ಜಿಂಕ್ ಕೊರತೆ ಕಂಡುಬಂದಿದೆ. ಎಲೆಗಳ ಮೇಲೆ 0.5% ಜಿಂಕ್ ಸಲ್ಫೇಟ್ ಸಿಂಪಡಿಸಿ ಮತ್ತು ಬುಡಕ್ಕೆ ಹಗುರವಾಗಿ ನೀರು ಕೊಡಿ.',
      waterNote: 'Irrigate fruit basin lightly every 5–6 days; avoid over-watering during flowering.',
      fertNote: '0.5% Zinc Sulphate foliar spray + Potash & Farmyard Manure around basin.'
    };
  }
  if (s.includes('ಕಬ್ಬು') || s.includes('sugarcane')) {
    return {
      en: 'Sugarcane Leaf (ಕಬ್ಬಿನ ಎಲೆ)', kn: 'ಕಬ್ಬಿನ ಎಲೆ',
      healthyKn: 'ಕಬ್ಬಿನ ಎಲೆಗಳು ಹಸಿರಾಗಿ ಬೆಳವಣಿಗೆ ಚೆನ್ನಾಗಿದೆ. ಸಾಲುಗಳಲ್ಲಿ ತೇವಾಂಶ ಉಳಿಸಿ ಮತ್ತು ಸಮಯಕ್ಕೆ ಸರಿಯಾಗಿ ಯೂರಿಯಾ-ಪೊಟ್ಯಾಶ್ ನೀಡಿ.',
      stressKn: 'ಕಬ್ಬಿನ ಎಲೆಗಳು ಹಳದಿಯಾಗುತ್ತಿವೆ (ಕಬ್ಬಿಣ/ಸಾರಜನಕ ಕೊರತೆ). 0.5% ಫೆರಸ್ ಸಲ್ಫೇಟ್ ಸಿಂಪಡಿಸಿ ಮತ್ತು ನೀರಾವರಿ ನೀಡಿ.',
      waterNote: '90 mins/acre furrow irrigation in black soil.',
      fertNote: '0.5% Ferrous Sulphate spray + split Nitrogen & Potash in root zone.'
    };
  }
  if (s.includes('ಮಾವು') || s.includes('mango') || s.includes('ಬಾಳೆ') || s.includes('banana')) {
    return {
      en: 'Orchard Fruit Leaf (ತೋಟಗಾರಿಕೆ ಎಲೆ)', kn: 'ಹಣ್ಣಿನ ಗಿಡದ ಎಲೆ',
      healthyKn: 'ತೋಟಗಾರಿಕೆ ಗಿಡದ ಎಲೆಗಳು ಹಸಿರಾಗಿ ಆರೋಗ್ಯವಾಗಿವೆ. ಬುಡಕ್ಕೆ ಸಾವಯವ ಗೊಬ್ಬರ ಮತ್ತು ಮಲ್ಚಿಂಗ್ ಮಾಡಿ ತೇವಾಂಶ ಉಳಿಸಿ.',
      stressKn: 'ಹಣ್ಣಿನ ಗಿಡದ ಎಲೆಗಳಲ್ಲಿ ಪೋಷಕಾಂಶದ ಕೊರತೆ ಕಂಡುಬಂದಿದೆ. ಸೂಕ್ಷ್ಮ ಪೋಷಕಾಂಶ (Micronutrient) ಸಿಂಪಡಿಸಿ ಮತ್ತು ಬುಡಕ್ಕೆ ನೀರು ಕೊಡಿ.',
      waterNote: 'Basin drip irrigation in morning; apply dry leaf mulch around trunk.',
      fertNote: 'Foliar micronutrient mix (5g/L) + Potash & compost in root basin.'
    };
  }
  const fallback = mediaState.guessedPlant || { en: 'Tur Dal (Togari) Leaf (ತೊಗರಿ ಎಲೆ)', kn: 'ತೊಗರಿ ಎಲೆ' };
  return {
    en: fallback.en, kn: fallback.kn,
    healthyKn: `${fallback.kn} ಹಸಿರಾಗಿ ಆರೋಗ್ಯವಾಗಿದೆ. ಬೆಳಗ್ಗೆ ಹಗುರವಾಗಿ ನೀರು ಹಾಯಿಸಿ ಮತ್ತು ಸಮತೋಲಿತ ಗೊಬ್ಬರ ನೀಡಿ.`,
    stressKn: `${fallback.kn}ಯಲ್ಲಿ ಪೋಷಕಾಂಶದ ಕೊರತೆ ಕಂಡುಬಂದಿದೆ. ಎಲೆಗಳ ಮೇಲೆ 2% ಡಿಎಪಿ ಮತ್ತು 1% ಮೆಗ್ನೀಶಿಯಮ್ ಸಲ್ಫೇಟ್ ಸಿಂಪಡಿಸಿ.`,
    waterNote: '45–60 mins/acre morning irrigation in moist soil.',
    fertNote: '2% DAP + 1% MgSO4 foliar spray to restore green chlorophyll.'
  };
}
function submitQuery() {
  if (isListening && recognition) recognition.stop();
  const raw = document.getElementById('transcriptInput').value.trim();
  if (!raw && !mediaState.soilType && !mediaState.isLeaf) {
    document.getElementById('statusBadge').textContent = 'Tap Speak or type first';
    return;
  }
  document.getElementById('statusBadge').textContent = 'Processed';
  const t = raw.toLowerCase();

  let acres = 2;
  const m = t.match(/(\d+(\.\d+)?)\s*(acre|acres|ಎಕರೆ|ಎಕ್ಕರೆ)/i);
  if (m) acres = parseFloat(m.at(1));
  else if (t.includes('ಮೂರು')) acres = 3;
  else if (t.includes('ಒಂದು ಎಕರೆ')) acres = 1;

  const asksLeaf = t.includes('ಎಲೆ') || t.includes('ಗಿಡ') || t.includes('ಮರ') || t.includes('ಹಳದಿ') || t.includes('ಚುಕ್ಕೆ') || t.includes('ರೋಗ');
  const asksSoil = t.includes('ಮಣ್ಣ') || t.includes('ಯಾವ ಬೆಳೆ') || t.includes('ಬೆಳೆಯಬಹುದು');
  const hasGreeting = t.includes('ನಮಸ್ಕಾರ') || t.includes('ನಮಸ್ತೆ') || t.includes('ಹೇಗಿದ್ದೀರಿ');
  const plant = detectPlantType(t);
  let wHead, wDet, fHead, fDet, intentTag;

  if (asksLeaf || mediaState.isLeaf) {
    if (!mediaState.type && !t.includes('ಹಳದಿ') && !t.includes('ಚುಕ್ಕೆ')) {
      intentTag = `Leaf Inquiry (${plant.en})`;
      wHead = 'Attach Leaf Photo / Video';
      wDet = 'Tap "Leaf/Soil Photo" or "Field Video" above to identify leaf species & health.';
      fHead = 'Multi-Crop Leaf Analyzer Ready';
      fDet = 'Gives tailored advice for Tur Dal, Cotton, Guava, Sugarcane & Orchard leaves.';
      lastSpokenAdvice = `${hasGreeting ? 'ನಮಸ್ಕಾರ ನಮ್ಮ ರೈತ ಬಾಂಧವರೇ! ' : ''}ನೀವು ಎಲೆಯ ಬಗ್ಗೆ ಕೇಳಿದ್ದೀರಿ. ದಯವಿಟ್ಟು ಆ ಎಲೆಯ ಫೋಟೋ ಅಥವಾ ವಿಡಿಯೋವನ್ನು ಮೇಲೆ ಸೇರಿಸಿ SEND ಒತ್ತಿ.`;
    } else if (mediaState.leafState === 'spot' || t.includes('ಚುಕ್ಕೆ') || t.includes('ರೋಗ')) {
      intentTag = `${plant.en} • Leaf Spot / Blight`;
      wHead = `${plant.en} (Fungal Spot Risk)`;
      wDet = 'Avoid overhead sprinkler watering; irrigate only at root zone in the morning.';
      fHead = 'Mancozeb / Copper Spray (2g/L)';
      fDet = `Remove spotted leaves and spray Mancozeb (2g/L) across ${plant.en} canopy.`;
      lastSpokenAdvice = `ಚಿತ್ರದಲ್ಲಿರುವುದು ${plant.kn}, ಇದರಲ್ಲಿ ಚುಕ್ಕೆ ರೋಗದ ಲಕ್ಷಣ ಕಂಡುಬಂದಿದೆ. ಪ್ರತಿ ಲೀಟರ್ ನೀರಿಗೆ 2 ಗ್ರಾಂ ಮ್ಯಾಂಕೋಜೆಬ್ ಬೆರೆಸಿ ಸಿಂಪಡಿಸಿ.`;
    } else if (mediaState.leafState === 'yellow' || t.includes('ಹಳದಿ')) {
      intentTag = `${plant.en} • Yellowing Stress`;
      wHead = `${plant.en} (Nutrient Stress)`;
      wDet = plant.waterNote;
      fHead = `Tailored Remedy: ${plant.kn}`;
      fDet = plant.fertNote;
      lastSpokenAdvice = `ಚಿತ್ರದಲ್ಲಿರುವುದು ${plant.kn}. ${plant.stressKn}`;
    } else {
      intentTag = `${plant.en} • Healthy Green`;
      wHead = `${plant.en} (Healthy)`;
      wDet = plant.waterNote;
      fHead = `Healthy Care: ${plant.kn}`;
      fDet = plant.fertNote;
      lastSpokenAdvice = `ಚಿತ್ರದಲ್ಲಿರುವುದು ${plant.kn}. ${plant.healthyKn}`;
    }
  } else if (asksSoil || mediaState.soilType) {
    if (!mediaState.type && !t.includes('ಕಪ್ಪು') && !t.includes('ಕೆಂಪು')) {
      intentTag = 'Soil Inquiry (ಮಣ್ಣಿನ ಮಾಹಿತಿ)';
      wHead = 'Attach Soil Photo / Video';
      wDet = 'Tap "Leaf/Soil Photo" or "Field Video" to predict Black vs. Red soil before lab testing.';
      fHead = 'Crop Suitability Check';
      fDet = 'Recommends best Kalyana Karnataka crops (Kalaburagi Black Soil vs. Bidar Red Soil).';
      lastSpokenAdvice = `${hasGreeting ? 'ನಮಸ್ಕಾರ ನಮ್ಮ ರೈತ ಬಾಂಧವರೇ! ' : ''}ನಿಮ್ಮ ಹೊಲದ ಮಣ್ಣಿನ ಫೋಟೋ ಅಥವಾ ವಿಡಿಯೋ ಸೇರಿಸಿ, ಆಗ ಯಾವ ಬೆಳೆ ಸೂಕ್ತ ಎಂದು ತಿಳಿಸುತ್ತೇನೆ.`;
    } else {
      const isRed = (mediaState.soilType && mediaState.soilType.includes('Red')) || t.includes('ಕೆಂಪು');
      intentTag = isRed ? 'Red Soil → Best Crops' : 'Black Soil → Best Crops';
      wHead = isRed ? 'Red Loamy Soil (ಕೆಂಪು ಮಣ್ಣು)' : 'Deep Black Soil (ಕಪ್ಪು ಮಣ್ಣು)';
      wDet = isRed ? 'Fast-draining soil suited for short-duration rainfed & drip crops.' : 'High moisture retention suited for deep-rooted pulses & cotton.';
      fHead = isRed ? 'Grow: Groundnut, Bajra, Green Gram' : 'Grow: Tur Dal, Cotton, Chickpea, Jowar';
      fDet = isRed
        ? 'Red Soil (common in Bidar & parts of Kalaburagi): Best for Groundnut (ಶೇಂಗಾ), Green Gram (ಹೆಸರು), Bajra (ಸಜ್ಜೆ).'
        : 'Deep Black Cotton Soil (predominant in Kalaburagi): Best for Tur Dal (ತೊಗರಿ), Cotton (ಹತ್ತಿ), Bengal Gram (ಕಡಲೆ), Jowar (ಜೋಳ).';
      lastSpokenAdvice = isRed
        ? 'ಮಣ್ಣಿನ ಚಿತ್ರದ ಪ್ರಕಾರ ಇದು ಕೆಂಪು ಮಣ್ಣು — ಬೀದರ್ ಜಿಲ್ಲೆಯಲ್ಲಿ ಹೆಚ್ಚು ಹಾಗೂ ಕಲಬುರಗಿಯ ಕೆಲವು ಭಾಗಗಳಲ್ಲಿ ಕಂಡುಬರುತ್ತದೆ. ಈ ಮಣ್ಣಿನಲ್ಲಿ ಶೇಂಗಾ, ಹೆಸರು ಕಾಳು ಮತ್ತು ಸಜ್ಜೆ ಬೆಳೆಗಳು ಅತ್ಯುತ್ತಮವಾಗಿ ಬೆಳೆಯುತ್ತವೆ.'
        : 'ಮಣ್ಣಿನ ಚಿತ್ರದ ಪ್ರಕಾರ ಇದು ಕಪ್ಪು ಮಣ್ಣು — ಕಲಬುರಗಿ ಜಿಲ್ಲೆಯಲ್ಲಿ ಪ್ರಮುಖವಾಗಿ ಕಂಡುಬರುತ್ತದೆ. ಈ ಮಣ್ಣಿನಲ್ಲಿ ತೊಗರಿ, ಹತ್ತಿ, ಕಡಲೆ ಮತ್ತು ಹಿಂಗಾರು ಜೋಳ ಅತ್ಯುತ್ತಮವಾಗಿ ಬೆಳೆಯುತ್ತವೆ.';
    }
  } else if (hasGreeting && !t.includes('ಗೊಬ್ಬರ') && !t.includes('ಮಳೆ') && !t.includes('ಬಾಡ')) {
    intentTag = 'Greeting (ನಮಸ್ಕಾರ)';
    wHead = 'KrishiVani Ready';
    wDet = `Kalaburagi Live: ${liveWeather.maxTemp}°C, 24h Rain: ${liveWeather.rain24h}mm.`;
    fHead = 'Ask About Leaf, Soil, Rain, or Fertilizer';
    fDet = 'Speak your farming question in Kannada or attach a field photo/video.';
    lastSpokenAdvice = 'ನಮಸ್ಕಾರ ನಮ್ಮ ರೈತ ಬಾಂಧವರೇ! ನಾನು ಚೆನ್ನಾಗಿದ್ದೇನೆ. ನಿಮ್ಮ ಮಣ್ಣು, ಎಲೆ, ಬೆಳೆ, ಮಳೆ ಅಥವಾ ಗೊಬ್ಬರದ ಬಗ್ಗೆ ಏನು ಸಹಾಯ ಬೇಕು ಕೇಳಿ.';
  } else if (t.includes('ಯಾಕೆ ಬರುತ್ತಿಲ್ಲ') || t.includes('ಯಾಕೆ ಬರ್ತಿಲ್ಲ') || t.includes('ಮಳೆ ಯಾಕೆ')) {
    intentTag = 'Weather / Why No Rain';
    wHead = `Dry Spell (${liveWeather.maxTemp}°C)`;
    wDet = 'Kalyana Karnataka is in a semi-arid dry phase with low humidity.';
    fHead = 'Conserve Soil Moisture';
    fDet = 'Do inter-cultivation (ಎಡೆಕುಂಟೆ) to close black soil cracks and apply light morning irrigation.';
    lastSpokenAdvice = `ಕಲ್ಯಾಣ ಕರ್ನಾಟಕ ಭಾಗದಲ್ಲಿ ಒಣ ಹವೆ ಮತ್ತು ಬಿಸಿಲು ${liveWeather.maxTemp} ಡಿಗ್ರಿ ಇರುವುದರಿಂದ ಮಳೆ ತಡವಾಗಿದೆ. ಕಪ್ಪು ಮಣ್ಣಿನ ತೇವಾಂಶ ಉಳಿಸಲು ಎಡೆಕುಂಟೆ ಹೊಡೆಯಿರಿ.`;
  }
  else if (t.includes('ಮಳೆ ಬಂದರೆ') || t.includes('ಮಳೆ ಬಂದ್ರೆ') || t.includes('ನಿನ್ನೆ ಮಳೆ')) {
    intentTag = 'What If It Rains (ಮಳೆ ಬಂದರೆ)';
    wHead = 'Skip Irrigation (0 Mins)';
    wDet = 'Deep black soil holds rainwater for 4–5 days. Drain excess standing water.';
    fHead = 'Delay Fertilizer Until Rain Stops';
    fDet = 'Do not apply Urea during heavy rain; apply after rain stops in moist soil.';
    lastSpokenAdvice = 'ಮಳೆ ಬಂದರೆ ಕಪ್ಪು ಮಣ್ಣಿನಲ್ಲಿ ತೇವಾಂಶ ಚೆನ್ನಾಗಿ ನಿಲ್ಲುತ್ತದೆ. ಆದ್ದರಿಂದ 4 ದಿನ ನೀರು ಹಾಯಿಸಬೇಡಿ ಮತ್ತು ಮಳೆ ನಿಂತ ನಂತರ ಗೊಬ್ಬರ ಹಾಕಿ.';
  } else if (t.includes('ಎಲ್ಲಿ ಹಾಕಬೇಕು') || t.includes('ಎಲ್ಲಿ')) {
    intentTag = 'Where to Apply (ಎಲ್ಲಿ ಹಾಕಬೇಕು)';
    wHead = 'Apply in Moist Soil Bands';
    wDet = 'Keep soil slightly moist before fertilizer application.';
    fHead = '5 cm Away From Plant Stem';
    fDet = 'Place fertilizer in furrows 5 cm away from the stem and cover with soil.';
    lastSpokenAdvice = 'ಗೊಬ್ಬರವನ್ನು ಗಿಡದ ಬುಡಕ್ಕೆ ತಾಗಿಸದೆ, 5 ಸೆಂಟಿಮೀಟರ್ ದೂರದಲ್ಲಿ ತೇವಾಂಶವಿರುವ ಮಣ್ಣಿನ ಸಾಲುಗಳಲ್ಲಿ ಹಾಕಿ ಮಣ್ಣು ಮುಚ್ಚಿ.';
  } else if (t.includes('ಯಾವ ಗೊಬ್ಬರ')) {
    intentTag = 'Which Fertilizer (ಯಾವ ಗೊಬ್ಬರ)';
    wHead = 'Balanced NPK for Black Soil';
    wDet = 'Black soil needs Phosphorus (DAP) for root & pod strength in Tur Dal.';
    fHead = 'DAP + Urea (or 2% DAP Spray)';
    fDet = 'Use DAP (18:46:0) + light Urea for Tur Dal; use split Urea + MgSO4 for Cotton.';
    lastSpokenAdvice = 'ಕಪ್ಪು ಮಣ್ಣಿನ ತೊಗರಿ ಬೆಳೆಗೆ ಡಿಎಪಿ (DAP) ಮತ್ತು ಸ್ವಲ್ಪ ಯೂರಿಯಾ ಗೊಬ್ಬರ ಅತ್ಯುತ್ತಮವಾಗಿದೆ.';
  } else if (t.includes('ಬಾಡುತ್ತಿ') || t.includes('ಬಾಡಿದೆ') || t.includes('ಕಟ್ ಮಾಡ')) {
    intentTag = 'Crop Rescue (ಬೆಳೆ ಬಾಡುತ್ತಿದೆ)';
    wHead = 'Irrigate 90 Mins (45m/acre)';
    wDet = 'Do NOT cut the crop. Give light protective watering early morning.';
    fHead = '2% DAP Foliar Spray';
    fDet = 'Spray 20g DAP per liter of water on leaves to revive wilted Tur Dal plants.';
    lastSpokenAdvice = 'ದಯವಿಟ್ಟು ಬೆಳೆಯನ್ನು ಕಟ್ ಮಾಡಬೇಡಿ. ಇಂದು ಬೆಳಿಗ್ಗೆ ಪ್ರತಿ ಎಕರೆಗೆ 45 ನಿಮಿಷ ನೀರು ಹಾಯಿಸಿ ಮತ್ತು ಎಲೆಗಳ ಮೇಲೆ 2% ಡಿಎಪಿ ಸಿಂಪಡಿಸಿ.';
  } else if (/(^|\s)ಹತ್ತಿ/.test(t)) {
    const u = Math.round(25 * acres);
    intentTag = `Cotton Care (${acres} Acres)`;
    wHead = `Irrigate ${60 * acres} Mins Total`;
    wDet = `Run drip/furrow 60 mins/acre (${acres} acres) in the morning.`;
    fHead = `${u} kg Urea (Split Dose)`;
    fDet = `Apply ${u} kg Urea (${acres} acres) near root zone in moist soil.`;
    lastSpokenAdvice = `ನಿಮ್ಮ ${acres} ಎಕರೆ ಹತ್ತಿ ಬೆಳೆಗೆ ಇಂದು ಬೆಳಿಗ್ಗೆ ಒಟ್ಟು ${60 * acres} ನಿಮಿಷ ನೀರು ಹಾಯಿಸಿ ಮತ್ತು ಒಟ್ಟು ${u} ಕೆಜಿ ಯೂರಿಯಾ ಗೊಬ್ಬರ ಹಾಕಿ.`;
  } else {
    const u = Math.round(10 * acres), d = Math.round(20 * acres);
    intentTag = `Fertilizer Dosage (${acres} Acres)`;
    wHead = `Irrigate ${45 * acres} Mins Total`;
    wDet = `45 mins/acre (${acres} acres) in the morning if soil is dry.`;
    fHead = `${u} kg Urea + ${d} kg DAP`;
    fDet = `10 kg Urea + 20 kg DAP per acre (${u} kg Urea + ${d} kg DAP total for ${acres} acres).`;
    lastSpokenAdvice = `ನಿಮ್ಮ ${acres} ಎಕರೆ ತೊಗರಿ ಬೆಳೆಗೆ ಒಟ್ಟು ${u} ಕೆಜಿ ಯೂರಿಯಾ ಮತ್ತು ${d} ಕೆಜಿ ಡಿಎಪಿ ಗೊಬ್ಬರವನ್ನು ತೇವಾಂಶವಿರುವ ಮಣ್ಣಿನಲ್ಲಿ ಹಾಕಿ.`;
  }

  document.getElementById('resultSection').classList.add('show');
  document.getElementById('spokenResponseText').textContent = lastSpokenAdvice;
  document.getElementById('waterHeadline').textContent = wHead;
  document.getElementById('waterDetail').textContent = wDet;
  document.getElementById('fertHeadline').textContent = fHead;
  document.getElementById('fertDetail').textContent = fDet;

  const chips = [intentTag, 'ಕನ್ನಡ (Kannada)', `Kalaburagi ${liveWeather.maxTemp}°C`];
  if (mediaState.soilType) chips.push(`Predicted: ${mediaState.soilType}`);
  if (mediaState.summary) chips.push(mediaState.summary);
  document.getElementById('contextChips').innerHTML = chips.map(c => `<span class="chip">${c}</span>`).join('');
  speakKannada(lastSpokenAdvice);
}

function speakKannada(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  setTimeout(() => {
    const knVoice = window.speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith('kn'));
    const u = new SpeechSynthesisUtterance(text);
    if (knVoice) u.voice = knVoice;
    u.lang = 'kn-IN';
    u.rate = 0.96;
    window.speechSynthesis.resume();
    window.speechSynthesis.speak(u);
  }, 450);
}

function replayVoice() { if (lastSpokenAdvice) speakKannada(lastSpokenAdvice); }

function handleMedia(event, type) {
  const file = event.target.files.item(0);
  if (!file) return;
  mediaState.fileName = file.name;
  document.getElementById('mediaPreviewBox').classList.add('show');
  document.getElementById('mediaTitle').textContent = `${type === 'image' ? 'Photo' : 'Video'}: ${file.name}`;
  const img = document.getElementById('previewImg'), vid = document.getElementById('previewVid'), tag = document.getElementById('mediaAnalysisTag');
  const url = URL.createObjectURL(file);
  if (type === 'image') {
    vid.classList.add('hidden'); img.classList.remove('hidden'); img.src = url;
    img.onload = () => analyzeFrame(img, type, tag);
  } else {
    img.classList.add('hidden'); vid.classList.remove('hidden'); vid.src = url;
    vid.onloadeddata = () => { vid.currentTime = Math.min(1, vid.duration / 2); };
    vid.onseeked = () => analyzeFrame(vid, type, tag);
  }
}

function analyzeFrame(el, type, tag) {
  const c = document.getElementById('analysisCanvas'), ctx = c.getContext('2d');
  ctx.drawImage(el, 0, 0, 100, 100);
  const d = ctx.getImageData(0, 0, 100, 100).data;
  let y = 0, g = 0, dark = 0, red = 0, spots = 0, minX = 100, maxX = 0, minY = 100, maxY = 0;
  for (let i = 0; i < d.length; i += 4) {
    const px = (i / 4) % 100, py = Math.floor((i / 4) / 100);
    const r = d.at(i), gr = d.at(i + 1), b = d.at(i + 2);
    const isLeafPx = (r > 135 && gr > 115 && b < 100 && Math.abs(r - gr) < 55) || (gr > r + 12 && gr > b + 12);
    if (isLeafPx) { if (px < minX) minX = px; if (px > maxX) maxX = px; if (py < minY) minY = py; if (py > maxY) maxY = py; }
    if (r > 135 && gr > 115 && b < 100 && Math.abs(r - gr) < 55) y++;
    else if (gr > r + 12 && gr > b + 12) g++;
    else if (r > gr + 35 && r > b + 45 && r > 100) red++;
    else if (r < 65 && gr < 60 && b < 60) dark++;
    if (r > 70 && r < 140 && gr > 45 && gr < 100 && b < 60) spots++;
  }
  const fn = mediaState.fileName.toLowerCase();
  const nameHasLeaf = fn.includes('leaf') || fn.includes('plant') || fn.includes('tree') || fn.includes('crop') || fn.includes('guava') || fn.includes('gava') || fn.includes('cotton') || fn.includes('toor') || fn.includes('tur') || fn.includes('togar') || fn.includes('mango') || fn.includes('banana') || fn.includes('neem') || fn.includes('ಎಲೆ');
  const nameHasSoil = fn.includes('soil') || fn.includes('mud') || fn.includes('land') || fn.includes('ಮಣ್ಣು');
  const isLeaf = !nameHasSoil && (nameHasLeaf || g > 800 || y > 250);
  const leafState = (y > 200 || fn.includes('yellow')) ? 'yellow' : (spots > 1600 || fn.includes('spot')) ? 'spot' : 'healthy';
  const ratio = Math.max(1, maxX - minX) / Math.max(1, maxY - minY);
  const guessedPlant = ratio > 1.25 ? { en: 'Tur Dal (Togari) Leaf (ತೊಗರಿ ಎಲೆ)', kn: 'ತೊಗರಿ ಎಲೆ' } : ratio < 0.72 ? { en: 'Guava Leaf (ಪೇರಲೆ ಎಲೆ)', kn: 'ಪೇರಲೆ ಎಲೆ' } : { en: 'Cotton Leaf (ಹತ್ತಿ ಎಲೆ)', kn: 'ಹತ್ತಿ ಎಲೆ' };
  mediaState.guessedPlant = guessedPlant;
  const plant = detectPlantType('');
  const isRedSoil = !isLeaf && red > 2000 && red > dark;
  const wetSoil = !isLeaf && dark > 2200;
  const soilType = isRedSoil ? 'Red Soil (ಕೆಂಪು ಮಣ್ಣು)' : wetSoil ? 'Black Soil (ಕಪ್ಪು ಮಣ್ಣು)' : null;
  mediaState = {
    type, fileName: mediaState.fileName, isLeaf, leafState, soilType, guessedPlant,
    summary: isLeaf
      ? (leafState === 'yellow' ? `Visual: ${plant.en} • Yellowing Stress` : leafState === 'spot' ? `Visual: ${plant.en} • Leaf Spot Risk` : `Visual: ${plant.en} • Healthy Canopy`)
      : isRedSoil ? 'Visual: Red Soil → Best: Groundnut, Bajra, Moong' : wetSoil ? 'Visual: Black Soil → Best: Tur Dal, Cotton, Chickpea' : 'Visual: Field sample attached'
  };
  tag.textContent = mediaState.summary;
}

function clearMedia() {
  mediaState = { type: null, fileName: '', summary: null, soilType: null, guessedPlant: null, isLeaf: false, leafState: 'healthy' };
  document.getElementById('mediaPreviewBox').classList.remove('show');
  document.getElementById('imageInput').value = '';
  document.getElementById('videoInput').value = '';
}
