// メモ：FAQ専用。検索すると各質問を絞り込み、件数を表示。
(() => {
    const input = document.getElementById('faqSearch');
    if (!input || !window.NYXQSearch)
        return;
    const groups = [...document.querySelectorAll('[data-faq-group]')];
    const counter = document.getElementById('faqSearchCount');
    const empty = document.getElementById('faqNoResults');
    const index = document.querySelector('.faq-index');
    const {index: makeIndex, terms: makeTerms, matches} = window.NYXQSearch;
    const groupItems = groups.map(group => ({
        group,
        items: [...group.querySelectorAll('[data-faq-item]')].map(item => {
            // メモ：共有用の操作ラベルは検索対象に含めない。
            const content = [...item.querySelectorAll('summary, .faq-answer > p, .faq-links')]
                .map(node => node.textContent).join(' ');
            return {item, searchText: makeIndex(content)};
        })
    }));
    function update() {
        const terms = makeTerms(input.value);
        let total = 0;
        for (const { group, items } of groupItems) {
            let shown = 0;
            for (const { item, searchText } of items) {
                const match = matches(searchText, terms);
                if (item.hidden === match) item.hidden = !match;
                if (!match) {
                    if (item.open) item.open = false;
                }
                else
                    shown++;
            }
            if (group.hidden !== (shown === 0)) group.hidden = shown === 0;
            total += shown;
        }
        if (empty)
            empty.hidden = total !== 0;
        if (counter)
            counter.textContent = `${total}件`;
        if (index)
            index.hidden = terms.length > 0;
    }
    input.addEventListener('input', update);
    window.NYXQSearch.bindClear(input, document.querySelector('[data-search-clear]'),
        document.querySelector('[data-faq-reset]'), update);
    update();

    // メモ：質問固有のIDをURLに残す。検索で非表示の質問も直接開ける。
    function openLinkedAnswer() {
        const id = location.hash.slice(1);
        const item = document.getElementById(id);
        if (!item?.matches('[data-faq-item]')) return;
        if (item.hidden || item.closest('[data-faq-group]').hidden) {
            input.value = '';
            input.dispatchEvent(new Event('input'));
        }
        item.open = true;
        requestAnimationFrame(() => item.scrollIntoView({block: 'start'}));
    }
    window.addEventListener('hashchange', openLinkedAnswer);
    openLinkedAnswer();

    // メモ：通常クリックはURLをコピー。クリップボードが使えない環境でもURLは残す。
    document.querySelectorAll('[data-faq-share]').forEach(link => {
        link.addEventListener('click', async event => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            const url = new URL(link.getAttribute('href'), location.href);
            const status = link.nextElementSibling;
            try { history.replaceState(history.state, '', url.href); }
            catch (_) { location.hash = url.hash; }
            try {
                await navigator.clipboard.writeText(url.href);
                status.textContent = 'コピーしました';
            } catch (_) {
                status.textContent = 'アドレスバーからURLをコピーできます';
            }
        });
    });
})();
