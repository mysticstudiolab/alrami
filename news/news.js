(() => {
  // TODO: 실제 구현 단계에서 Supabase Edge Function 호출로 교체 예정 (news/CLAUDE.md 참고, 아직 네이버 API/Supabase 미연결)
  const MOCK_ECONOMY_NEWS = [
    {
      title: '코스피, 외국인 매수세에 힘입어 2,650선 회복',
      description: '외국인 투자자의 순매수가 이어지며 코스피가 전 거래일 대비 상승 마감했다. 반도체 업종이 상승세를 주도했다.',
      link: 'https://example.com/news/economy/1',
      pubDate: '2026-07-24T06:10:00+09:00'
    },
    {
      title: '한국은행, 기준금리 3.50%로 동결',
      description: '한국은행 금융통화위원회는 물가 안정과 경기 흐름을 고려해 기준금리를 현 수준에서 유지하기로 결정했다.',
      link: 'https://example.com/news/economy/2',
      pubDate: '2026-07-24T05:45:00+09:00'
    },
    {
      title: '원/달러 환율, 1,320원대 초반에서 등락',
      description: '미 연준의 통화정책 발표를 앞두고 원/달러 환율이 좁은 범위에서 움직이며 관망세가 짙어지고 있다.',
      link: 'https://example.com/news/economy/3',
      pubDate: '2026-07-24T05:20:00+09:00'
    },
    {
      title: '정부, 하반기 경제정책방향 발표…내수 회복에 방점',
      description: '기획재정부는 내수 진작과 수출 경쟁력 강화를 축으로 한 하반기 경제정책방향을 발표했다.',
      link: 'https://example.com/news/economy/4',
      pubDate: '2026-07-23T22:00:00+09:00'
    },
    {
      title: '주요 대기업, 2분기 실적 발표 잇달아…시장 예상치 상회',
      description: '주요 제조·IT 기업들이 2분기 실적을 발표하며 시장 예상치를 웃도는 성적을 거뒀다고 밝혔다.',
      link: 'https://example.com/news/economy/5',
      pubDate: '2026-07-23T20:30:00+09:00'
    }
  ];

  const ORDINAL_LABELS = ['첫번째', '두번째', '세번째', '네번째', '다섯번째'];

  let currentUtterance = null;

  function fetchRecentNews(keyword, count = 5) {
    // TODO: keyword는 실제 Edge Function 연동 전까지 무시되고 mock 데이터만 반환 (news/CLAUDE.md 참고)
    return Promise.resolve(MOCK_ECONOMY_NEWS.slice(0, count));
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
      titleEl.textContent = item.title;

      const descEl = document.createElement('p');
      descEl.className = 'news-card-desc';
      descEl.textContent = item.description;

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
