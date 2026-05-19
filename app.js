const pizzas = document.querySelectorAll(".order-button");
const modal = document.querySelector("#order-modal");
const orderForm = document.querySelector("#order-form");
const pizzaInput = document.querySelector("#pizza-input");
const nameInput = document.querySelector("#name-input");
const addressInput = document.querySelector("#address-input");
const phoneInput = document.querySelector("#phone-input");
const toast = document.querySelector("#toast");
const closeModalButtons = document.querySelectorAll("[data-close-modal]");

const API_ORDERS_URL = "/api/orders";
const PHONE_PREFIX = "+38";
const PHONE_PATTERN = /^\+380\d{9}$/;

let selectedPizza = null;
let selectedPriceValue = null;

const fields = {
  name: {
    input: nameInput,
    error: document.querySelector("#name-error"),
  },
  address: {
    input: addressInput,
    error: document.querySelector("#address-error"),
  },
  phone: {
    input: phoneInput,
    error: document.querySelector("#phone-error"),
  },
};

function setFieldError(fieldName, message) {
  const field = fields[fieldName];

  field.error.textContent = message;
  field.input.setAttribute("aria-invalid", message ? "true" : "false");
}

function clearErrors() {
  Object.keys(fields).forEach((fieldName) => {
    setFieldError(fieldName, "");
  });
}

function validateOrder({ name, address, phone }) {
  const errors = {};

  if (!name) {
    errors.name = "Введи имя.";
  }

  if (!address) {
    errors.address = "Введи адрес доставки.";
  }

  if (!phone || phone === PHONE_PREFIX) {
    errors.phone = "Введи телефон.";
  } else if (!PHONE_PATTERN.test(phone)) {
    errors.phone = "Телефон должен быть в формате +380XXXXXXXXX.";
  }

  return errors;
}

function showErrors(errors) {
  clearErrors();

  Object.entries(errors).forEach(([fieldName, message]) => {
    if (fields[fieldName]) {
      setFieldError(fieldName, message);
    }
  });
}

function focusFirstError(errors) {
  const firstInvalidField = Object.keys(errors).find((fieldName) => fields[fieldName]);

  if (firstInvalidField) {
    fields[firstInvalidField].input.focus();
  }
}

function normalizePhoneInput() {
  const userDigits = phoneInput.value.replace(/\D/g, "").replace(/^38/, "").slice(0, 10);
  phoneInput.value = `${PHONE_PREFIX}${userDigits}`;
}

function ensurePhonePrefix() {
  if (!phoneInput.value.startsWith(PHONE_PREFIX)) {
    normalizePhoneInput();
  }
}

function openModal(pizzaName, pizzaPriceValue) {
  selectedPizza = pizzaName;
  selectedPriceValue = Number(pizzaPriceValue);
  pizzaInput.value = pizzaName;
  phoneInput.value = PHONE_PREFIX;
  clearErrors();
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  nameInput.focus();
}

function closeModal() {
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
  selectedPizza = null;
  selectedPriceValue = null;
  orderForm.reset();
  phoneInput.value = PHONE_PREFIX;
  clearErrors();
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");

  window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2600);
}

async function createOrder(order) {
  const response = await fetch(API_ORDERS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(order),
  });

  const responseData = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (responseData.errors) {
      throw responseData.errors;
    }

    throw new Error(responseData.message || "Не удалось отправить заказ.");
  }

  return responseData;
}

pizzas.forEach((button) => {
  button.addEventListener("click", () => {
    openModal(button.dataset.pizza, button.dataset.priceValue);
  });
});

closeModalButtons.forEach((button) => {
  button.addEventListener("click", closeModal);
});

Object.keys(fields).forEach((fieldName) => {
  fields[fieldName].input.addEventListener("input", () => {
    if (fieldName === "phone") {
      normalizePhoneInput();
    }

    setFieldError(fieldName, "");
  });
});

phoneInput.addEventListener("focus", ensurePhonePrefix);
phoneInput.addEventListener("blur", ensurePhonePrefix);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && modal.classList.contains("is-open")) {
    closeModal();
  }
});

orderForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formData = new FormData(orderForm);
  const orderData = {
    name: formData.get("name").trim(),
    address: formData.get("address").trim(),
    phone: formData.get("phone").trim(),
    pizza: selectedPizza,
    priceValue: selectedPriceValue,
  };
  const errors = validateOrder(orderData);

  if (Object.keys(errors).length > 0) {
    showErrors(errors);
    focusFirstError(errors);
    return;
  }

  try {
    const createdOrder = await createOrder(orderData);
    closeModal();
    showToast(`Заказ №${createdOrder.orderNumber} принят. Спасибо!`);
  } catch (error) {
    if (error && typeof error === "object" && !(error instanceof Error)) {
      showErrors(error);
      focusFirstError(error);
      return;
    }

    showToast(error.message || "Не удалось отправить заказ.");
  }
});
