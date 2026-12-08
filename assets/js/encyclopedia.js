// メモ：図鑑の分類・検索・選択。本文はHTMLに置き、JSでは表示する項目を切り替えるだけ。
(() => {
  'use strict';
  const codex = document.querySelector('[data-codex]');
  if (!codex || !window.NYXQSearch) return;

  const entries = [...codex.querySelectorAll('[data-codex-id]')];
  const filters = [...codex.querySelectorAll('[data-codex-filter]')];
  const records = new Map([...codex.querySelectorAll('[data-codex-record]')].map(record => [record.dataset.codexRecord, record]));
  const search = codex.querySelector('#codexSearch');
  const detail = codex.querySelector('#codexDetail');
  const counter = codex.querySelector('[data-codex-count]');
  const empty = codex.querySelector('[data-codex-empty]');
  const noSelection = codex.querySelector('[data-codex-no-selection]');
  const prev = codex.querySelector('[data-codex-prev]');
  const next = codex.querySelector('[data-codex-next]');
  const back = codex.querySelector('[data-codex-back]');
  const narrow = window.matchMedia('(max-width: 900px)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!entries.length || entries.some(entry => !records.has(entry.dataset.codexId))) return;

  const {index, terms, matches} = window.NYXQSearch;
  const keywords = new Map(entries.map(entry => [entry, index(`${entry.dataset.codexSearch} ${records.get(entry.dataset.codexId).textContent}`)]));
  // メモ：共有URLから項目を復元する。通常のUNIVERSE閲覧ではURLを変更しない。
  const initialUrl = new URL(location.href);
  const requested = entries.find(entry => entry.dataset.codexId === initialUrl.searchParams.get('entry'));
  let shareSelection = initialUrl.searchParams.has('entry');
  function updateUrl() {
    if (!shareSelection) return;
    const url = new URL(location.href);
    if (selected) {
      url.searchParams.set('entry', selected.dataset.codexId);
      url.hash = 'encyclopedia';
    } else {
      url.searchParams.delete('entry');
    }
    if (url.href !== location.href) {
      try { history.replaceState(history.state, '', url.href); } catch (_) {}
    }
  }
  let category = 'all';
  let selected = requested || null;
  let visible = entries;

  function scrollTo(element) {
    element.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' });
  }

  function select(entry, jump = false) {
    selected = entry || null;
    for (const item of entries) {
      const active = item === selected;
      item.classList.toggle('is-selected', active);
      item.setAttribute('aria-pressed', String(active));
      records.get(item.dataset.codexId).hidden = !active;
    }
    updateUrl();
    noSelection.hidden = !!selected;
    prev.disabled = next.disabled = visible.length < 2;
    back.disabled = !selected;
    if (jump && narrow.matches && selected) {
      records.get(selected.dataset.codexId).querySelector('h3').focus({ preventScroll: true });
      scrollTo(detail);
    }
  }

  function updateList() {
    const query = terms(search.value);
    for (const item of entries) {
      item.hidden = (category !== 'all' && item.dataset.codexCategory !== category) || !matches(keywords.get(item), query);
    }
    visible = entries.filter(item => !item.hidden);
    counter.textContent = `${String(visible.length).padStart(2, '0')} 件`;
    empty.hidden = visible.length > 0;
    select(visible.includes(selected) ? selected : visible[0]);
  }

  for (const entry of entries) entry.addEventListener('click', () => {
    shareSelection = true;
    select(entry, true);
  });
  window.NYXQKeyboard?.(codex, () => visible, entry => { shareSelection = true; select(entry); });
  function setCategory(value) {
    category = value;
    for (const item of filters) {
      const active = item.dataset.codexFilter === value;
      item.classList.toggle('is-current', active);
      item.setAttribute('aria-pressed', String(active));
    }
    updateList();
  }
  for (const filter of filters) filter.addEventListener('click', () => {
    shareSelection = true;
    setCategory(filter.dataset.codexFilter);
  });
  search.addEventListener('input', () => { shareSelection = true; updateList(); });
  window.NYXQSearch.bindClear(search, codex.querySelector('[data-search-clear]'),
    codex.querySelector('[data-codex-reset]'), () => setCategory('all'));

  function move(step) {
    if (visible.length < 2) return;
    shareSelection = true;
    select(visible[(visible.indexOf(selected) + step + visible.length) % visible.length], true);
  }
  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  back.addEventListener('click', () => {
    if (!selected) return;
    selected.focus({ preventScroll: true });
    scrollTo(codex.querySelector('#codexIndex'));
  });

  if (shareSelection && !requested) {
    initialUrl.searchParams.delete('entry');
    try { history.replaceState(history.state, '', initialUrl.href); } catch (_) {}
    shareSelection = false;
  }
  updateList();
  codex.classList.add('is-ready');
  if (requested) requestAnimationFrame(() => codex.scrollIntoView({behavior: 'instant', block: 'start'}));
})();
