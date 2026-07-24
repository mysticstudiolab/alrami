(() => {
  const STORAGE_KEY = 'simple-alarm-app:alarms';
  const DAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];

  const currentTimeEl = document.getElementById('current-time');
  const currentDateEl = document.getElementById('current-date');
  const timeInput = document.getElementById('alarm-time-input');
  const labelInput = document.getElementById('alarm-label-input');
  const daysPicker = document.getElementById('days-picker');
  const addBtn = document.getElementById('add-alarm-btn');
  const listEl = document.getElementById('alarm-list');
  const emptyMsg = document.getElementById('empty-msg');

  const overlay = document.getElementById('ringing-overlay');
  const ringingLabel = document.getElementById('ringing-label');
  const ringingTime = document.getElementById('ringing-time');
  const ringingNewsBriefing = document.getElementById('ringing-news-briefing');
  const snoozeBtn = document.getElementById('snooze-btn');
  const stopBtn = document.getElementById('stop-btn');
  const toastContainer = document.getElementById('pre-alarm-toast-container');

  const PRE_ALARM_OFFSETS_MIN = [60, 30, 15, 5];
  const ALARM_NEWS_KEYWORD = '경제';
  const ALARM_NEWS_COUNT = 3;

  let selectedDays = new Set();
  let alarms = loadAlarms();
  let firedThisMinute = new Set();
  let firedPreAlarmThisMinute = new Set();
  let audioCtx = null;
  let ringInterval = null;
  let currentRingingAlarm = null;

  function loadAlarms() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveAlarms() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(alarms));
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  function formatTimeHM(h, m) { return `${pad(h)}:${pad(m)}`; }

  function updateClock() {
    const now = new Date();
    currentTimeEl.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    currentDateEl.textContent = now.toLocaleDateString('ko-KR', {
      year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
    });

    const hm = formatTimeHM(now.getHours(), now.getMinutes());
    if (now.getSeconds() === 0) {
      firedThisMinute.clear();
      firedPreAlarmThisMinute.clear();
      try {
        checkPreAlarmNotifications(now);
      } catch (e) {
        console.error('사전 알림 기능 오류:', e);
      }
      checkAlarms(now, hm);
    }
  }

  function checkPreAlarmNotifications(now) {
    if (!toastContainer) return;

    for (const offsetMin of PRE_ALARM_OFFSETS_MIN) {
      const target = new Date(now.getTime() + offsetMin * 60000);
      const targetHm = formatTimeHM(target.getHours(), target.getMinutes());
      const targetDow = target.getDay();

      for (const alarm of alarms) {
        if (!alarm.enabled) continue;
        if (alarm.time !== targetHm) continue;
        if (alarm.days.length > 0 && !alarm.days.includes(targetDow)) continue;

        const key = alarm.id + ':' + offsetMin;
        if (firedPreAlarmThisMinute.has(key)) continue;
        firedPreAlarmThisMinute.add(key);
        showPreAlarmToast(alarm, offsetMin);
      }
    }
  }

  function formatOffsetLabel(offsetMin) {
    return offsetMin >= 60 ? `${offsetMin / 60}시간` : `${offsetMin}분`;
  }

  function showPreAlarmToast(alarm, offsetMin) {
    const toast = document.createElement('div');
    toast.className = 'pre-alarm-toast';
    toast.textContent = `${formatOffsetLabel(offsetMin)} 후 "${alarm.label || '알람'}"(${alarm.time})이 울립니다`;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('hide');
      toast.addEventListener('animationend', () => toast.remove(), { once: true });
    }, 5000);
  }

  function checkAlarms(now, hm) {
    if (currentRingingAlarm) return;
    const dow = now.getDay();
    for (const alarm of alarms) {
      if (!alarm.enabled) continue;
      if (alarm.time !== hm) continue;
      if (firedThisMinute.has(alarm.id)) continue;
      if (alarm.days.length > 0 && !alarm.days.includes(dow)) continue;
      firedThisMinute.add(alarm.id);
      ringAlarm(alarm);
      break;
    }
  }

  function ringAlarm(alarm) {
    currentRingingAlarm = alarm;
    ringingLabel.textContent = alarm.label || '알람';
    ringingTime.textContent = alarm.time;
    overlay.classList.remove('hidden');
    startSound();

    if (alarm.days.length === 0) {
      alarm.enabled = false;
      saveAlarms();
      renderAlarms();
    }

    loadAlarmNewsBriefing();
  }

  function loadAlarmNewsBriefing() {
    if (!window.newsFeature) return;

    Promise.resolve()
      .then(() => window.newsFeature.fetchRecentNews(ALARM_NEWS_KEYWORD, ALARM_NEWS_COUNT))
      .then(items => {
        window.newsFeature.renderNewsBriefing(items);
        const text = window.newsFeature.buildBriefingText(items);
        window.newsFeature.speakBriefing(text);
      })
      .catch(e => {
        console.error('뉴스 브리핑 로드 실패:', e);
      });
  }

  function startSound() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      playBeep();
      ringInterval = setInterval(playBeep, 900);
    } catch (e) {
      // audio unavailable, overlay still shows visually
    }
  }

  function playBeep() {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.3, audioCtx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.5);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.55);
  }

  function stopSound() {
    if (ringInterval) {
      clearInterval(ringInterval);
      ringInterval = null;
    }
  }

  function closeOverlay() {
    overlay.classList.add('hidden');
    stopSound();

    try {
      if (window.newsFeature) window.newsFeature.stopBriefing();
    } catch (e) {
      console.error('뉴스 브리핑 정지 실패:', e);
    }
    if (ringingNewsBriefing) ringingNewsBriefing.classList.add('hidden');

    currentRingingAlarm = null;
  }

  stopBtn.addEventListener('click', closeOverlay);

  snoozeBtn.addEventListener('click', () => {
    const alarm = currentRingingAlarm;
    closeOverlay();
    if (!alarm) return;
    const snoozeTime = new Date(Date.now() + 5 * 60 * 1000);
    const snoozed = {
      id: 'snooze-' + Date.now(),
      time: formatTimeHM(snoozeTime.getHours(), snoozeTime.getMinutes()),
      label: (alarm.label || '알람') + ' (연기됨)',
      days: [],
      enabled: true
    };
    alarms.push(snoozed);
    saveAlarms();
    renderAlarms();
  });

  daysPicker.querySelectorAll('.day-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const day = Number(btn.dataset.day);
      if (selectedDays.has(day)) {
        selectedDays.delete(day);
        btn.classList.remove('selected');
      } else {
        selectedDays.add(day);
        btn.classList.add('selected');
      }
    });
  });

  addBtn.addEventListener('click', () => {
    const time = timeInput.value;
    if (!time) {
      timeInput.focus();
      return;
    }
    const alarm = {
      id: 'alarm-' + Date.now(),
      time,
      label: labelInput.value.trim(),
      days: Array.from(selectedDays).sort(),
      enabled: true
    };
    alarms.push(alarm);
    saveAlarms();
    renderAlarms();

    labelInput.value = '';
    selectedDays.clear();
    daysPicker.querySelectorAll('.day-btn').forEach(b => b.classList.remove('selected'));
  });

  function renderAlarms() {
    alarms.sort((a, b) => a.time.localeCompare(b.time));
    listEl.innerHTML = '';

    if (alarms.length === 0) {
      emptyMsg.classList.remove('hidden');
    } else {
      emptyMsg.classList.add('hidden');
    }

    for (const alarm of alarms) {
      const li = document.createElement('li');
      li.className = 'alarm-item' + (alarm.enabled ? '' : ' disabled');

      const main = document.createElement('div');
      main.className = 'alarm-main';

      const timeDiv = document.createElement('div');
      timeDiv.className = 'alarm-time';
      timeDiv.textContent = alarm.time;
      main.appendChild(timeDiv);

      if (alarm.label) {
        const labelDiv = document.createElement('div');
        labelDiv.className = 'alarm-label';
        labelDiv.textContent = alarm.label;
        main.appendChild(labelDiv);
      }

      const daysDiv = document.createElement('div');
      daysDiv.className = 'alarm-days';
      daysDiv.textContent = alarm.days.length
        ? alarm.days.map(d => DAY_LABELS[d]).join(', ')
        : '한 번만';
      main.appendChild(daysDiv);

      const controls = document.createElement('div');
      controls.className = 'alarm-controls';

      const toggle = document.createElement('button');
      toggle.className = 'toggle' + (alarm.enabled ? ' on' : '');
      toggle.addEventListener('click', () => {
        alarm.enabled = !alarm.enabled;
        saveAlarms();
        renderAlarms();
      });

      const delBtn = document.createElement('button');
      delBtn.className = 'delete-btn';
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', () => {
        alarms = alarms.filter(a => a.id !== alarm.id);
        saveAlarms();
        renderAlarms();
      });

      controls.appendChild(toggle);
      controls.appendChild(delBtn);

      li.appendChild(main);
      li.appendChild(controls);
      listEl.appendChild(li);
    }
  }

  updateClock();
  setInterval(updateClock, 1000);
  renderAlarms();

  const weatherEl = document.getElementById('weather-info');
  const WEATHER_URL = 'https://api.openweathermap.org/data/2.5/weather?lat=37.5665&lon=126.9780&units=metric&appid=8597de6948db360991c4948a6e008564';

  fetch(WEATHER_URL)
    .then(res => {
      if (!res.ok) throw new Error('요청 실패: ' + res.status);
      return res.json();
    })
    .then(data => {
      const celsius = data.main && data.main.temp;
      if (typeof celsius !== 'number') throw new Error('기온 정보 없음');
      weatherEl.textContent = `서울 현재 기온: ${Math.round(celsius * 10) / 10}°C`;
    })
    .catch(err => {
      weatherEl.textContent = '기온 정보를 불러오지 못했습니다.';
      console.error(err);
    });
})();
