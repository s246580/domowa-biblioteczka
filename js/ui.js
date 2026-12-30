import {
    SHELVES,
    MAX_RATING,
    subscribe,
    getBook,
    hasBook,
    addBook,
    moveBook,
    finishBook,
    removeBook,
} from './store.js';

const shelvesEl = document.querySelector('#shelves');
const countEl = document.querySelector('#shelf-count');
const dialog = document.querySelector('#finish-dialog');
const form = document.querySelector('#finish-form');
const dialogBook = document.querySelector('#finish-book');
const rating = document.querySelector('#finish-rating');
const ratingError = document.querySelector('#rating-error');
const dateInput = form.elements.finishedAt;
const noteInput = form.elements.note;

const ACTIONS = {
    'to-read': [{ action: 'move', shelf: 'reading', label: 'Zaczynam czytać' }],
    reading: [
        { action: 'move', shelf: 'to-read', label: 'Odłóż' },
        { action: 'finish', label: 'Przeczytana' },
    ],
    read: [
        { action: 'move', shelf: 'reading', label: 'Czytam jeszcze raz' },
        { action: 'finish', label: 'Edytuj ocenę' },
    ],
};

let finishingId = null;
let renderedKeys = new Set();
let isFirstRender = true;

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

function today() {
    const now = new Date();
    const pad = (number) => String(number).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function formatDate(isoDate) {
    const [year, month, day] = isoDate.split('-');
    return `${day}.${month}.${year}`;
}

function showView(id) {
    document.querySelectorAll('.view').forEach((view) => {
        view.hidden = view.id !== id;
    });
    document.querySelectorAll('.tabs a').forEach((tab) => {
        if (tab.hash === `#${id}`) {
            tab.setAttribute('aria-current', 'page');
        } else {
            tab.removeAttribute('aria-current');
        }
    });
}

function handleNavClick(event) {
    const link = event.target.closest('a[href^="#"]');
    if (!link) {
        return;
    }
    event.preventDefault();
    showView(link.hash.slice(1));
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

function createReview({ rating: value, finishedAt, note }) {
    const review = el('div', 'review');
    const stars = el('span', 'review-stars', '★'.repeat(value) + '☆'.repeat(MAX_RATING - value));
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', `Ocena: ${value} na ${MAX_RATING}`);

    review.append(stars, el('p', 'book-meta', `Skończona ${formatDate(finishedAt)}`));
    if (note) {
        review.append(el('p', 'review-note', note));
    }
    return review;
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

    if (!isFirstRender && !renderedKeys.has(`${book.id}:${book.shelf}`)) {
        item.classList.add('is-new');
    }

    const info = el('div', 'shelf-book-info');
    info.append(el('h4', 'shelf-book-title', book.title), el('p', 'book-meta', book.author));

    if (book.shelf === 'read' && book.review) {
        info.append(createReview(book.review));
    }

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

    renderedKeys = new Set(books.map((book) => `${book.id}:${book.shelf}`));
    isFirstRender = false;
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
    } else if (action === 'finish') {
        openFinishDialog(id);
    }
}

function openFinishDialog(id) {
    const book = getBook(id);
    if (!book) {
        return;
    }

    finishingId = id;
    form.reset();
    dialogBook.textContent = `${book.title} · ${book.author}`;
    rating.value = book.review?.rating ?? 0;
    dateInput.max = today();
    dateInput.value = book.review?.finishedAt ?? today();
    noteInput.value = book.review?.note ?? '';
    ratingError.textContent = '';
    dialog.showModal();
}

function handleFinishSubmit(event) {
    event.preventDefault();

    const value = Number(rating.value);
    if (!Number.isInteger(value) || value < 1 || value > MAX_RATING) {
        ratingError.textContent = `Wybierz ocenę od 1 do ${MAX_RATING} gwiazdek.`;
        return;
    }

    finishBook(finishingId, {
        rating: value,
        finishedAt: dateInput.value,
        note: noteInput.value.trim(),
    });
    dialog.close();
}

export function initShelves() {
    showView('szukaj');
    document.querySelector('.site-header').addEventListener('click', handleNavClick);

    document.addEventListener('add-to-shelf', (event) => addBook(event.detail));

    shelvesEl.addEventListener('click', handleShelvesClick);

    form.addEventListener('submit', handleFinishSubmit);
    form.querySelector('[data-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
        finishingId = null;
    });
    rating.addEventListener('rating-change', () => {
        ratingError.textContent = '';
    });

    subscribe((books) => {
        renderShelves(books);
        renderCount(books);
        syncAddButtons();
    });
}