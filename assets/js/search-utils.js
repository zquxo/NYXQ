// メモ：FAQ・図鑑で共通の検索処理。表記ゆれと複数語のAND検索をここにまとめる。
(() => {
  'use strict';
  // メモ：全角・半角、ひらがな・カタカナ、公式用語の読み方の違いを吸収する。
  // 長い用語を先に変換する（DEMIHUMAN を HUMAN と混同しないため）。
  const fold = s => s.normalize('NFKC').toLocaleLowerCase('ja-JP')
      .replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60))
      .replace(/[\s・\-‐‑–—]/g, '');
  const aliases = [
      [/でみひゅーまん|demihuman/g, '亜人'],
      [/ひゅーまん|human/g, '人間'],
      [/えこー/g, 'echo'],
      [/てんぺすと/g, 'tempest'],
      [/にくさいと/g, 'nyxite'],
      [/ろーるぷれい|あーるぴー/g, 'rp'],
      [/ぶいあーるちゃっと/g, 'vrchat'],
      [/べるわーど/g, 'bellword'],
      [/ゔぁすとら|ばすとら/g, 'vastra'],
      [/せくたー0|せくたーぜろ/g, 'sector0']
  ];
  // メモ：正規化済みの文字を再利用する。検索語も質問文も二重に変換しない。
  const normalize = folded => aliases.reduce((value, [pattern, replacement]) =>
      value.replace(pattern, replacement), folded);
  function index(value) {
    const raw = fold(value);
    return {raw, alias: normalize(raw)};
  }
  function terms(value) {
    return value.trim().split(/\s+/).map(index).filter(term => term.raw);
  }
  function matches(text, query) {
    return query.every(term => text.raw.includes(term.raw) || text.alias.includes(term.alias));
  }
  function bindClear(input, clear, emptyReset, reset) {
    const sync = () => { clear.hidden = input.value.length === 0; };
    const clearSearch = () => {
      input.value = '';
      reset();
      sync();
      input.focus();
    };
    input.addEventListener('input', sync);
    clear.addEventListener('click', clearSearch);
    emptyReset?.addEventListener('click', clearSearch);
    sync();
  }
  window.NYXQSearch = {index, terms, matches, bindClear};
})();
