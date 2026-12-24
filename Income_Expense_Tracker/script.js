const STORAGE_KEY = "pennypilot_transactions";
let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let editingId = null;

const form = document.getElementById("transactionForm");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");
const errorMessage = document.getElementById("formError");
const transactionList = document.getElementById("transactionList");

const formatMoney = (amount) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", minimumFractionDigits: 2
}).format(amount);

const saveTransactions = () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
};

const updateSummary = () => {
  const income = transactions
    .filter((item) => item.type === "income")
    .reduce((total, item) => total + item.amount, 0);
  const expenses = transactions
    .filter((item) => item.type === "expense")
    .reduce((total, item) => total + item.amount, 0);

  document.getElementById("totalIncome").textContent = formatMoney(income);
  document.getElementById("totalExpense").textContent = formatMoney(expenses);
  document.getElementById("balance").textContent = formatMoney(income - expenses);
};

const formatDate = (date) => new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
  day: "2-digit", month: "short", year: "numeric"
});

const renderTransactions = () => {
  const searchText = document.getElementById("searchInput").value.toLowerCase().trim();
  const filterType = document.getElementById("filterType").value;

  const visibleTransactions = transactions
    .filter((item) => filterType === "all" || item.type === filterType)
    .filter((item) => `${item.description} ${item.category}`.toLowerCase().includes(searchText))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  if (visibleTransactions.length === 0) {
    const message = transactions.length === 0
      ? "Add your first income or expense to get started."
      : "Try changing your search or filter.";
    transactionList.innerHTML = `<div class="empty-state"><div class="empty-icon">₹</div><h3>${transactions.length === 0 ? "No transactions yet" : "No matching transactions"}</h3><p>${message}</p></div>`;
  } else {
    transactionList.innerHTML = visibleTransactions.map((item) => `
      <article class="transaction-item">
        <div class="transaction-symbol ${item.type}">${item.type === "income" ? "↗" : "↘"}</div>
        <div class="transaction-info">
          <h3>${escapeHTML(item.description)}</h3>
          <p>${escapeHTML(item.category)} · ${formatDate(item.date)}</p>
        </div>
        <div class="transaction-right">
          <div class="transaction-amount ${item.type}">${item.type === "income" ? "+" : "−"}${formatMoney(item.amount)}</div>
          <div class="item-actions">
            <button class="text-action" data-action="edit" data-id="${item.id}" type="button">Edit</button>
            <button class="text-action delete" data-action="delete" data-id="${item.id}" type="button">Delete</button>
          </div>
        </div>
      </article>`).join("");
  }

  document.getElementById("transactionCount").textContent =
    `${transactions.length} transaction${transactions.length === 1 ? "" : "s"}`;
  updateSummary();
};

const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
}[character]));

const resetForm = () => {
  form.reset();
  dateInput.value = new Date().toISOString().slice(0, 10);
  editingId = null;
  errorMessage.textContent = "";
  document.getElementById("formTitle").textContent = "Add a transaction";
  document.getElementById("submitButton").textContent = "＋ Add transaction";
  document.getElementById("cancelEdit").classList.add("hidden");
};

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const description = descriptionInput.value.trim();
  const amount = Number(amountInput.value);
  const type = typeInput.value;
  const category = categoryInput.value;
  const date = dateInput.value;

  if (!description || !amountInput.value || !category || !date) {
    errorMessage.textContent = "Please fill in all fields.";
    return;
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    errorMessage.textContent = "Amount must be a number greater than zero.";
    amountInput.focus();
    return;
  }

  const transaction = { id: editingId || Date.now(), description, amount, type, category, date };
  if (editingId) {
    transactions = transactions.map((item) => item.id === editingId ? transaction : item);
  } else {
    transactions.push(transaction);
  }

  saveTransactions();
  resetForm();
  renderTransactions();
});

transactionList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const id = Number(button.dataset.id);
  const action = button.dataset.action;
  const selected = transactions.find((item) => item.id === id);
  if (!selected) return;

  if (action === "delete") {
    if (!window.confirm(`Delete "${selected.description}"?`)) return;
    transactions = transactions.filter((item) => item.id !== id);
    if (editingId === id) resetForm();
    saveTransactions();
    renderTransactions();
  }

  if (action === "edit") {
    editingId = id;
    descriptionInput.value = selected.description;
    amountInput.value = selected.amount;
    typeInput.value = selected.type;
    categoryInput.value = selected.category;
    dateInput.value = selected.date;
    document.getElementById("formTitle").textContent = "Edit transaction";
    document.getElementById("submitButton").textContent = "Save changes";
    document.getElementById("cancelEdit").classList.remove("hidden");
    errorMessage.textContent = "";
    descriptionInput.focus();
    document.querySelector(".form-panel").scrollIntoView({ behavior: "smooth", block: "start" });
  }
});

document.getElementById("cancelEdit").addEventListener("click", resetForm);
document.getElementById("searchInput").addEventListener("input", renderTransactions);
document.getElementById("filterType").addEventListener("change", renderTransactions);

document.getElementById("themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const isDark = document.body.classList.contains("dark");
  document.getElementById("themeToggle").textContent = isDark ? "☀" : "☾";
  localStorage.setItem("pennypilot_theme", isDark ? "dark" : "light");
});

const savedTheme = localStorage.getItem("pennypilot_theme");
if (savedTheme === "dark") {
  document.body.classList.add("dark");
  document.getElementById("themeToggle").textContent = "☀";
}

document.getElementById("exportButton").addEventListener("click", () => {
  if (transactions.length === 0) {
    alert("There are no transactions to export yet.");
    return;
  }
  const headings = ["Description", "Amount", "Type", "Category", "Date"];
  const rows = transactions.map(({ description, amount, type, category, date }) =>
    [description, amount, type, category, date].map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")
  );
  const csv = [headings.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "pennypilot-transactions.csv";
  link.click();
  URL.revokeObjectURL(url);
});

document.getElementById("todayLabel").textContent = new Date().toLocaleDateString("en-IN", {
  weekday: "short", day: "numeric", month: "short", year: "numeric"
});
dateInput.value = new Date().toISOString().slice(0, 10);
renderTransactions();
