// Elementos del DOM
const balanceEl = document.getElementById('balance');
const moneyPlusEl = document.getElementById('money-plus');
const moneyMinusEl = document.getElementById('money-minus');
const listEl = document.getElementById('list');
const textInput = document.getElementById('text');
const typeInput = document.getElementById('type');
const amountInput = document.getElementById('amount');
const categoryInput = document.getElementById('category');
const filterCategory = document.getElementById('filter-category');
const emptyMsg = document.getElementById('empty-msg');
const addBtn = document.getElementById('add-btn');

// Cargar historial guardado de forma segura
let transactions = [];
try {
    const saved = localStorage.getItem('transactions_gtq');
    transactions = saved ? JSON.parse(saved) : [];
} catch (err) {
    transactions = [];
}

let currentTotals = { balance: 0, income: 0, expense: 0 };

// Formateo de moneda en Quetzales (Q)
function formatQuetzales(num) {
    const isNegative = num < 0;
    const formatted = Math.abs(num).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
    return `${isNegative ? '-' : ''}Q${formatted}`;
}

// Animación fluida para los números
function animateNumber(element, start, end, prefix = '', duration = 450) {
    if (start === end) {
        element.innerText = `${prefix}${formatQuetzales(end)}`;
        return;
    }

    const startTime = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easeProgress = 1 - Math.pow(1 - progress, 4);
        const currentVal = start + (end - start) * easeProgress;

        element.innerText = `${prefix}${formatQuetzales(currentVal)}`;

        if (progress < 1) {
            requestAnimationFrame(update);
        } else {
            element.innerText = `${prefix}${formatQuetzales(end)}`;
        }
    }

    requestAnimationFrame(update);
}

// Efecto de vibración en campos vacíos o inválidos
function triggerShake(inputElement) {
    inputElement.classList.remove('shake-error');
    void inputElement.offsetWidth;
    inputElement.classList.add('shake-error');
    inputElement.focus();
}

// Agregar movimiento
function addTransaction() {
    const textVal = textInput.value.trim();
    const rawAmount = parseFloat(amountInput.value);

    if (textVal === '') {
        triggerShake(textInput);
        return;
    }

    if (isNaN(rawAmount) || rawAmount <= 0) {
        triggerShake(amountInput);
        return;
    }

    const finalAmount = typeInput.value === 'expense' ? -Math.abs(rawAmount) : Math.abs(rawAmount);

    const transaction = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        text: textVal,
        amount: finalAmount,
        category: categoryInput.value,
        date: new Date().toLocaleDateString('es-GT', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        })
    };

    transactions.unshift(transaction);
    updateLocalStorage();
    renderList(transaction.id);
    updateValues();

    // Limpiar formulario
    textInput.value = '';
    amountInput.value = '';
    textInput.focus();
}

// Dibujar movimiento en la lista
function addTransactionDOM(transaction, isNew = false) {
    const isExpense = transaction.amount < 0;
    const sign = isExpense ? '-' : '+';
    const itemClass = isExpense ? 'minus' : 'plus';

    const item = document.createElement('li');
    item.classList.add(itemClass);
    item.setAttribute('data-id', transaction.id);

    if (isNew) {
        item.classList.add('item-enter');
    }

    item.innerHTML = `
        <div class="item-info">
            <span class="item-title">${transaction.text}</span>
            <span class="item-meta">${transaction.category} • ${transaction.date}</span>
        </div>
        <div class="item-right">
            <span class="item-amount ${itemClass}">${sign}${formatQuetzales(Math.abs(transaction.amount))}</span>
            <button type="button" class="delete-btn" onclick="removeTransaction(${transaction.id})" title="Eliminar movimiento">✕</button>
        </div>
    `;

    listEl.appendChild(item);
}

// Actualizar tarjetas de resumen
function updateValues() {
    const amounts = transactions.map(t => t.amount);

    const total = amounts.reduce((acc, item) => acc + item, 0);
    const income = amounts
        .filter(item => item > 0)
        .reduce((acc, item) => acc + item, 0);
    const expense = amounts
        .filter(item => item < 0)
        .reduce((acc, item) => acc + item, 0) * -1;

    animateNumber(balanceEl, currentTotals.balance, total, '');
    animateNumber(moneyPlusEl, currentTotals.income, income, '+');
    animateNumber(moneyMinusEl, currentTotals.expense, expense, '-');

    currentTotals = { balance: total, income, expense };
}

// Eliminar movimiento
function removeTransaction(id) {
    const itemElement = document.querySelector(`li[data-id="${id}"]`);
    
    if (itemElement) {
        itemElement.classList.add('item-exit');
        setTimeout(() => {
            transactions = transactions.filter(t => t.id !== id);
            updateLocalStorage();
            renderList();
            updateValues();
        }, 280);
    } else {
        transactions = transactions.filter(t => t.id !== id);
        updateLocalStorage();
        renderList();
        updateValues();
    }
}

// Guardar en memoria local
function updateLocalStorage() {
    try {
        localStorage.setItem('transactions_gtq', JSON.stringify(transactions));
    } catch (err) {
        console.warn('No se pudo guardar en localStorage');
    }
}

// Renderizar historial
function renderList(newTransactionId = null) {
    listEl.innerHTML = '';
    const selectedCategory = filterCategory.value;

    const filteredTransactions = selectedCategory === 'all'
        ? transactions
        : transactions.filter(t => t.category === selectedCategory);

    if (filteredTransactions.length === 0) {
        emptyMsg.style.display = 'block';
    } else {
        emptyMsg.style.display = 'none';
        filteredTransactions.forEach(t => {
            addTransactionDOM(t, t.id === newTransactionId);
        });
    }
}

// Eventos
addBtn.addEventListener('click', addTransaction);
[textInput, amountInput].forEach(input => {
    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addTransaction();
        }
    });
});
filterCategory.addEventListener('change', () => renderList());

// Inicializar
renderList();
updateValues();
