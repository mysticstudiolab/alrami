(() => {
  const ORDINAL_LABELS = ['첫번째', '두번째', '세번째', '네번째', '다섯번째'];

  let currentUtterance = null;

  function fetchRecentNews(keyword) {
    return fetch(SUPABASE_NEWS_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        apikey: SUPABASE_ANON_KEY
      },
      body: JSON.stringify({ keyword })
    })
      .then(res => res.json())
      .then(data => data.items || []);
  }

  function stripHtmlTags(str) {
    if (!str) return '';
    return str.replace(/<\/?[^>]+(>|$)/g, '');
  }

  function buildBriefingText(items) {
    return items
      .map((item, idx) => {
        const ordinal = ORDINAL_LABELS[idx] || `${idx + 1}번째`;
        return `${ordinal} 뉴스, ${item.title}.`;
      })
      .join(' ');
  }

  function formatPubDate(isoString) {
    const date = new Date(isoString);
    return date.toLocaleString('ko-KR', {
      month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  }

  function renderNewsList(items) {
    const listEl = document.getElementById('news-list');
    if (!listEl) return;

    listEl.innerHTML = '';

    items.forEach(item => {
      const card = document.createElement('li');
      card.className = 'news-card';

      const titleEl = document.createElement('h3');
      titleEl.className = 'news-card-title';
      titleEl.textContent = stripHtmlTags(item.title);

      const descEl = document.createElement('p');
      descEl.className = 'news-card-desc';
      descEl.textContent = stripHtmlTags(item.description);

      const metaEl = document.createElement('div');
      metaEl.className = 'news-card-meta';

      const dateEl = document.createElement('span');
      dateEl.className = 'news-card-date';
      dateEl.textContent = formatPubDate(item.pubDate);

      const linkEl = document.createElement('a');
      linkEl.className = 'news-card-link';
      linkEl.href = item.link;
      linkEl.target = '_blank';
      linkEl.rel = 'noopener noreferrer';
      linkEl.textContent = '원문보기';

      metaEl.appendChild(dateEl);
      metaEl.appendChild(linkEl);

      card.appendChild(titleEl);
      card.appendChild(descEl);
      card.appendChild(metaEl);
      listEl.appendChild(card);
    });
  }

  function renderNewsLoading() {
    const listEl = document.getElementById('news-list');
    if (!listEl) return;
    listEl.innerHTML = '';

    const loadingEl = document.createElement('li');
    loadingEl.className = 'news-loading';
    loadingEl.textContent = '불러오는 중...';
    listEl.appendChild(loadingEl);
  }

  function renderNewsBriefing(items) {
    const container = document.getElementById('ringing-news-briefing');
    if (!container) return;

    container.innerHTML = '';

    if (!items || items.length === 0) {
      container.classList.add('hidden');
      return;
    }

    const list = document.createElement('ul');
    list.className = 'news-list';

    items.forEach(item => {
      const card = document.createElement('li');
      card.className = 'news-card';

      const titleEl = document.createElement('h3');
      titleEl.className = 'news-card-title';
      titleEl.textContent = item.title;

      const descEl = document.createElement('p');
      descEl.className = 'news-card-desc';
      descEl.textContent = item.description;

      card.appendChild(titleEl);
      card.appendChild(descEl);
      list.appendChild(card);
    });

    container.appendChild(list);
    container.classList.remove('hidden');
  }

  function speakBriefing(text) {
    if (!text || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ko-KR';
    currentUtterance = utterance;
    window.speechSynthesis.speak(utterance);
  }

  function stopBriefing() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    currentUtterance = null;
  }

  function initNewsFeature() {
    const btn = document.getElementById('news-btn');
    const container = document.getElementById('news-container');
    if (!btn || !container) return;

    btn.addEventListener('click', () => {
      const willShow = container.classList.contains('hidden');
      container.classList.toggle('hidden');
      if (willShow) {
        renderNewsLoading();
        fetchRecentNews('경제').then(renderNewsList);
      }
    });
  }

  window.newsFeature = {
    fetchRecentNews,
    buildBriefingText,
    renderNewsBriefing,
    speakBriefing,
    stopBriefing
  };

  initNewsFeature();
})();
