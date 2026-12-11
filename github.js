(async () => {
    'use strict';

    const scope = '.better-github';
    const originalBlocks = new WeakMap();
    const login = document.querySelector('meta[name="user-login"]')?.content;
    const ownerPattern = /^[a-z\d][a-z\d-]*$/i;
    const repoPattern = /^[a-z\d][a-z\d-]*\/[a-z\d_.-]+$/i;

    const { groups, stars, visibility, starredOrder } = await readBetterGitHubStorage({
        login, ownerPattern, repoPattern,
    });

    function refresh() {
        for (const panel of document.querySelectorAll(scope)) {
            panel.dispatchEvent(new Event('better-github-render'));
        }
    }

    function store(key, value) {
        writeBetterGitHubStorage(key, value).catch(console.error);
        refresh();
    }

    function avatarUrl(path) {
        return `https://github.com/${path.split('/')[0].toLowerCase()}.png?size=40`;
    }

    const starred = createBetterGitHubStars({
        login, ownerPattern, repoPattern, avatarUrl, stars, starredOrder, refresh,
    });

    function installPanels() {
        const dashboard = /^\/(?:dashboard\/?)?$/.test(location.pathname);
        const headings = document.querySelectorAll('h1,h2,h3,h4,h5,h6,[role="heading"],span,p,div');

        for (const heading of headings) {
            if (heading.childElementCount || heading.textContent.trim() !== 'Top repositories') continue;

            let section;
            for (let parent = heading.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
                const links = [...parent.querySelectorAll('a[href]')];
                if (links.some(link => link.textContent.trim() === 'All repositories')) break;
                if (!section && links.some(link => link.origin === location.origin && repoPattern.test(link.pathname.slice(1)))) {
                    section = parent;
                    if (dashboard) break;
                }
            }

            if (!section || (!dashboard && !section.closest('dialog,[role="dialog"],nav,header') &&
                !section.parentElement?.querySelector('a[href="/repositories"]'))) continue;

            let panel = originalBlocks.get(section);
            if (!panel) {
                panel = createBetterGitHubPanel({ groups, stars, visibility, starred, avatarUrl, store, refresh });
                originalBlocks.set(section, panel);
                section.dataset.betterGithubOriginal = '';
            }
            if (section.previousElementSibling !== panel) section.before(panel);
        }

        for (const panel of document.querySelectorAll(scope)) {
            if (!panel.nextElementSibling?.hasAttribute('data-better-github-original')) panel.remove();
        }
    }

    let pending = false;
    new MutationObserver(records => {
        if (pending || records.every(record => record.target.closest?.(scope))) return;
        pending = true;
        requestAnimationFrame(() => {
            pending = false;
            installPanels();
        });
    }).observe(document.body, { childList: true, subtree: true });

    installPanels();
    starred.load();
})().catch(error => console.error('BetterGitHub:', error));
