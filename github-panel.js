'use strict';

let betterGitHubSectionId = 0;

function createBetterGitHubPanel({ groups, stars, visibility, starred, avatarUrl, store, refresh }) {

    function element(tag, className, label) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (label) node.textContent = label;
        return node;
    }

    const iconPaths = {
        up: 'M4.5 10 8 6.5 11.5 10',
        down: 'M4.5 6 8 9.5 11.5 6',
        remove: 'M5 5l6 6m0-6-6 6',
        edit: 'm4 10 6-6 2 2-6 6H4v-2Zm4.5-4.5 2 2',
        done: 'm4 8 3 3 5-6',
    };

    function setButtonIcon(button, icon) {
        const namespace = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(namespace, 'svg');
        svg.setAttribute('width', '16');
        svg.setAttribute('height', '16');
        svg.setAttribute('viewBox', '0 0 16 16');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '1.8');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('aria-hidden', 'true');

        const path = document.createElementNS(namespace, 'path');
        path.setAttribute('d', iconPaths[icon]);
        svg.append(path);
        button.replaceChildren(svg);
    }

    function button(label, action, icon) {
        const node = element('button', 'bg-button');
        node.type = 'button';
        node.title = label;
        node.setAttribute('aria-label', label);
        if (icon) {
            setButtonIcon(node, icon);
        } else {
            node.textContent = label;
        }
        node.addEventListener('click', action);
        return node;
    }

    function createLink(path, isStar) {
        const link = element('a', 'bg-link');
        link.href = `https://github.com/${path}`;

        const avatar = new Image(20, 20);
        avatar.alt = '';
        avatar.loading = isStar ? 'eager' : 'lazy';
        avatar.src = avatarUrl(path);
        link.append(avatar, element('span', '', path));

        return link;
    }

    function createRow(group, path, index) {
        const row = element('li', 'bg-row');
        row.dataset.path = path;
        row.append(createLink(path, group === stars));
        if (!group.editing) return row;

        function move(offset) {
            group.items.splice(index, 1);
            group.items.splice(index + offset, 0, path);
            store(group.key, group.items);
        }

        const controls = element('div', 'bg-controls');
        const up = button(`Move ${path} up`, () => move(-1), 'up');
        const down = button(`Move ${path} down`, () => move(1), 'down');
        up.dataset.action = 'up';
        down.dataset.action = 'down';
        up.disabled = index === 0;
        down.disabled = index === group.items.length - 1;
        controls.append(up, down);

        if (group !== stars) {
            const remove = button(`Remove ${path} from the list`, () => {
                group.items.splice(index, 1);
                store(group.key, group.items);
            }, 'remove');
            remove.dataset.action = 'remove';
            controls.append(remove);
        }

        row.append(controls);
        return row;
    }

    function createForm(group) {
        const form = element('form');
        const input = element('input');
        input.type = 'text';
        input.required = true;
        input.placeholder = `${group.prompt} ↵`;
        input.setAttribute('aria-label', group.prompt);
        input.addEventListener('input', () => input.setCustomValidity(''));
        form.append(input);

        form.addEventListener('submit', event => {
            event.preventDefault();
            const path = input.value.trim().replace(/^https:\/\/github\.com\//i, '').replace(/\/$/, '');
            if (!group.pattern.test(path) || path.split('/').some(part => part === '.' || part === '..')) {
                input.setCustomValidity(`Enter ${group.prompt} or a matching GitHub URL.`);
            } else if (group.items.some(item => item.toLowerCase() === path.toLowerCase())) {
                input.setCustomValidity('This item is already in the list.');
            } else {
                group.items.push(path);
                input.value = '';
                store(group.key, group.items);
                return;
            }
            input.reportValidity();
        });

        return form;
    }

    function createSection(group) {
        const section = element('section');
        const header = element('div', 'bg-header');
        const content = element('div');
        content.id = `better-github-group-${++betterGitHubSectionId}`;

        const toggle = button(group.title, () => {
            const open = !visibility[group.openKey];
            visibility[group.openKey] = open;
            if (!open) group.editing = false;
            if (open && group === stars && starred.state === 'error') starred.load();
            store(group.openKey, open);
        });
        toggle.className = 'bg-toggle';
        toggle.setAttribute('aria-controls', content.id);

        const edit = button(`Edit ${group.title}`, () => {
            group.editing = !group.editing;
            if (group.editing && !visibility[group.openKey]) {
                visibility[group.openKey] = true;
                store(group.openKey, true);
            } else {
                refresh();
            }
        }, 'edit');
        edit.setAttribute('aria-controls', content.id);
        header.append(toggle, edit);

        const status = element('p', 'bg-status');
        status.setAttribute('role', 'status');
        const list = element('ul', group === stars ? 'bg-stars' : '');
        const form = group.pattern ? createForm(group) : null;
        content.append(status, list);
        if (form) content.append(form);
        section.append(header, content);

        function render() {
            const open = visibility[group.openKey];
            toggle.setAttribute('aria-expanded', String(open));
            content.hidden = !open;
            setButtonIcon(edit, group.editing ? 'done' : 'edit');
            edit.title = `${group.editing ? 'Finish editing' : 'Edit'} ${group.title}`;
            edit.setAttribute('aria-label', edit.title);
            edit.setAttribute('aria-pressed', String(group.editing));
            edit.disabled = group === stars && starred.state !== 'ready';
            if (form) form.hidden = !group.editing;
            if (!open) return;

            const messages = {
                loading: 'Loading starred repositories…',
                'signed out': 'Sign in to GitHub to view your stars.',
                error: 'Could not load stars. Close and reopen this section to retry.',
                ready: 'No starred repositories.',
            };

            status.hidden = group !== stars || (starred.state === 'ready' && group.items.length > 0);
            status.textContent = status.hidden ? '' : messages[starred.state];
            if (group === stars && starred.state === 'error') {
                const link = element('a', '', 'Open GitHub Stars');
                link.href = starred.url.href;
                status.append(' ', link);
            }

            const focused = document.activeElement;
            const focusedInList = list.contains(focused);
            const path = focusedInList ? focused.closest('li')?.dataset.path : null;
            const action = focusedInList ? focused.dataset.action : null;
            const rows = group.items.map((item, index) => createRow(group, item, index));
            list.replaceChildren(...rows);

            if (focusedInList) {
                const row = rows.find(candidate => candidate.dataset.path === path);
                const target = row?.querySelector(`[data-action="${action}"]:enabled`)
                    ?? row?.querySelector('a') ?? edit;
                target.focus({ preventScroll: true });
            }
        }

        render();
        return { section, render };
    }

    function createPanel() {
        const panel = element('section', 'better-github');
        panel.setAttribute('aria-label', 'BetterGitHub shortcuts');

        for (const group of groups) {
            const { section, render } = createSection(group);
            if (panel.childElementCount) panel.append(element('hr'));
            panel.append(section);
            panel.addEventListener('better-github-render', render);
        }

        return panel;
    }

    return createPanel();
}
