'use strict';

async function readBetterGitHubStorage({ login, ownerPattern, repoPattern }) {
    const starKey = `starOrder:${login?.toLowerCase()}`;
    const defaults = {
        repositories: ['skill-issue-corp/SISI', 'Inky-Station/Inky-Station', 'makura-games/sunrise-station', 'makura-games/fish-station'],
        pinnedAccounts: ['skill-issue-corp'],
        [starKey]: [],
    };
    const saved = await browser.storage.local.get(defaults);
    const groups = [
        { key: 'repositories', title: 'My repositories', items: saved.repositories, pattern: repoPattern, prompt: 'owner/repo' },
        { key: 'pinnedAccounts', title: 'Pinned organizations and profiles', items: saved.pinnedAccounts, pattern: ownerPattern, prompt: 'Organization or username' },
        { key: starKey, title: 'Starred repositories', items: [] },
    ];
    const stars = groups[2];

    for (const group of groups) {
        group.openKey = `sectionOpen:${group === stars ? 'stars' : group.key === 'pinnedAccounts' ? 'accounts' : group.key}`;
        group.editing = false;
    }

    const visibility = await browser.storage.local.get(Object.fromEntries(
        groups.map(group => [group.openKey, group !== stars])
    ));
    return { groups, stars, visibility, starredOrder: saved[starKey] };
}

function writeBetterGitHubStorage(key, value) {
    return browser.storage.local.set({ [key]: value });
}
