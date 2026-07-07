let ALL_CARS = [];

const conditionLabels = {
  brand_new: "Brand New",
  foreign_used: "Foreign Used",
  locally_used: "Locally Used"
};

async function fetchCars() {
  const { data, error } = await supabaseClient
    .from("cars")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error(error.message);
    return [];
  }
  return data || [];
}

function populateModelFilter(cars) {
  const select = document.getElementById("filterModel");
  const models = [...new Set(cars.map((c) => c.model))].sort();
  select.innerHTML = '<option value="all">All models</option>';
  models.forEach((m) => {
    const opt = document.createElement("option");
    opt.value = m;
    opt.textContent = m;
    select.appendChild(opt);
  });
}

function populateYearFilter(cars) {
  const select = document.getElementById("filterYear");
  const years = [...new Set(cars.map((c) => c.year))].sort((a, b) => b - a);
  select.innerHTML = '<option value="all">All years</option>';
  years.forEach((y) => {
    const opt = document.createElement("option");
    opt.value = y;
    opt.textContent = y;
    select.appendChild(opt);
  });
}

function formatPrice(price) {
  return "KES " + Number(price).toLocaleString();
}

function renderCars(cars) {
  const grid = document.getElementById("carGrid");
  const empty = document.getElementById("emptyState");

  if (!cars.length) {
    grid.innerHTML = "";
    empty.style.display = "flex";
    return;
  }
  empty.style.display = "none";

  grid.innerHTML = cars
    .map((car) => {
      const image = car.images && car.images.length ? car.images[0] : "";
      return `
      <article class="car-card">
        <div class="car-image" style="background-image:url('${image}')">
          <span class="tag-badge">${formatPrice(car.price)}</span>
        </div>
        <div class="car-body">
          <h3>${car.name}</h3>
          <p class="car-meta">${car.model} &middot; ${car.year}</p>
          <span class="condition-pill condition-${car.condition}">${conditionLabels[car.condition] || car.condition}</span>
          <button class="btn-gold btn-add-cart" data-id="${car.id}">Add to cart</button>
        </div>
      </article>
      `;
    })
    .join("");

  document.querySelectorAll(".btn-add-cart").forEach((btn) => {
    btn.addEventListener("click", () => addToCart(btn.dataset.id));
  });
}

function getCart() {
  try {
    return JSON.parse(localStorage.getItem("autohive_cart")) || [];
  } catch (e) {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem("autohive_cart", JSON.stringify(cart));
  updateCartCount();
}

function addToCart(carId) {
  const cart = getCart();
  if (!cart.includes(carId)) cart.push(carId);
  saveCart(cart);
}

function removeFromCart(carId) {
  const cart = getCart().filter((id) => id !== carId);
  saveCart(cart);
  renderCartItems();
}

function updateCartCount() {
  const count = getCart().length;
  const badge = document.getElementById("cartCount");
  if (badge) badge.textContent = count;
}

function renderCartItems() {
  const cart = getCart();
  const container = document.getElementById("cartItems");
  const totalBox = document.getElementById("cartTotal");
  const cars = cart.map((id) => ALL_CARS.find((c) => c.id === id)).filter(Boolean);

  if (!cars.length) {
    container.innerHTML = '<p class="cart-empty">Your cart is empty.</p>';
    totalBox.textContent = "";
    return;
  }

  container.innerHTML = cars
    .map((car) => {
      const image = car.images && car.images.length ? car.images[0] : "";
      return `
      <div class="cart-item">
        <div class="cart-item-thumb" style="background-image:url('${image}')"></div>
        <div class="cart-item-info">
          <strong>${car.name}</strong>
          <span>${car.model} &middot; ${formatPrice(car.price)}</span>
        </div>
        <button class="cart-item-remove" data-id="${car.id}">Remove</button>
      </div>
      `;
    })
    .join("");

  const total = cars.reduce((sum, c) => sum + Number(c.price), 0);
  totalBox.innerHTML = `<span>Total</span><span>${formatPrice(total)}</span>`;

  container.querySelectorAll(".cart-item-remove").forEach((btn) => {
    btn.addEventListener("click", () => removeFromCart(btn.dataset.id));
  });
}

function openCartModal() {
  renderCartItems();
  document.getElementById("cartModal").classList.add("open");
}

function closeCartModal() {
  document.getElementById("cartModal").classList.remove("open");
}

async function handleCheckout() {
  const feedback = document.getElementById("cartFeedback");
  const { data } = await supabaseClient.auth.getUser();
  const user = data ? data.user : null;

  if (!user) {
    closeCartModal();
    openAuthModal();
    return;
  }

  const cart = getCart();
  if (!cart.length) {
    feedback.textContent = "Your cart is empty.";
    return;
  }

  feedback.textContent = "Placing your order...";

  const rows = cart.map((carId) => ({ car_id: carId, user_id: user.id }));
  const { error } = await supabaseClient.from("orders").insert(rows);

  if (error) {
    feedback.textContent = error.message;
    return;
  }

  feedback.textContent = "Order placed. Our team will reach out to you shortly.";
  saveCart([]);
  renderCartItems();
}

function initCart() {
  updateCartCount();
  document.getElementById("cartBtn").addEventListener("click", openCartModal);
  document.getElementById("cartCloseBtn").addEventListener("click", closeCartModal);
  document.getElementById("checkoutBtn").addEventListener("click", handleCheckout);
}

function applyFiltersAndSort() {
  const model = document.getElementById("filterModel").value;
  const year = document.getElementById("filterYear").value;
  const condition = document.getElementById("filterCondition").value;
  const sort = document.getElementById("sortBy").value;

  let result = [...ALL_CARS];

  if (model !== "all") result = result.filter((c) => c.model === model);
  if (year !== "all") result = result.filter((c) => String(c.year) === year);
  if (condition !== "all") result = result.filter((c) => c.condition === condition);

  if (sort === "price_asc") result.sort((a, b) => a.price - b.price);
  if (sort === "price_desc") result.sort((a, b) => b.price - a.price);
  if (sort === "year_asc") result.sort((a, b) => a.year - b.year);
  if (sort === "year_desc") result.sort((a, b) => b.year - a.year);

  renderCars(result);
}

function initHamburger() {
  const toggle = document.getElementById("hamburgerBtn");
  const nav = document.getElementById("navLinks");
  toggle.addEventListener("click", () => {
    nav.classList.toggle("open");
    toggle.classList.toggle("open");
  });
}

async function init() {
  initHamburger();
  initCart();
  ALL_CARS = await fetchCars();
  populateModelFilter(ALL_CARS);
  populateYearFilter(ALL_CARS);
  renderCars(ALL_CARS);

  ["filterModel", "filterYear", "filterCondition", "sortBy"].forEach((id) => {
    document.getElementById(id).addEventListener("change", applyFiltersAndSort);
  });
}

document.addEventListener("DOMContentLoaded", init);