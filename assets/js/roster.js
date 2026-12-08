// メモ：人物一覧専用。追加・編集は data/characters.json → tools/sync_characters.py で反映する。
(() => {
  'use strict';
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
    const roster = $('[data-roster]');
    if (roster) {
        // メモ：人物データは data/characters.json から更新ツールがここに出力する。
// __CHARACTERS_DATA_START__
        const people = {
  "teratera": {
    "name": "TERATERA",
    "jp": "テラテラ",
    "age": "15",
    "role": "情報屋 / 放浪者",
    "residence": "記録なし",
    "summary": "各地を渡り歩く神出鬼没の情報屋。「悪魔の子」という異名を持ち、普段は人目を避けて生活している。無愛想で他人を寄せ付けない一方、子供や動物には優しい。父親の遺した支援ドローン「テラ」と行動を共にし、Echo Tempestの真相を追っている。",
    "image": "../assets/images/portraits/teratera.webp?v=a7e40e473ea4"
  },
  "reizel": {
    "name": "REIZEL",
    "jp": "レイゼル",
    "age": "18",
    "role": "Echo Hunter（無所属）",
    "residence": "SECTOR-0",
    "summary": "旧文明の面影が残る廃都市、SECTOR-0を拠点に活動するEcho Hunter。Echo Tempestによって幼少期の記憶を失っており、両腕には機械式の義手を持つ。失われた過去を追い求めることはせず、荒廃した世界を自由気ままに生きている。趣味は旧文明の雑貨を集めること。",
    "image": "../assets/images/portraits/reizel.webp?v=b514898ee24b"
  },
  "rivet": {
    "name": "RIVET",
    "jp": "リベット",
    "age": "非公開",
    "role": "発明家 / RUST JUNCTION代表",
    "residence": "RUST JUNCTION",
    "summary": "RUST JUNCTIONを率いる発明家。仲間と共に祖父の工場を再建し、荒野に新たな居場所を築いた。",
    "image": "../assets/images/portraits/rivet.webp?v=549b38714c84"
  },
  "backer": {
    "name": "BACKER",
    "jp": "バッカー",
    "age": "50代",
    "role": "自警団「ガスケット」リーダー",
    "residence": "RUST JUNCTION",
    "summary": "RUST JUNCTIONの治安を守る自警団「ガスケット」のリーダー。住民からは「保安官」と呼ばれる。リベットの父の親友であり、彼女を幼い頃から支えてきた。左腕にはリベットが作った旧世代の義手を持つ。",
    "image": "../assets/images/portraits/backer.webp?v=9ddb3ed39905"
  },
  "xin": {
    "name": "Xin Xuan",
    "jp": "鑫 萱",
    "age": "記録なし",
    "role": "鑫龍会会頭 / 料理人",
    "residence": "金城",
    "summary": "金城を実質的に統治する鑫龍会の会頭。料理人として親しみやすい顔を持ちながら、組織を守るために冷徹な判断を下すこともある。",
    "image": "../assets/images/portraits/xin-xuan.webp?v=dbc91290f597"
  },
  "orven": {
    "name": "ORVEN",
    "jp": "オルヴェン",
    "age": "40代",
    "role": "ベルワード教会 / 最高指導者",
    "residence": "BELLWORD",
    "summary": "ベルワード教会を率いる最高指導者。救済と秩序を掲げ、地域の再統一を目指している。",
    "image": "../assets/images/portraits/orven.webp?v=c7226b583a70"
  },
  "adam": {
    "name": "ADAM",
    "jp": "エイダム",
    "age": "19歳（23歳と自称）",
    "role": "ベルワード教会 / オルヴェンの護衛・補佐",
    "residence": "BELLWORD",
    "summary": "ベルワード教会でオルヴェンの護衛と補佐を務める青年。双子の姉イヴァを支えるしっかり者だが、外の世界をほとんど知らない。",
    "image": "../assets/images/portraits/adam.webp?v=b0c3a44587cf"
  }
};
// __CHARACTERS_DATA_END__
        const name = $('[data-person-name]'), jp = $('[data-person-jp]'), role = $('[data-person-role]'), summary = $('[data-person-summary]'), image = $('[data-person-image]'), age = $('[data-person-age]'), residence = $('[data-person-residence]');
        let selected = roster.querySelector('[data-person]')?.dataset.person;
        // メモ：同じタブで人物一覧に戻ったときだけ、選択と横スクロールを復元する。
        // URLに人物指定がある場合は、保存済みの選択より優先する。
        const storageKey = 'nyxq-roster:' + location.pathname.replace(/[^/]+$/, '');
        let saved = {};
        try { saved = JSON.parse(sessionStorage.getItem(storageKey) || '{}') || {}; } catch (_) {}
        const url = new URL(location.href);
        const requested = url.searchParams.get('person');
        const valid = id => Object.prototype.hasOwnProperty.call(people, id);
        if (valid(requested)) selected = requested;
        else if (valid(saved.id)) selected = saved.id;
        // メモ：選択中の人物をURLに残す。履歴件数は増やさず、他のパラメータも維持する。
        function updateUrl(id) {
            const nextUrl = new URL(location.href);
            nextUrl.searchParams.set('person', id);
            if (nextUrl.href !== location.href) {
                try { history.replaceState(history.state, '', nextUrl.href); } catch (_) {}
            }
        }
        function saveSelection() {
            try { sessionStorage.setItem(storageKey, JSON.stringify({id: selected, left: roster.scrollLeft})); } catch (_) {}
        }
        // メモ：スクロール位置はページを離れる直前に保存。スクロール中の書き込みを増やさない。
        window.addEventListener('pagehide', saveSelection);
        const rosterButtons = $$('[data-person]', roster);
        const personIndices = $$('[data-person-index]');
        const characterMain = roster.closest('.character-main');
        // メモ：人数が増えても番号やカードを毎回探さずに済むようにしておく。
        const cardsById = new Map(rosterButtons.map((button, i) => [button.dataset.person, {button, index: i, ordinal: String(i + 1).padStart(2, '0')} ]));
        const total = String(rosterButtons.length).padStart(2, '0');

        // メモ：選択した画像を読み込み・デコードしてから表示する。
        // 選択直後に古い人物の写真が残らないよう、待機中は画像だけを隠す。
        const portraitCache = new Map();
        let portraitRequest = 0;
        let preloadTimer;
        function loadPortrait(src) {
            if (portraitCache.has(src)) return portraitCache.get(src);
            const task = new Promise((resolve, reject) => {
                const preload = new Image();
                // メモ：通信やデコードが停止しても、6秒で代替画像へ切り替える。
                const timer = setTimeout(() => finish(new Error('portrait timeout')), 6000);
                function finish(error) {
                    clearTimeout(timer);
                    preload.onload = preload.onerror = null;
                    if (error) reject(error); else resolve();
                }
                preload.decoding = 'async';
                preload.onload = async () => {
                    try { await preload.decode(); } catch (_) {}
                    finish();
                };
                preload.onerror = () => finish(new Error('portrait load failed'));
                preload.src = src;
            });
            portraitCache.set(src, task);
            task.catch(() => { if (portraitCache.get(src) === task) portraitCache.delete(src); });
            return task;
        }
        function preloadNeighbors(id) {
            clearTimeout(preloadTimer);
            // メモ：通信節約モードでは先読みしない。連続操作中も新しい先読みを増やさない。
            if (navigator.connection?.saveData) return;
            preloadTimer = setTimeout(() => {
                const i = cardsById.get(id).index;
                for (const card of [rosterButtons[i - 1], rosterButtons[i + 1]]) {
                    if (card) loadPortrait(people[card.dataset.person].image).catch(() => {});
                }
            }, 150);
        }
        async function showPortrait(id, p) {
            const request = ++portraitRequest;
            clearTimeout(preloadTimer);
            image.alt = p.jp + 'のキャラクター画像';
            if (image.getAttribute('src') === p.image && !image.classList.contains('is-loading')) {
                image.dataset.character = id;
                preloadNeighbors(id);
                return;
            }
            image.classList.add('is-loading');
            image.setAttribute('aria-busy', 'true');
            let src = p.image;
            try { await loadPortrait(src); } catch (_) { src = new URL("../assets/images/image-unavailable.svg", location.href).href; }
            if (request !== portraitRequest) return;
            // メモ：失敗しても別人物の写真を表示し続けない。通常の代替テキストを残す。
            image.src = src;
            image.dataset.character = id;
            image.classList.remove('is-loading');
            image.removeAttribute('aria-busy');
            preloadNeighbors(id);
        }

        function select(id) {
          if (!valid(id))
              return;
          selected = id;
          updateUrl(id);
          const p = people[id];
          const ordinal = cardsById.get(id).ordinal + ' / ' + total;
          personIndices.forEach(el => el.textContent = ordinal);
          name.textContent = p.name;
          jp.textContent = p.jp;
          role.textContent = p.role;
          summary.textContent = p.summary;

          showPortrait(id, p);
          age.textContent = p.age;
          // メモ：人物一覧の居住地は data/characters.json の residence で管理。
          if (residence) residence.textContent = p.residence || '記録なし';

          roster.dataset.activePerson = id;
          if (characterMain) characterMain.dataset.activePerson = id;
          rosterButtons.forEach(el => {
              const yes = el.dataset.person === id;
              el.classList.toggle('selected', yes);
              if (el.getAttribute('aria-pressed') !== String(yes)) el.setAttribute('aria-pressed', String(yes));
          });
        }
        rosterButtons.forEach(btn => {

            btn.addEventListener('click', () => { select(btn.dataset.person); saveSelection(); });
        });
        window.NYXQKeyboard?.(roster, () => rosterButtons, btn => { select(btn.dataset.person); saveSelection(); });
        if (selected) select(selected);
        characterMain?.classList.add('is-ready');
        // メモ：復元するのは選択バーの横位置だけ。ページ全体は勝手にスクロールしない。
        requestAnimationFrame(() => {
            const max = Math.max(0, roster.scrollWidth - roster.clientWidth);
            if (Number.isFinite(saved.left)) roster.scrollLeft = Math.max(0, Math.min(max, saved.left));
            if (requested && requested !== saved.id || saved.id !== selected || !Number.isFinite(saved.left)) {
                const card = cardsById.get(selected)?.button;
                if (card) {
                    const frame = roster.getBoundingClientRect(), rect = card.getBoundingClientRect();
                    if (rect.left < frame.left) roster.scrollLeft += rect.left - frame.left;
                    else if (rect.right > frame.right) roster.scrollLeft += rect.right - frame.right;
                }
            }
            saveSelection();
        });
        // メモ：スマホの人物選択バー用。横に続きがあるときだけ案内と位置表示を出す。
        // 人数が増えてもカード数に合わせて計算する。選択処理やスクロール操作は変更しない。
        const scrollGuide = $('.roster-scroll-guide');
        const scrollThumb = $('.roster-scroll-thumb', scrollGuide || document);
        if (scrollGuide && scrollThumb && characterMain) {
            function updateRosterScrollGuide() {
                const contentWidth = roster.scrollWidth, visibleWidth = roster.clientWidth;
                const remaining = Math.max(0, contentWidth - visibleWidth);
                const hasOverflow = remaining > 3;
                characterMain.classList.toggle('has-roster-overflow', hasOverflow);
                if (!hasOverflow) return;
                const thumbWidth = Math.min(100, Math.max(12, visibleWidth / contentWidth * 100));
                const position = Math.min(1, Math.max(0, roster.scrollLeft / remaining));
                scrollThumb.style.width = thumbWidth + '%';
                scrollThumb.style.left = (100 - thumbWidth) * position + '%';
            }
            roster.addEventListener('scroll', updateRosterScrollGuide, {passive: true});
            window.addEventListener('resize', updateRosterScrollGuide, {passive: true});
            requestAnimationFrame(updateRosterScrollGuide);
        }

    }

})();
