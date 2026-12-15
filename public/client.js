const globalMessage = document.querySelector("#global-message");
const roomForm = document.querySelector("#room-form");
const guestForm = document.querySelector("#guest-form");
const reservationForm = document.querySelector("#reservation-form");
const roomsList = document.querySelector("#rooms-list");
const guestsList = document.querySelector("#guests-list");
const reservationsList = document.querySelector("#reservations-list");
const logsList = document.querySelector("#logs-list");
const roomSelect = reservationForm.elements.roomId;
const guestSelect = reservationForm.elements.guestId;
const availabilityMessage = document.querySelector("#availability-message");

const state = { rooms: [], guests: [], reservations: [], editingRoomId: null, editingGuestId: null, editingReservationId: null };

async function requestJson(url, options) {
  const response = await fetch(url, options);
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) throw new Error(data?.error ?? `Request failed (${response.status})`);
  return data;
}

function setMessage(message, isError = false) {
  globalMessage.textContent = message;
  globalMessage.classList.toggle("error", isError);
}

function queryPath(path, key, value) {
  const params = new URLSearchParams({ [key]: String(value) });
  return `${path}?${params}`;
}

function addEmptyMessage(list, text) {
  const item = document.createElement("li");
  item.className = "empty";
  item.textContent = text;
  list.append(item);
}

function addButton(container, label, action, id, className = "secondary") {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.dataset.action = action;
  button.dataset.id = String(id);
  button.className = className;
  container.append(button);
}

function renderRooms() {
  roomsList.replaceChildren();
  roomSelect.replaceChildren(new Option("Выберите комнату", ""));
  if (state.rooms.length === 0) addEmptyMessage(roomsList, "Комнаты пока не добавлены.");
  for (const room of state.rooms) {
    const item = document.createElement("li"); item.className = "record";
    const main = document.createElement("div"); main.className = "record-main";
    const title = document.createElement("p"); title.className = "record-title"; title.textContent = `Комната ${room.number} · ${room.type}`;
    const detail = document.createElement("p"); detail.className = "record-detail"; detail.textContent = `ID ${room.id} · до ${room.capacity} гостей · ${room.pricePerNight.toFixed(2)} за ночь`;
    main.append(title, detail);
    const actions = document.createElement("div"); actions.className = "record-actions";
    addButton(actions, "Изменить", "edit-room", room.id);
    addButton(actions, "Удалить", "delete-room", room.id, "danger");
    item.append(main, actions); roomsList.append(item);
    roomSelect.add(new Option(`${room.number} · ${room.type} · до ${room.capacity}`, String(room.id)));
  }
}

function renderGuests() {
  guestsList.replaceChildren();
  guestSelect.replaceChildren(new Option("Выберите гостя", ""));
  if (state.guests.length === 0) addEmptyMessage(guestsList, "Гости пока не добавлены.");
  for (const guest of state.guests) {
    const item = document.createElement("li"); item.className = "record";
    const main = document.createElement("div"); main.className = "record-main";
    const title = document.createElement("p"); title.className = "record-title"; title.textContent = guest.fullName;
    const detail = document.createElement("p"); detail.className = "record-detail"; detail.textContent = `ID ${guest.id} · ${guest.email} · ${guest.phone}`;
    main.append(title, detail);
    const actions = document.createElement("div"); actions.className = "record-actions";
    addButton(actions, "Изменить", "edit-guest", guest.id);
    addButton(actions, "Удалить", "delete-guest", guest.id, "danger");
    item.append(main, actions); guestsList.append(item);
    guestSelect.add(new Option(`${guest.fullName} · ${guest.email}`, String(guest.id)));
  }
}

function renderReservations() {
  reservationsList.replaceChildren();
  if (state.reservations.length === 0) addEmptyMessage(reservationsList, "Бронирований пока нет.");
  for (const reservation of state.reservations) {
    const room = state.rooms.find((item) => item.id === reservation.roomId);
    const guest = state.guests.find((item) => item.id === reservation.guestId);
    const item = document.createElement("li"); item.className = "record";
    const main = document.createElement("div"); main.className = "record-main";
    const title = document.createElement("p"); title.className = "record-title"; title.textContent = `Бронирование ${reservation.id} · ${reservation.status}`;
    const detail = document.createElement("p"); detail.className = "record-detail";
    detail.textContent = `${guest?.fullName ?? "Неизвестный гость"} · комната ${room?.number ?? reservation.roomId} · ${reservation.guestCount} гостей · ${reservation.checkIn} — ${reservation.checkOut}`;
    main.append(title, detail);
    const actions = document.createElement("div"); actions.className = "record-actions";
    if (reservation.status === "booked") {
      addButton(actions, "Изменить", "edit-reservation", reservation.id);
      addButton(actions, "Заселить", "status-check-in", reservation.id);
      addButton(actions, "Отменить", "status-cancel", reservation.id, "danger");
      addButton(actions, "Удалить", "delete-reservation", reservation.id, "danger");
    } else if (reservation.status === "checked-in") {
      addButton(actions, "Отметить выезд", "status-check-out", reservation.id);
    }
    item.append(main, actions); reservationsList.append(item);
  }
}

async function loadLogs() {
  const records = await requestJson("/api/logs");
  logsList.replaceChildren();
  if (records.length === 0) addEmptyMessage(logsList, "В этом запуске сервера событий пока не было.");
  for (const record of [...records].reverse()) {
    const item = document.createElement("li"); item.className = "record";
    const text = document.createElement("p"); text.className = "record-detail"; text.textContent = `[${record.timestamp}] ${record.message}`;
    item.append(text); logsList.append(item);
  }
}

async function loadAll() {
  const [rooms, guests, reservations] = await Promise.all([
    requestJson("/api/rooms"), requestJson("/api/guests"), requestJson("/api/reservations"),
  ]);
  state.rooms = rooms; state.guests = guests; state.reservations = reservations;
  renderRooms(); renderGuests(); renderReservations();
  await loadLogs();
}

function roomInput() {
  const form = new FormData(roomForm);
  return { number: Number(form.get("number")), type: form.get("type"), capacity: Number(form.get("capacity")), pricePerNight: Number(form.get("pricePerNight")) };
}

function guestInput() {
  const form = new FormData(guestForm);
  return { fullName: String(form.get("fullName")).trim(), email: String(form.get("email")).trim(), phone: String(form.get("phone")).trim() };
}

function reservationInput() {
  const form = new FormData(reservationForm);
  return { guestId: Number(form.get("guestId")), roomId: Number(form.get("roomId")), guestCount: Number(form.get("guestCount")), checkIn: form.get("checkIn"), checkOut: form.get("checkOut") };
}

roomForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const isEditing = state.editingRoomId !== null;
    const url = isEditing ? queryPath("/api/rooms", "roomId", state.editingRoomId) : "/api/rooms";
    const data = await requestJson(url, { method: isEditing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(roomInput()) });
    roomForm.reset(); state.editingRoomId = null; setMessage(data.message ?? "Комната обновлена."); await loadAll();
  } catch (error) { setMessage(error.message, true); }
});

guestForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const isEditing = state.editingGuestId !== null;
    const url = isEditing ? queryPath("/api/guests", "guestId", state.editingGuestId) : "/api/guests";
    const data = await requestJson(url, { method: isEditing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(guestInput()) });
    guestForm.reset(); state.editingGuestId = null; setMessage(data.message ?? "Данные гостя обновлены."); await loadAll();
  } catch (error) { setMessage(error.message, true); }
});

reservationForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const isEditing = state.editingReservationId !== null;
    const url = isEditing ? queryPath("/api/reservations", "reservationId", state.editingReservationId) : "/api/reservations";
    const data = await requestJson(url, { method: isEditing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(reservationInput()) });
    reservationForm.reset(); state.editingReservationId = null; setMessage(data.message ?? "Бронирование обновлено."); availabilityMessage.textContent = ""; await loadAll();
  } catch (error) { setMessage(error.message, true); }
});

document.querySelectorAll(".cancel-edit").forEach((button) => button.addEventListener("click", () => {
  const form = document.getElementById(button.dataset.form); form.reset();
  if (form === roomForm) state.editingRoomId = null;
  if (form === guestForm) state.editingGuestId = null;
  if (form === reservationForm) state.editingReservationId = null;
}));

roomsList.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]"); if (!button) return;
  const id = Number(button.dataset.id); const room = state.rooms.find((item) => item.id === id);
  try {
    if (button.dataset.action === "edit-room" && room) {
      state.editingRoomId = id; roomForm.elements.number.value = room.number; roomForm.elements.type.value = room.type; roomForm.elements.capacity.value = room.capacity; roomForm.elements.pricePerNight.value = room.pricePerNight; roomForm.scrollIntoView({ behavior: "smooth", block: "center" });
    } else if (button.dataset.action === "delete-room") {
      await requestJson(queryPath("/api/rooms", "roomId", id), { method: "DELETE" }); setMessage("Комната удалена."); await loadAll();
    }
  } catch (error) { setMessage(error.message, true); }
});

guestsList.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]"); if (!button) return;
  const id = Number(button.dataset.id); const guest = state.guests.find((item) => item.id === id);
  try {
    if (button.dataset.action === "edit-guest" && guest) {
      state.editingGuestId = id; guestForm.elements.fullName.value = guest.fullName; guestForm.elements.email.value = guest.email; guestForm.elements.phone.value = guest.phone; guestForm.scrollIntoView({ behavior: "smooth", block: "center" });
    } else if (button.dataset.action === "delete-guest") {
      await requestJson(queryPath("/api/guests", "guestId", id), { method: "DELETE" }); setMessage("Гость удалён."); await loadAll();
    }
  } catch (error) { setMessage(error.message, true); }
});

reservationsList.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]"); if (!button) return;
  const id = Number(button.dataset.id); const reservation = state.reservations.find((item) => item.id === id);
  try {
    const action = button.dataset.action;
    if (action === "edit-reservation" && reservation) {
      state.editingReservationId = id; reservationForm.elements.guestId.value = reservation.guestId; reservationForm.elements.roomId.value = reservation.roomId; reservationForm.elements.guestCount.value = reservation.guestCount; reservationForm.elements.checkIn.value = reservation.checkIn; reservationForm.elements.checkOut.value = reservation.checkOut; reservationForm.scrollIntoView({ behavior: "smooth", block: "center" });
    } else if (action === "delete-reservation") {
      await requestJson(queryPath("/api/reservations", "reservationId", id), { method: "DELETE" }); setMessage("Бронирование удалено."); await loadAll();
    } else if (action.startsWith("status-")) {
      const status = { "status-check-in": "checked-in", "status-check-out": "checked-out", "status-cancel": "cancelled" }[action];
      await requestJson(queryPath("/api/reservations", "reservationId", id), { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }); setMessage("Статус бронирования изменён."); await loadAll();
    }
  } catch (error) { setMessage(error.message, true); }
});

document.querySelector("#check-availability").addEventListener("click", async () => {
  const checkIn = reservationForm.elements.checkIn.value; const checkOut = reservationForm.elements.checkOut.value;
  const query = new URLSearchParams({ checkIn, checkOut });
  try {
    const rooms = await requestJson(`/api/rooms/availability?${query}`);
    availabilityMessage.textContent = rooms.length ? `Свободно комнат: ${rooms.map((room) => room.number).join(", ")}` : "На эти даты свободных комнат нет.";
  } catch (error) { availabilityMessage.textContent = error.message; }
});

document.querySelector("#refresh-all").addEventListener("click", () => loadAll().then(() => setMessage("Данные обновлены.")).catch((error) => setMessage(error.message, true)));
document.querySelector("#refresh-logs").addEventListener("click", () => loadLogs().catch((error) => setMessage(error.message, true)));
loadAll().catch((error) => setMessage(error.message, true));
