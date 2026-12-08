// メモ：地域一覧専用。地域と施設リンクの切り替えを管理。
(() => {
  'use strict';
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
    const worldDir = $('[data-world-directory]');
    if (worldDir) {
        const preview = $('[data-world-preview]'), regionName = $('[data-region-name]'), regionDesc = $('[data-region-desc]'), regionLink = $('[data-region-link]'), regionIndex = $('[data-region-index]'), regionImage = $('[data-region-image]'), locationGrid = $('[data-location-grid]'), locationSection = $('[data-location-section]');
        // メモ：地域データは data/regions.json から生成する。
// __REGIONS_DATA_START__
        const regions = {
  "sector0": {
    "name": "SECTOR-0",
    "desc": "緑とコンクリートが共存する静かな廃都市。Echo HunterとスカベンジャーがSHELTERを拠点に活動する。",
    "href": "region-sector0.html",
    "number": "01",
    "cls": "old",
    "image": "../assets/images/old-city.webp?v=28e7a03a6d5e",
    "spots": [
      {
        "label": "PLACE 01 / SECTOR-0",
        "name": "SHELTER",
        "href": "shelter.html"
      },
      {
        "label": "PLACE 02 / SECTOR-0",
        "name": "JUNK YARD BLUES",
        "href": "junk-yard-blues.html"
      }
    ],
    "english": "GREEN RUINS",
    "kind": "混沌の街"
  },
  "vastra": {
    "name": "VASTRA",
    "desc": "砂と鉄の荒野に広がる工業地帯。大小の集落が点在し、最大の街RUST JUNCTIONには多様な人々やクランが集まる。",
    "href": "region-vastra.html",
    "number": "02",
    "cls": "",
    "image": "../assets/images/vastra.webp?v=e6ddbbce9935",
    "spots": [
      {
        "label": "PLACE 01 / VASTRA",
        "name": "RUST JUNCTION",
        "href": "rust-junction.html"
      }
    ],
    "english": "INDUSTRIAL REGION",
    "kind": "工業地帯"
  },
  "kinjo": {
    "name": "金城（キンジョウ）",
    "desc": "複雑に入り組む建物と路地が広がる歓楽都市。鑫龍会が秩序を保ち、鑫龍飯店などの飲食店で賑わう。",
    "href": "region-kinjo.html",
    "number": "03",
    "cls": "kinjo",
    "image": "../assets/images/outpost.webp?v=4bf04f493460",
    "spots": [
      {
        "label": "PLACE 01 / KINJO",
        "name": "鑫龍飯店",
        "href": "region-kinjo.html#restaurant"
      }
    ],
    "english": "ENTERTAINMENT CITY",
    "kind": "娯楽の街"
  },
  "bellword": {
    "name": "BELLWORD",
    "desc": "崩壊した聖堂と鐘楼が残る統治の街。ベルワード教会による救済と支配が共存する。",
    "href": "region-bellword.html",
    "number": "04",
    "cls": "bellword",
    "image": "../assets/images/bellword-silhouette.webp?v=c8c511c98376",
    "spots": [],
    "english": "GOVERNED CITY",
    "kind": "統治の街"
  }
};
// __REGIONS_DATA_END__
        // メモ：WORLDの選択をタブ内に保存する。地域の戻るリンクに指定があればそちらを優先。
        const storageKey = 'nyxq-world:' + location.pathname.replace(/[^/]+$/, '');
        const url = new URL(location.href);
        const requested = url.searchParams.get('region');
        let saved = null;
        try { saved = sessionStorage.getItem(storageKey); } catch (_) {}
        const valid = id => Object.prototype.hasOwnProperty.call(regions, id);
        const initial = valid(requested) ? requested : valid(saved) ? saved : 'sector0';
        // メモ：地域の指定を共有URLに残す。戻る履歴は増やさない。
        function updateUrl(id) {
            const nextUrl = new URL(location.href);
            nextUrl.searchParams.set('region', id);
            if (nextUrl.href !== location.href) {
                try { history.replaceState(history.state, '', nextUrl.href); } catch (_) {}
            }
        }
        const regionButtons = $$('[data-region]', worldDir);
        function select(id) { const r = regions[id]; if (!valid(id))
            return; updateUrl(id); try { sessionStorage.setItem(storageKey, id); } catch (_) {}
            regionName.textContent = r.name; regionDesc.textContent = r.desc; regionLink.href = r.href; regionImage.src = r.image; regionImage.alt = r.name + 'の景観'; if (regionIndex)
            regionIndex.textContent = '地域 ' + r.number; preview.classList.remove('old', 'kinjo', 'bellword'); if (r.cls)
            preview.classList.add(r.cls); if (locationGrid && Array.isArray(r.spots)) {

            if (locationSection) locationSection.hidden = r.spots.length === 0;
            locationGrid.replaceChildren(...r.spots.map(spot => {
                const link = document.createElement('a');
                link.href = spot.href;
                for (const [tag, text] of [['span', spot.label], ['strong', spot.name], ['em', 'OPEN ↗']]) {
                    const element = document.createElement(tag);
                    element.textContent = text;
                    link.append(element);
                }
                return link;
            }));
        } regionButtons.forEach(el => {
            const active = el.dataset.region === id;
            el.classList.toggle('selected', active);
            if (active) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
        }); }
        regionButtons.forEach(btn => {

            btn.addEventListener('click', e => { if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); select(btn.dataset.region); });
        });
        window.NYXQKeyboard?.(worldDir, () => regionButtons, btn => select(btn.dataset.region));
        select(initial);
    }

})();
