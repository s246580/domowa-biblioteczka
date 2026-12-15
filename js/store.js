const STORAGE_KEY = 'biblioteczka-polki';

export const MAX_RATING = 5;

export const SHELVES = [
    { id: 'to-read', name: 'Do przeczytania' },
    { id: 'reading', name: 'Czytam' },
    { id: 'read', name: 'Przeczytane' },
];

let books = load();
const listeners = new Set();

function isValidBook(book) {
    return (
        typeof book?.id === 'string' &&
        typeof book.title === 'string' &&
        SHELVES.some((shelf) => shelf.id === book.shelf)
    );
}

function isValidReview(review) {
    return (
        Number.isInteger(review?.rating) &&
        review.rating >= 1 &&
        review.rating <= MAX_RATING &&
        typeof review.finishedAt === 'string'
    );
}

function load() {
    try {
        const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (!Array.isArray(data)) {
            return [];
        }
        return data.filter(isValidBook).map((book) => ({
            ...book,
            author: typeof book.author === 'string' ? book.author : 'Autor nieznany',
            review: isValidReview(book.review) ? book.review : null,
        }));
    } catch (error) {
        return [];
    }
}

function save() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
    } catch (error) {
    }
}

function notify() {
    save();
    const snapshot = getBooks();
    listeners.forEach((listener) => listener(snapshot));
}

export function subscribe(listener) {
    listeners.add(listener);
    listener(getBooks());
    return () => listeners.delete(listener);
}

export function getBooks() {
    return structuredClone(books);
}

export function getBook(id) {
    const book = books.find((item) => item.id === id);
    return book ? structuredClone(book) : null;
}

export function hasBook(id) {
    return books.some((item) => item.id === id);
}

export function addBook(book) {
    if (!book || hasBook(book.id)) {
        return;
    }
    books = [...books, { ...book, shelf: 'to-read', review: null }];
    notify();
}

export function moveBook(id, shelf) {
    if (!SHELVES.some((item) => item.id === shelf)) {
        return;
    }
    books = books.map((book) => (book.id === id ? { ...book, shelf } : book));
    notify();
}

export function finishBook(id, review) {
    const rating = Number(review.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > MAX_RATING) {
        return;
    }
    books = books.map((book) =>
        book.id === id ? { ...book, shelf: 'read', review: { ...review, rating } } : book,
    );
    notify();
}

export function removeBook(id) {
    books = books.filter((book) => book.id !== id);
    notify();
}