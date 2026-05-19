const express = require("express");
const path = require("path");

const app = express();
const PORT = 3000;
const STATUSES = ["принят", "в работе", "доставляется", "выполнен"];
const PHONE_PATTERN = /^\+380\d{9}$/;

let orders = [];
let nextOrderNumber = 1;

app.use(express.json());
app.use(express.static(__dirname));

function getSortedOrders() {
  return [...orders].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

function validateOrderPayload(payload) {
  const name = String(payload.name || "").trim();
  const address = String(payload.address || "").trim();
  const phone = String(payload.phone || "").trim();
  const pizza = String(payload.pizza || "").trim();
  const priceValue = Number(payload.priceValue);
  const errors = {};

  if (!name) {
    errors.name = "Введи имя.";
  }

  if (!address) {
    errors.address = "Введи адрес доставки.";
  }

  if (!phone) {
    errors.phone = "Введи телефон.";
  } else if (!PHONE_PATTERN.test(phone)) {
    errors.phone = "Телефон должен быть в формате +380XXXXXXXXX.";
  }

  if (!pizza) {
    errors.pizza = "Не выбрана пицца.";
  }

  if (!Number.isFinite(priceValue) || priceValue <= 0) {
    errors.priceValue = "Некорректная цена.";
  }

  return {
    data: { name, address, phone, pizza, priceValue },
    errors,
  };
}

app.get("/api/orders", (req, res) => {
  res.json(getSortedOrders());
});

app.post("/api/orders", (req, res) => {
  const { data, errors } = validateOrderPayload(req.body);

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ errors });
  }

  const order = {
    id: nextOrderNumber,
    orderNumber: nextOrderNumber,
    ...data,
    status: "принят",
    createdAt: new Date().toISOString(),
  };

  orders.push(order);
  nextOrderNumber += 1;

  return res.status(201).json(order);
});

app.patch("/api/orders/:id", (req, res) => {
  const orderId = Number(req.params.id);
  const nextStatus = String(req.body.status || "").trim();
  const order = orders.find((item) => item.id === orderId);

  if (!order) {
    return res.status(404).json({ message: "Заказ не найден." });
  }

  if (!STATUSES.includes(nextStatus)) {
    return res.status(400).json({ message: "Некорректный статус." });
  }

  order.status = nextStatus;
  return res.json(order);
});

app.delete("/api/orders", (req, res) => {
  orders = [];
  nextOrderNumber = 1;
  return res.status(204).send();
});

app.listen(PORT, () => {
  console.log(`Pizza app is running at http://localhost:${PORT}`);
});
