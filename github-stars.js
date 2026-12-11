'use strict';

function createBetterGitHubStars({ login, ownerPattern, repoPattern, avatarUrl, stars, starredOrder, refresh }) {
    const starsUrl = ownerPattern.test(login ?? '')
        ? new URL(`/${login}?tab=stars`, location.origin)
        : null;
    const avatarCache = new Map();
    let starsState = starsUrl ? 'loading' : 'signed out';
    let starsRequest;

    function preloadAvatar(path) {
        const url = avatarUrl(path);
        if (avatarCache.has(url)) return;
        const avatar = new Image(20, 20);
        avatar.src = url;
        avatarCache.set(url, avatar);
    }

    async function fetchStars() {
        const results = new Map();
        const seen = new Set();

        for (let page = starsUrl; page && !seen.has(page.href);) {
            seen.add(page.href);
            const response = await fetch(page, { credentials: 'same-origin' });
            if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
            const html = new DOMParser().parseFromString(await response.text(), 'text/html');
            const container = html.querySelector('#user-starred-repos');
            if (!container) throw new Error('GitHub stars container unavailable');

            for (const link of container.querySelectorAll('h3 a[href]')) {
                const url = new URL(link.getAttribute('href'), page);
                const path = url.pathname.slice(1);
                if (url.origin !== location.origin || !repoPattern.test(path)) continue;
                results.set(path.toLowerCase(), path);
                preloadAvatar(path);
            }

            page = [...html.querySelectorAll('a[href]')]
                .filter(link => link.relList.contains('next') || link.textContent.trim() === 'Next')
                .map(link => new URL(link.getAttribute('href'), page))
                .find(url => url.origin === starsUrl.origin && url.pathname === starsUrl.pathname &&
                    url.searchParams.get('tab') === 'stars');
        }

        const ordered = [];
        for (const path of starredOrder) {
            const key = path.toLowerCase();
            if (results.has(key)) {
                ordered.push(results.get(key));
                results.delete(key);
            }
        }
        stars.items = [...ordered, ...results.values()];
    }

    function loadStars() {
        if (!starsUrl || starsRequest || starsState === 'ready') return;
        starsState = 'loading';
        starsRequest = fetchStars().then(() => {
            starsState = 'ready';
        }).catch(error => {
            console.warn('BetterGitHub:', error);
            starsState = 'error';
        }).finally(() => {
            starsRequest = null;
            refresh();
        });
        refresh();
    }

    return {
        load: loadStars,
        get state() { return starsState; },
        url: starsUrl,
    };
}
