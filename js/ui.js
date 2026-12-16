import { SHELVES, subscribe, hasBook, addBook, moveBook, removeBook } from './store.js';

const shelvesEl = document.querySelector('#shelves');
const countEl = document.querySelector('#shelf-count');

const ACTIONS = {
    'to-read': [{ action: 'move', shelf: 'reading', label: 'Zaczynam czytać' }],
    reading: [
        { action: 'move', shelf: 'to-read', label: 'Odłóż' },
        { action: 'move', shelf: 'read', label: 'Przeczytana' },
    ],
    read: [{ action: 'move', shelf: 'reading', label: 'Czytam jeszcze raz' }],
};


function el(tag, className = '', text) {
    const node = document.createElement(tag);
    if (className) {
        node.className = className;
    }
    if (text !== undefined) {
        node.textContent = text;
    }
    return node;
}


function createCover(book) {
    const cover = el('div', 'cover shelf-cover');

    const showFallback = () => {
        cover.replaceChildren(el('span', 'cover-title', book.title));
        cover.classList.add(`cover--${book.title.length % 4}`);
    };

    if (!book.cover) {
        showFallback();
        return cover;
    }

    const img = el('img');
    img.src = book.cover;
    img.alt = ''; 
    img.loading = 'lazy';
    img.addEventListener('error', showFallback, { once: true });
    cover.append(img);
    return cover;
}

function createButton(label, action, shelf) {
    const button = el('button', 'shelf-btn', label);
    button.type = 'button';
    button.dataset.action = action;
    if (shelf) {
        button.dataset.shelf = shelf;
    }
    return button;
}

function createBookItem(book) {
    const item = el('li', 'shelf-book');
    item.dataset.id = book.id;

    const info = el('div', 'shelf-book-info');
    info.append(el('h4', 'shelf-book-title', book.title), el('p', 'book-meta', book.author));

    const actions = el('div', 'shelf-actions');
    for (const { action, shelf, label } of ACTIONS[book.shelf]) {
        actions.append(createButton(label, action, shelf));
    }
    const remove = createButton('Usuń', 'remove');
    remove.classList.add('shelf-btn--remove');
    remove.setAttribute('aria-label', `Usuń „${book.title}”`);
    actions.append(remove);
    info.append(actions);

    item.append(createCover(book), info);
    return item;
}

function createShelf(shelf, books) {
    const onShelf = books.filter((book) => book.shelf === shelf.id);

    const section = el('section', 'shelf');
    section.setAttribute('aria-labelledby', `shelf-${shelf.id}`);

    const head = el('div', 'shelf-head');
    const title = el('h3', '', shelf.name);
    title.id = `shelf-${shelf.id}`;
    head.append(title, el('span', 'badge', onShelf.length));
    section.append(head);

    if (onShelf.length === 0) {
        section.append(el('p', 'shelf-empty', 'Pusto na tej półce.'));
    } else {
        const list = el('ul', 'shelf-list');
        list.append(...onShelf.map(createBookItem));
        section.append(list);
    }
    return section;
}

function renderShelves(books) {
    shelvesEl.replaceChildren(...SHELVES.map((shelf) => createShelf(shelf, books)));
}

function renderCount(books) {
    countEl.textContent = books.length;
}

function syncAddButtons() {
    document.querySelectorAll('#results .add-btn').forEach((button) => {
        const onShelf = hasBook(button.dataset.id);
        button.disabled = onShelf;
        button.textContent = onShelf ? '✓ Na półce' : '+ Na półkę';
    });
}


function handleShelvesClick(event) {
    const button = event.target.closest('button[data-action]');
    if (!button) {
        return;
    }

    const id = button.closest('.shelf-book').dataset.id;
    const { action, shelf } = button.dataset;

    if (action === 'move') {
        moveBook(id, shelf);
    } else if (action === 'remove') {
        removeBook(id);
    }
}

export function initShelves() {
    document.addEventListener('add-to-shelf', (event) => addBook(event.detail));

    shelvesEl.addEventListener('click', handleShelvesClick);

    subscribe((books) => {
        renderShelves(books);
        renderCount(books);
        syncAddButtons();
    });
}