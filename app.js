let recognition = null;
let isListening = false;
let lastSpokenAdvice = '';
let liveWeather = { rain24h: 0, maxTemp: 31 };
let mediaState = { type: null, summary: null, yellowing: false, wetSoil: false };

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
    document.getElementById('statusBadge').textContent = 'Use Edge/Chrome or tap a command below';
    return;
  }
  if (isListening && recognition) {
    recognition.stop();
    return;
  }
  recognition = new SR();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'kn-IN';

  recognition.onstart = () => {
    isListening = true;
    document.getElementById('micBtn').classList.add('on');
    document.getElementById('micLabel').textContent = 'Stop';
    document.getElementById('statusBadge').textContent = 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ (Listening)...';
  };
  recognition.onresult = (e) => {
    let out = '';
    for (let i = 0; i < e.results.length; i++) {
      out += e.results.item(i).item(0).transcript;
    }
    document.getElementById('transcriptInput').value = out;
    document.getElementById('statusBadge').textContent = 'Captured — press SEND';
  };
  recognition.onerror = (e) => {
    isListening = false;
    document.getElementById('micBtn').classList.remove('on');
    document.getElementById('micLabel').textContent = 'Speak';
    document.getElementById('statusBadge').textContent = 'Mic: ' + e.error;
  };
  recognition.onend = () => {
    isListening = false;
    document.getElementById('micBtn').classList.remove('on');
    document.getElementById('micLabel').textContent = 'Speak';
  };
  try {
    recognition.start();
  } catch (err) {
    document.getElementById('statusBadge').textContent = 'Click Speak again';
  }
}

function submitQuery() {
  if (isListening && recognition) recognition.stop();
  const raw = document.getElementById('transcriptInput').value.trim();
  if (!raw) return alert('ಮೈಕ್ ಒತ್ತಿ ಮಾತನಾಡಿ ಅಥವಾ ಕೆಳಗಿನ ಮಾದರಿ ಪ್ರಶ್ನೆ ಆಯ್ಕೆಮಾಡಿ.');
  document.getElementById('statusBadge').textContent = 'Processed';
  const t = raw.toLowerCase();

  let acres = 2;
  const m = t.match(/(\d+(\.\d+)?)\s*(acre|acres|ಎಕರೆ|ಎಕ್ಕರೆ)/i);
  if (m) acres = parseFloat(m.at(1));
  else if (t.includes('ಮೂರು')) acres = 3;
  else if (t.includes('ಒಂದು')) acres = 1;

  let wHead, wDet, fHead, fDet, intentTag;

  // 1. Greeting
  if ((t.includes('ನಮಸ್ಕಾರ') || t.includes('ಹೇಗಿದ್ದೀರಿ') || t.includes('ಚೆನ್ನಾಗಿದ್ದೀರಿ') || t.includes('hello')) && t.length < 35) {
    intentTag = 'Greeting (ನಮಸ್ಕಾರ)';
    wHead = 'KrishiVani Ready';
    wDet = `Kalaburagi Live: ${liveWeather.maxTemp}°C, 24h Rain: ${liveWeather.rain24h}mm.`;
    fHead = 'Ask About Crop, Rain, or Fertilizer';
    fDet = 'Speak your crop name, acres, or attach a leaf photo/video.';
    lastSpokenAdvice = 'ನಮಸ್ಕಾರ ರೈತರೇ! ನಾನು ಚೆನ್ನಾಗಿದ್ದೇನೆ. ನಿಮ್ಮ ಬೆಳೆ, ಮಳೆ ಅಥವಾ ಗೊಬ್ಬರದ ಬಗ್ಗೆ ಏನು ಸಹಾಯ ಬೇಕು ಕೇಳಿ.';
  }
  // 2. Why is it not raining?
  else if (t.includes('ಯಾಕೆ ಬರುತ್ತಿಲ್ಲ') || t.includes('ಯಾಕೆ ಬರ್ತಿಲ್ಲ') || t.includes('ಮಳೆ ಯಾಕೆ')) {
    intentTag = 'Weather / Why No Rain';
    wHead = `Dry Spell (${liveWeather.maxTemp}°C)`;
    wDet = 'Kalyana Karnataka is in a semi-arid dry phase with low humidity and westerly winds.';
    fHead = 'Conserve Soil Moisture';
    fDet = 'Do inter-cultivation (ಎಡೆಕುಂಟೆ) to close black soil cracks and apply light morning irrigation.';
    lastSpokenAdvice = `ಕಲಬುರಗಿ ಭಾಗದಲ್ಲಿ ಒಣ ಹವೆ ಮತ್ತು ಬಿಸಿಲು ${liveWeather.maxTemp} ಡಿಗ್ರಿ ಇರುವುದರಿಂದ ಮಳೆ ತಡವಾಗಿದೆ. ಕಪ್ಪು ಮಣ್ಣಿನ ತೇವಾಂಶ ಉಳಿಸಲು ಎಡೆಕುಂಟೆ ಹೊಡೆಯಿರಿ ಮತ್ತು ಬೆಳಿಗ್ಗೆ ಹಗುರವಾಗಿ ನೀರು ಹಾಯಿಸಿ.`;
  }
  // 3. What if it rains?
  else if (t.includes('ಮಳೆ ಬಂದರೆ') || t.includes('ಮಳೆ ಬಂದ್ರೆ') || t.includes('ನಿನ್ನೆ ಮಳೆ') || mediaState.wetSoil) {
    intentTag = 'What If It Rains (ಮಳೆ ಬಂದರೆ)';
    wHead = 'Skip Irrigation (0 Mins)';
    wDet = 'Deep black soil holds rainwater for 4–5 days. Drain excess standing water to prevent root rot.';
    fHead = 'Delay Fertilizer Until Rain Stops';
    fDet = 'Do not apply Urea during heavy rain; apply after rain stops in moist soil.';
    lastSpokenAdvice = 'ಮಳೆ ಬಂದರೆ ಕಪ್ಪು ಮಣ್ಣಿನಲ್ಲಿ ತೇವಾಂಶ ಚೆನ್ನಾಗಿ ನಿಲ್ಲುತ್ತದೆ. ಆದ್ದರಿಂದ 4 ದಿನ ನೀರು ಹಾಯಿಸಬೇಡಿ, ಹೊಲದಲ್ಲಿ ನೀರು ನಿಲ್ಲದಂತೆ ಬಸಿಗಾಲುವೆ ಮಾಡಿ, ಮತ್ತು ಮಳೆ ನಿಂತ ನಂತರ ಗೊಬ್ಬರ ಹಾಕಿ.';
  }
  // 4. Where to apply fertilizer?
  else if (t.includes('ಎಲ್ಲಿ ಹಾಕಬೇಕು') || t.includes('ಎಲ್ಲಿ')) {
    intentTag = 'Where to Apply (ಎಲ್ಲಿ ಹಾಕಬೇಕು)';
    wHead = 'Apply in Moist Soil Bands';
    wDet = 'Keep soil slightly moist before fertilizer application for quick root absorption.';
    fHead = '5 cm Away From Plant Stem';
    fDet = 'Place fertilizer in furrows 5 cm away from the stem and cover with soil. Never broadcast on dry surface.';
    lastSpokenAdvice = 'ಗೊಬ್ಬರವನ್ನು ಗಿಡದ ಬುಡಕ್ಕೆ ತಾಗಿಸದೆ, 5 ಸೆಂಟಿಮೀಟರ್ ದೂರದಲ್ಲಿ ತೇವಾಂಶವಿರುವ ಮಣ್ಣಿನ ಸಾಲುಗಳಲ್ಲಿ ಹಾಕಿ ಮಣ್ಣು ಮುಚ್ಚಿ. ಒಣ ಮಣ್ಣಿನ ಮೇಲೆ ಚೆಲ್ಲಬೇಡಿ.';
  }
  // 5. Which fertilizer to apply?
  else if (t.includes('ಯಾವ ಗೊಬ್ಬರ')) {
    intentTag = 'Which Fertilizer (ಯಾವ ಗೊಬ್ಬರ)';
    wHead = 'Balanced NPK for Black Soil';
    wDet = 'Black soil needs Phosphorus (DAP) for root & pod strength in Tur Dal.';
    fHead = 'DAP + Urea (or 2% DAP Spray)';
    fDet = 'Use DAP (18:46:0) + light Urea for Tur Dal; use split Urea + MgSO4 for Cotton.';
    lastSpokenAdvice = 'ಕಪ್ಪು ಮಣ್ಣಿನ ತೊಗರಿ ಬೆಳೆಗೆ ಡಿಎಪಿ (DAP) ಮತ್ತು ಸ್ವಲ್ಪ ಯೂರಿಯಾ ಗೊಬ್ಬರ ಅತ್ಯುತ್ತಮವಾಗಿದೆ. ಹೂವು ಮತ್ತು ಕಾಯಿ ಕಟ್ಟುವ ಹಂತದಲ್ಲಿ 2% ಡಿಎಪಿ ದ್ರಾವಣ ಸಿಂಪಡಿಸಿ.';
  }
  // 6. Wilting / Cut crop?
  else if (t.includes('ಬಾಡುತ್ತಿ') || t.includes('ಬಾಡಿದೆ') || t.includes('ಕಟ್ ಮಾಡ')) {
    intentTag = 'Crop Rescue (ಬೆಳೆ ಬಾಡುತ್ತಿದೆ)';
    wHead = 'Irrigate 90 Mins (45m/acre)';
    wDet = 'Do NOT cut the crop. Give light protective furrow/drip watering early morning.';
    fHead = '2% DAP Foliar Spray';
    fDet = 'Spray 20g DAP per liter of water on leaves to revive wilted Tur Dal plants.';
    lastSpokenAdvice = 'ದಯವಿಟ್ಟು ಬೆಳೆಯನ್ನು ಕಟ್ ಮಾಡಬೇಡಿ, ತೊಗರಿ ಮತ್ತೆ ಚೇತರಿಸಿಕೊಳ್ಳುತ್ತದೆ. ಇಂದು ಬೆಳಿಗ್ಗೆ ಪ್ರತಿ ಎಕರೆಗೆ 45 ನಿಮಿಷ ಹಗುರವಾಗಿ ನೀರು ಹಾಯಿಸಿ ಮತ್ತು ಎಲೆಗಳ ಮೇಲೆ 2% ಡಿಎಪಿ ಸಿಂಪಡಿಸಿ.';
  }
  // 7. Yellow leaves / Cotton care
  else if (t.includes('ಹಳದಿ') || mediaState.yellowing || /(^|\s)ಹತ್ತಿ/.test(t)) {
    const u = Math.round(25 * acres);
    intentTag = 'Cotton / Yellow Leaves';
    wHead = `Irrigate ${60 * acres} Mins Total`;
    wDet = `Run drip/furrow 60 mins/acre (${acres} acres) in the morning.`;
    fHead = `${u} kg Urea + MgSO4 Spray`;
    fDet = `Apply ${u} kg Urea (${acres} acres) + 1% Magnesium Sulphate spray for green leaf recovery.`;
    lastSpokenAdvice = `ನಿಮ್ಮ ${acres} ಎಕರೆ ಹತ್ತಿ ಬೆಳೆಗೆ ಇಂದು ಬೆಳಿಗ್ಗೆ ಒಟ್ಟು ${60 * acres} ನಿಮಿಷ ನೀರು ಹಾಯಿಸಿ. ಎಲೆ ಹಳದಿಯಾಗುವುದನ್ನು ತಡೆಯಲು ಒಟ್ಟು ${u} ಕೆಜಿ ಯೂರಿಯಾ ಮತ್ತು ಮೆಗ್ನೀಶಿಯಮ್ ಸಲ್ಫೇಟ್ ಸಿಂಪಡಿಸಿ.`;
  }
  // 8. How much fertilizer / default crop dosage
  else {
    const u = Math.round(10 * acres), d = Math.round(20 * acres);
    intentTag = `Fertilizer Dosage (${acres} Acres)`;
    wHead = `Irrigate ${45 * acres} Mins Total`;
    wDet = `45 mins/acre (${acres} acres) in the morning if soil is dry.`;
    fHead = `${u} kg Urea + ${d} kg DAP`;
    fDet = `10 kg Urea + 20 kg DAP per acre (${u} kg Urea + ${d} kg DAP total for ${acres} acres).`;
    lastSpokenAdvice = `ನಿಮ್ಮ ${acres} ಎಕರೆ ತೊಗರಿ ಬೆಳೆಗೆ ಪ್ರತಿ ಎಕರೆಗೆ 10 ಕೆಜಿ ಯೂರಿಯಾ ಮತ್ತು 20 ಕೆಜಿ ಡಿಎಪಿಯಂತೆ, ಒಟ್ಟು ${u} ಕೆಜಿ ಯೂರಿಯಾ ಮತ್ತು ${d} ಕೆಜಿ ಡಿಎಪಿ ಗೊಬ್ಬರವನ್ನು ತೇವಾಂಶವಿರುವ ಮಣ್ಣಿನಲ್ಲಿ ಹಾಕಿ.`;
  }

  document.getElementById('resultSection').classList.add('show');
  document.getElementById('spokenResponseText').textContent = lastSpokenAdvice;
  document.getElementById('waterHeadline').textContent = wHead;
  document.getElementById('waterDetail').textContent = wDet;
  document.getElementById('fertHeadline').textContent = fHead;
  document.getElementById('fertDetail').textContent = fDet;

  const chips = [intentTag, 'ಕನ್ನಡ (Kannada)', `Kalaburagi ${liveWeather.maxTemp}°C`];
  if (mediaState.summary) chips.push(mediaState.summary);
  document.getElementById('contextChips').innerHTML = chips.map(c => `<span class="chip">${c}</span>`).join('');
  speakKannada(lastSpokenAdvice);
}

function speakKannada(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const voices = window.speechSynthesis.getVoices();
  const knVoice = voices.find(v => v.lang.toLowerCase().startsWith('kn'));
  const u = new SpeechSynthesisUtterance(text);
  if (knVoice) u.voice = knVoice;
  u.lang = 'kn-IN';
  u.rate = 0.94;
  window.speechSynthesis.speak(u);
}

function replayVoice() {
  if (lastSpokenAdvice) speakKannada(lastSpokenAdvice);
}

function loadSample(num) {
  const samples = {
    1: 'ನಮಸ್ಕಾರ, ಹೇಗಿದ್ದೀರಿ?',
    2: 'ಮಳೆ ಯಾಕೆ ಬರುತ್ತಿಲ್ಲ?',
    3: 'ಮಳೆ ಬಂದರೆ ತೊಗರಿಗೆ ಏನು ಮಾಡಬೇಕು?',
    4: 'ಎರಡು ಎಕರೆ ತೊಗರಿಗೆ ಎಷ್ಟು ಗೊಬ್ಬರ ಹಾಕಬೇಕು?',
    5: 'ಕಪ್ಪು ಮಣ್ಣಿನ ತೊಗರಿಗೆ ಯಾವ ಗೊಬ್ಬರ ಒಳ್ಳೆಯದು?',
    6: 'ಗೊಬ್ಬರವನ್ನು ಗಿಡದ ಎಲ್ಲಿ ಹಾಕಬೇಕು?',
    7: 'ಮಳೆ ಇಲ್ಲದೆ ತೊಗರಿ ಬಾಡುತ್ತಿದೆ, ಕಟ್ ಮಾಡಲಾ?',
    8: 'ಹತ್ತಿ ಎಲೆಗಳು ಹಳದಿಯಾಗಿವೆ, ಏನು ಮಾಡಲಿ?'
  };
  document.getElementById('transcriptInput').value = samples[num];
  document.getElementById('statusBadge').textContent = 'Sample loaded — press SEND';
}

function handleMedia(event, type) {
  const file = event.target.files.item(0);
  if (!file) return;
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
  let y = 0, g = 0, dark = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d.at(i) > 130 && d.at(i+1) > 120 && d.at(i+2) < 95 && Math.abs(d.at(i)-d.at(i+1)) < 45) y++;
    else if (d.at(i+1) > d.at(i)+15 && d.at(i+1) > d.at(i+2)+15) g++;
    else if (d.at(i) < 75 && d.at(i+1) < 70 && d.at(i+2) < 70) dark++;
  }
  const yellowing = y > g * 0.45 && y > 600, wetSoil = dark > 3500;
  mediaState = {
    type, yellowing, wetSoil,
    summary: yellowing ? 'Visual: Leaf yellowing detected' : wetSoil ? 'Visual: Wet black soil detected' : 'Visual: Healthy green canopy'
  };
  tag.textContent = mediaState.summary;
}

function clearMedia() {
  mediaState = { type: null, summary: null, yellowing: false, wetSoil: false };
  document.getElementById('mediaPreviewBox').classList.remove('show');
  document.getElementById('imageInput').value = '';
  document.getElementById('videoInput').value = '';
}
