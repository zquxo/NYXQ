// メモ：全ページ共通。ナビの開閉、埃エフェクト、シャッター、画面遷移。見た目が変わりやすいので描画時間は不用意に変更しない。
(() => {
    'use strict';
    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const current = document.body.dataset.page || '';

    const menu = $('[data-menu]');
    const nav = $('.head-nav');
    // メモ：メニューの要素は最初に拾っておく。クリックのたびにDOMを探さない。
    const navGroups = $$('[data-nav-group]', nav || document).map(group => ({
        group, toggle: $('[data-nav-toggle]', group), submenu: $('.nav-dropdown', group)
    }));
    const gate = $('#entryGate');
    // メモ：人物・地域・図鑑の選択ボタンに共通のキー操作。入力欄や通常のTab操作は妨げない。
    window.NYXQKeyboard = (container, getItems, activate) => {
        container.addEventListener('keydown', event => {
            if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            const items = getItems().filter(item => !item.hidden && !item.disabled);
            const index = items.indexOf(event.target);
            if (index < 0) return;
            let next;
            switch (event.key) {
                case 'ArrowLeft': case 'ArrowUp': next = (index + items.length - 1) % items.length; break;
                case 'ArrowRight': case 'ArrowDown': next = (index + 1) % items.length; break;
                case 'Home': next = 0; break;
                case 'End': next = items.length - 1; break;
                default: return;
            }
            event.preventDefault();
            const item = items[next];
            activate(item);
            item.focus({preventScroll: true});
            item.scrollIntoView({block: 'nearest', inline: 'nearest'});
        });
    };
    // メモ：読み込めなかった写真は共通の仮画像へ。仮画像自体が失敗した場合は再試行しない。
    const fallbackImage = new URL('../images/image-unavailable.svg', document.currentScript.src).href;
    function repairImage(img) {
        if (!(img instanceof HTMLImageElement) || img.src === fallbackImage || img.matches('.brand-logo,.foot-logo,.gate-logo-image')) return;
        img.removeAttribute('srcset');
        img.src = fallbackImage;
    }
    document.addEventListener('error', e => repairImage(e.target), true);
    $$('img[src]').filter(img => img.complete && !img.naturalWidth).forEach(repairImage);

    function closeSubmenus(except = null) {
        navGroups.forEach(({group, toggle, submenu}) => {
            if (group === except || submenu.hidden) return;
            toggle.setAttribute('aria-expanded', 'false');
            submenu.hidden = true;
        });
    }
    function closeMobileMenu() {
        nav?.classList.remove('open');
        menu?.setAttribute('aria-expanded', 'false');
        if (menu) {
            menu.textContent = '☰';
            menu.setAttribute('aria-label', 'メニューを開く');
        }
        closeSubmenus();
    }
    menu?.addEventListener('click', () => {
        const open = nav.classList.toggle('open');
        menu.setAttribute('aria-expanded', String(open));
        menu.textContent = open ? '×' : '☰';
        menu.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
        if (!open) closeSubmenus();
    });

    $$('.head-nav a').forEach(a => {
        if (a.dataset.nav === current) {
            a.classList.add('current');
            a.setAttribute('aria-current', 'page');
            const parentToggle = a.closest('[data-nav-group]')?.querySelector('[data-nav-toggle]');
            parentToggle?.classList.add('current');
        }
        a.addEventListener('click', closeMobileMenu);
    });
    navGroups.forEach(({group, toggle, submenu}) => {
        toggle.addEventListener('click', () => {
            const willOpen = toggle.getAttribute('aria-expanded') !== 'true';
            closeSubmenus(group);
            toggle.setAttribute('aria-expanded', String(willOpen));
            submenu.hidden = !willOpen;
        });
    });

    document.documentElement.classList.add('nav-ready');
    document.addEventListener('pointerdown', e => {
        if (!e.target.closest('[data-nav-group]')) closeSubmenus();
    });
    document.addEventListener('keydown', e => {
        if (e.key !== 'Escape' || gate?.classList.contains('active')) return;
        const expanded = $('[data-nav-toggle][aria-expanded="true"]');
        if (expanded) {
            closeSubmenus();
            expanded.focus();
        } else if (nav?.classList.contains('open')) {
            closeMobileMenu();
            menu?.focus();
        }
    });

    if (!reduce && 'IntersectionObserver' in window) {
        const io = new IntersectionObserver(es => { for (const e of es)
            if (e.isIntersecting) {
                e.target.classList.remove('is-pending');
                io.unobserve(e.target);
            } }, { rootMargin: '0px 0px -25px 0px', threshold: .07 });
        $$('.reveal').forEach(el => { io.observe(el); el.classList.add('is-pending'); });
    }
    if (!reduce) {

        const lightWash = $('#light-wash');
        if (lightWash) {
            let pointerFrame = 0;
            let mouseX = 0;
            let mouseY = 0;
            window.addEventListener('pointermove', e => {
                mouseX = e.clientX;
                mouseY = e.clientY;
                if (pointerFrame) return;
                pointerFrame = requestAnimationFrame(() => {
                    pointerFrame = 0;
                    lightWash.style.transform = `translate3d(${mouseX - innerWidth * .5}px, ${mouseY - innerHeight * .3}px, 0)`;
                });
            }, { passive: true });
        }
    }

    const canvas = $('#dust');
    const context = canvas?.getContext('2d');
    let resumeDust = null;
    if (context && !reduce) {
        let w = 0, h = 0, p = [], last = 0;
        let currentDpr = 0;
        let animationFrame = 0;
        let resizeFrame = 0;
        const rand = (a, b) => a + Math.random() * (b - a);

        function resize() {
            const dpr = Math.min(devicePixelRatio || 1, 1.5);
            const nextW = innerWidth;
            const nextH = innerHeight;

            if (w === nextW && h === nextH && currentDpr === dpr) return;
            w = nextW;
            h = nextH;
            currentDpr = dpr;
            canvas.width = Math.ceil(w * dpr);
            canvas.height = Math.ceil(h * dpr);
            canvas.style.width = w + 'px';
            canvas.style.height = h + 'px';
            context.setTransform(dpr, 0, 0, dpr, 0, 0);
            p = Array.from({ length: Math.max(28, Math.min(80, Math.floor(w * h / 24000))) }, () => ({
                x: rand(0, w), y: rand(0, h), r: rand(.5, 2.0),
                v: rand(.07, .38), s: rand(-.12, .22), a: rand(.07, .37)
            }));
        }

        function animate(t) {
            animationFrame = 0;
            if (document.hidden || document.body.classList.contains('is-entering')) return;
            animationFrame = requestAnimationFrame(animate);
            if (t - last < 35) return;
            last = t;
            context.clearRect(0, 0, w, h);
            // メモ：全粒子共通の値はフレームごとに一度だけ計算。描画間隔や動きは変えない。
            const phase = t * .00025, lightCenter = w * .67, lightWidth = w * .65;
            for (const v of p) {
                v.y -= v.v;
                v.x += v.s + Math.sin(phase + v.y * .005) * .07;
                if (v.y < -6) {
                    v.y = h + 6;
                    v.x = rand(0, w);
                }
                if (v.x < -5) v.x = w + 4;
                if (v.x > w + 5) v.x = 0;
                const lit = Math.max(.07, 1 - Math.abs(v.x - lightCenter) / lightWidth);
                context.beginPath();
                context.arc(v.x, v.y, v.r, 0, Math.PI * 2);
                context.fillStyle = `rgba(255,255,255,${(v.a * lit).toFixed(3)})`;
                context.fill();
            }
        }

        function scheduleResize() {
            if (resizeFrame) return;
            resizeFrame = requestAnimationFrame(() => {
                resizeFrame = 0;
                resize();
            });
        }
        window.addEventListener('resize', scheduleResize, { passive: true });
        resumeDust = () => {
            if (animationFrame || document.hidden || document.body.classList.contains('is-entering')) return;
            last = 0;
            animationFrame = requestAnimationFrame(animate);
        };
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                if (animationFrame) cancelAnimationFrame(animationFrame);
                animationFrame = 0;
            } else {
                resumeDust();
            }
        });
        resize();
        resumeDust();
    }
    else if (canvas)
        canvas.style.display = 'none';

    // メモ：シャッター表示中は背後を操作できないようにする。開閉の秒数は以前のまま。
    const gateStart = $('#gateStart');
    const gateBackground = gate ? $$('.site-head, main, .site-foot') : [];
    let opening = false;
    function gateClose(restoreFocus = false) {
        if (!gate) return;
        gate.classList.remove('active', 'top-open');
        gate.setAttribute('aria-hidden', 'true');
        gateBackground.forEach(el => { el.inert = false; });
        document.body.classList.remove('is-entering');
        document.body.classList.add('entered');
        resumeDust?.();
        if (restoreFocus) {
            // メモ：入場後は本文の先頭へ。ページを勝手にスクロールさせない。
            const main = $('#main');
            main?.setAttribute('tabindex', '-1');
            main?.focus({ preventScroll: true });
        }
    }
    function openGate() {
        if (!gate || opening || !gate.classList.contains('active')) return;
        opening = true;
        gate.classList.add('top-open');
        try { sessionStorage.setItem('nyxq-entered', '1'); } catch (e) { }
        window.setTimeout(() => {
            document.body.classList.add('gate-blackout');
            window.setTimeout(() => {
                gateClose(true);
                requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('gate-blackout')));
                opening = false;
            }, reduce ? 35 : 250);
        }, reduce ? 35 : 1150);
    }
    if (gate) {
        let previously = false;
        try { previously = !!sessionStorage.getItem('nyxq-entered'); } catch (e) { }
        if (!previously && !location.hash) {
            gate.classList.add('active');
            gate.setAttribute('aria-hidden', 'false');
            document.body.classList.add('is-entering');
            gateBackground.forEach(el => { el.inert = true; });
            gateStart?.focus({ preventScroll: true });
        } else {
            gateClose();
        }
        // ボタン本来のEnter/Space操作に任せる。Tabは入口のボタン内に留める。
        gateStart?.addEventListener('click', openGate);
        document.addEventListener('keydown', e => {
            if (!gate.classList.contains('active') || e.key !== 'Tab') return;
            e.preventDefault();
            gateStart?.focus({ preventScroll: true });
        });
    }
    // メモ：暗転中の連打・キーボード操作から二重遷移を防ぐ。演出時間は従来どおり。
    const transitionKey = 'nyxq-route-transition';
    let leaving = false;
    let routeTimer = 0;
    let routeWatchdog = 0;
    function resetRoute() {
        clearTimeout(routeTimer);
        clearTimeout(routeWatchdog);
        leaving = false;
        document.documentElement.classList.remove('route-leaving', 'route-arrival');
        try { sessionStorage.removeItem(transitionKey); } catch (_) {}
    }
    function navigate(dest) {
        if (leaving) return;
        leaving = true;
        if (!reduce) {
            document.documentElement.classList.add('route-leaving');
            try { sessionStorage.setItem(transitionKey, '1'); } catch (_) {}
        }
        routeTimer = setTimeout(() => {
            try { location.href = dest; } catch (_) { resetRoute(); }
        }, reduce ? 0 : 300);
        // メモ：ブラウザが遷移を取り消した場合も画面を操作できる状態へ戻す。
        routeWatchdog = setTimeout(resetRoute, 5000);
    }
    if (document.documentElement.classList.contains('route-arrival')) {
        requestAnimationFrame(() => requestAnimationFrame(() => {
            if (!leaving) resetRoute();
            else document.documentElement.classList.remove('route-arrival');
        }));
    }
    window.addEventListener('pageshow', e => { if (e.persisted) resetRoute(); });
    document.addEventListener('click', e => {
        if (leaving) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    $$('[data-replay-gate]').forEach(btn => btn.addEventListener('click', () => {
        if (leaving) return;
        try { sessionStorage.removeItem('nyxq-entered'); } catch (_) {}
        navigate(btn.dataset.home || 'index.html');
    }));

    document.addEventListener('click', e => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || leaving)
            return;
        const a = e.target.closest('a[href]');
        if (!a || a.hasAttribute('download') || a.target && a.target !== '_self')
            return;
        const raw = a.getAttribute('href');
        if (!raw || raw.startsWith('#') || raw.startsWith('javascript:') || raw.startsWith('mailto:') || raw.startsWith('tel:'))
            return;
        let dest;
        try {
            dest = new URL(a.href, location.href);
        }
        catch (err) {
            return;
        }
        if (!['http:', 'https:', 'file:'].includes(dest.protocol))
            return;
        if (dest.protocol !== location.protocol || ((dest.protocol !== 'file:') && dest.origin !== location.origin))
            return;
        if (dest.pathname === location.pathname && dest.search === location.search)
            return;
        e.preventDefault();
        navigate(dest.href);
    });
})();
