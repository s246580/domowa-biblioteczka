import { subscribe, hasBook, addBook } from './store.js';

const countEl = document.querySelector('#shelf-count');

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

export function initShelves() {
    document.addEventListener('add-to-shelf', (event) => addBook(event.detail));

    subscribe((books) => {
        renderCount(books);
        syncAddButtons();
    });
}