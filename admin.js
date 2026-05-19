const API_ORDERS_URL = "/api/orders";
const STATUSES = ["принят", "в работе", "доставляется", "выполнен"];
const orderDateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const tableBody = document.querySelector("#orders-table-body");
const emptyState = document.querySelector("#empty-state");
const ordersCount = document.querySelector("#orders-count");
const statusFilter = document.querySelector("#status-filter");
const clearOrdersButton = document.querySelector("#clear-orders-button");
const toast = document.querySelector("#toast");

let orders = [];
let refreshTimer = null;

async function fetchOrders() {
  const response = await fetch(API_ORDERS_URL);

  if (!response.ok) {
    throw new Error("Не удалось загрузить заказы.");
  }

  orders = await response.json();
}

function getVisibleOrders() {
  const selectedStatus = statusFilter.value;

  if (selectedStatus === "all") {
    return orders;
  }

  return orders.filter((order) => order.status === selectedStatus);
}

function getOrderTimestamp(order) {
  const timestamp = Date.parse(order.createdAt);
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function formatOrderDate(order) {
  const timestamp = getOrderTimestamp(order);

  if (!timestamp) {
    return "—";
  }

  return orderDateFormatter.format(new Date(timestamp));
}

function getOrderNumber(order) {
  return order.orderNumber || order.id || "—";
}

function getPriceValue(order) {
  return Number.isFinite(order.priceValue) ? order.priceValue : "—";
}

function createCell(text) {
  const cell = document.createElement("td");
  cell.textContent = text;
  return cell;
}

function createStatusBadge(status) {
  const badge = document.createElement("span");
  badge.className = "status-badge";
  badge.dataset.status = status;
  badge.textContent = status;
  return badge;
}

function createStatusButtons(order) {
  const actions = document.createElement("div");
  actions.className = "status-actions";

  STATUSES.forEach((status) => {
    const button = document.createElement("button");
    button.className = "status-button";
    button.type = "button";
    button.textContent = status;
    button.dataset.orderId = order.id;
    button.dataset.status = status;
    button.disabled = order.status === status;
    actions.append(button);
  });

  return actions;
}

function renderOrders() {
  const visibleOrders = getVisibleOrders();
  tableBody.replaceChildren();

  visibleOrders.forEach((order) => {
    const row = document.createElement("tr");

    row.append(
      createCell(`№${getOrderNumber(order)}`),
      createCell(formatOrderDate(order)),
      createCell(order.pizza || "—"),
      createCell(getPriceValue(order)),
      createCell(order.name || "—"),
      createCell(order.address || "—"),
      createCell(order.phone || "—")
    );

    const statusCell = document.createElement("td");
    statusCell.append(createStatusBadge(order.status || "без статуса"));
    row.append(statusCell);

    const actionsCell = document.createElement("td");
    actionsCell.append(createStatusButtons(order));
    row.append(actionsCell);

    tableBody.append(row);
  });

  emptyState.hidden = visibleOrders.length > 0;
  ordersCount.textContent = `${visibleOrders.length} ${getOrderWord(visibleOrders.length)}`;
}

function getOrderWord(count) {
  const lastDigit = count % 10;
  const lastTwoDigits = count % 100;

  if (lastDigit === 1 && lastTwoDigits !== 11) {
    return "заказ";
  }

  if ([2, 3, 4].includes(lastDigit) && ![12, 13, 14].includes(lastTwoDigits)) {
    return "заказа";
  }

  return "заказов";
}

async function loadAndRenderOrders({ silent = false } = {}) {
  try {
    await fetchOrders();
    renderOrders();
  } catch (error) {
    if (!silent) {
      showToast(error.message || "Не удалось обновить заказы.");
    }
  }
}

async function updateOrderStatus(orderId, nextStatus) {
  const response = await fetch(`${API_ORDERS_URL}/${orderId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ status: nextStatus }),
  });

  if (!response.ok) {
    const responseData = await response.json().catch(() => ({}));
    throw new Error(responseData.message || "Не удалось обновить статус.");
  }

  await loadAndRenderOrders();
  showToast("Статус обновлен.");
}

async function clearOrders() {
  const confirmed = confirm("Удалить все заказы? Это действие нельзя отменить.");

  if (!confirmed) {
    return;
  }

  const response = await fetch(API_ORDERS_URL, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error("Не удалось удалить заказы.");
  }

  await loadAndRenderOrders();
  showToast("Все заказы удалены.");
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");

  window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2600);
}

tableBody.addEventListener("click", async (event) => {
  const button = event.target.closest(".status-button");

  if (!button) {
    return;
  }

  try {
    await updateOrderStatus(button.dataset.orderId, button.dataset.status);
  } catch (error) {
    showToast(error.message || "Не удалось обновить статус.");
  }
});

statusFilter.addEventListener("change", renderOrders);
clearOrdersButton.addEventListener("click", async () => {
  try {
    await clearOrders();
  } catch (error) {
    showToast(error.message || "Не удалось удалить заказы.");
  }
});

loadAndRenderOrders();
refreshTimer = window.setInterval(() => {
  loadAndRenderOrders({ silent: true });
}, 5000);

window.addEventListener("beforeunload", () => {
  window.clearInterval(refreshTimer);
});
