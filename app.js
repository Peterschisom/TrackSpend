/**
 * TrackSpend — Student Expense Tracker
 * Application logic (vanilla JavaScript)
 *
 * Security: All DOM content is built using createElement / textContent.
 * No innerHTML, outerHTML, document.write, or insertAdjacentHTML is used.
 */

(function () {
    'use strict';

    // --- State ---
    let expenses = [];
    let nextId = 1;

    // --- DOM References ---
    const form = document.getElementById('expense-form');
    const nameInput = document.getElementById('expense-name');
    const amountInput = document.getElementById('expense-amount');
    const expenseList = document.getElementById('expense-list');
    const totalAmountEl = document.getElementById('total-amount');
    const totalItemsEl = document.getElementById('total-items');
    const emptyState = document.getElementById('empty-state');
    const countBadge = document.getElementById('expense-count-badge');

    // --- Helpers ---

    /**
     * Formats a number as Nigerian Naira currency string.
     * @param {number} amount
     * @returns {string}
     */
    function formatNaira(amount) {
        return '₦' + amount.toLocaleString('en-NG', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    }

    /**
     * Returns a short human-readable timestamp.
     * @returns {string}
     */
    function getTimestamp() {
        const now = new Date();
        return now.toLocaleDateString('en-NG', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        }) + ', ' + now.toLocaleTimeString('en-NG', {
            hour: '2-digit',
            minute: '2-digit',
        });
    }

    /**
     * Creates a toast notification (no alert/confirm/prompt per security guidelines).
     * @param {string} message
     * @param {'success' | 'remove'} type
     */
    function showToast(message, type) {
        // Remove any existing toast
        const existing = document.querySelector('.toast');
        if (existing) {
            existing.remove();
        }

        const toast = document.createElement('div');
        toast.className = 'toast';
        if (type === 'remove') {
            toast.classList.add('toast-remove');
        }
        toast.textContent = message;
        document.body.appendChild(toast);

        // Trigger reflow for animation
        void toast.offsetWidth;
        toast.classList.add('show');

        setTimeout(function () {
            toast.classList.remove('show');
            setTimeout(function () {
                toast.remove();
            }, 300);
        }, 2200);
    }

    // --- Core Functions ---

    /**
     * Re-calculates and renders the total amount display.
     */
    function updateTotal() {
        const total = expenses.reduce(function (sum, exp) {
            return sum + exp.amount;
        }, 0);

        totalAmountEl.textContent = formatNaira(total);
        totalItemsEl.textContent = expenses.length + (expenses.length === 1 ? ' item' : ' items');
        countBadge.textContent = String(expenses.length);

        // Pulse animation
        totalAmountEl.classList.remove('pulse');
        void totalAmountEl.offsetWidth;
        totalAmountEl.classList.add('pulse');
    }

    /**
     * Toggles the empty-state message visibility.
     */
    function toggleEmptyState() {
        if (expenses.length === 0) {
            emptyState.style.display = 'flex';
        } else {
            emptyState.style.display = 'none';
        }
    }

    /**
     * Creates a trash-icon SVG element using DOMParser (no innerHTML).
     * @returns {SVGElement}
     */
    function createTrashIcon() {
        const svgMarkup = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>';
        const doc = new DOMParser().parseFromString(svgMarkup, 'image/svg+xml');
        return doc.documentElement;
    }

    /**
     * Builds and appends a single expense item DOM element.
     * Uses only createElement / textContent for XSS safety.
     * @param {Object} expense
     * @param {number} visualIndex
     */
    function renderExpenseItem(expense, visualIndex) {
        var item = document.createElement('div');
        item.className = 'expense-item';
        item.setAttribute('data-id', String(expense.id));

        // Index badge
        var indexEl = document.createElement('span');
        indexEl.className = 'expense-item-index';
        indexEl.textContent = String(visualIndex);
        item.appendChild(indexEl);

        // Details
        var details = document.createElement('div');
        details.className = 'expense-item-details';

        var nameEl = document.createElement('p');
        nameEl.className = 'expense-item-name';
        nameEl.textContent = expense.name;
        nameEl.title = expense.name;
        details.appendChild(nameEl);

        var dateEl = document.createElement('p');
        dateEl.className = 'expense-item-date';
        dateEl.textContent = expense.timestamp;
        details.appendChild(dateEl);

        item.appendChild(details);

        // Amount
        var amountEl = document.createElement('span');
        amountEl.className = 'expense-item-amount';
        amountEl.textContent = formatNaira(expense.amount);
        item.appendChild(amountEl);

        // Remove button
        var removeBtn = document.createElement('button');
        removeBtn.className = 'btn-remove';
        removeBtn.type = 'button';
        removeBtn.title = 'Remove expense';
        removeBtn.setAttribute('aria-label', 'Remove ' + expense.name);
        removeBtn.appendChild(createTrashIcon());

        removeBtn.addEventListener('click', function () {
            removeExpense(expense.id, item);
        });

        item.appendChild(removeBtn);

        expenseList.appendChild(item);
    }

    /**
     * Fully re-renders the expense list from state.
     */
    function renderList() {
        // Clear all items except the empty state
        var children = Array.from(expenseList.children);
        children.forEach(function (child) {
            if (child !== emptyState) {
                child.remove();
            }
        });

        expenses.forEach(function (expense, i) {
            renderExpenseItem(expense, i + 1);
        });

        toggleEmptyState();
        updateTotal();
    }

    /**
     * Validates and sanitizes user input, then adds an expense.
     * @param {string} name
     * @param {number} amount
     */
    function addExpense(name, amount) {
        // Input validation (allow-list approach)
        var sanitizedName = name.trim();
        if (sanitizedName.length === 0 || sanitizedName.length > 100) {
            showToast('Please enter a valid expense name (1–100 chars).', 'remove');
            return;
        }

        if (isNaN(amount) || amount <= 0 || amount > 999999999) {
            showToast('Please enter a valid amount (₦0.01 – ₦999,999,999).', 'remove');
            return;
        }

        // Round to 2 decimal places
        amount = Math.round(amount * 100) / 100;

        var expense = {
            id: nextId++,
            name: sanitizedName,
            amount: amount,
            timestamp: getTimestamp(),
        };

        expenses.push(expense);

        // Render the new item
        renderExpenseItem(expense, expenses.length);
        toggleEmptyState();
        updateTotal();

        showToast('Added: ' + sanitizedName, 'success');
    }

    /**
     * Removes an expense by ID with exit animation.
     * @param {number} id
     * @param {HTMLElement} itemEl
     */
    function removeExpense(id, itemEl) {
        var expense = expenses.find(function (e) { return e.id === id; });
        if (!expense) return;

        itemEl.classList.add('removing');

        setTimeout(function () {
            expenses = expenses.filter(function (e) { return e.id !== id; });
            renderList();
            showToast('Removed: ' + expense.name, 'remove');
        }, 300);
    }

    // --- Event Listeners ---

    form.addEventListener('submit', function (e) {
        e.preventDefault();

        var name = nameInput.value;
        var amount = parseFloat(amountInput.value);

        addExpense(name, amount);

        // Reset form
        form.reset();
        nameInput.focus();
    });

    // --- Init ---
    toggleEmptyState();
    updateTotal();
})();
