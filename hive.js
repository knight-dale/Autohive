let selectedFiles = [];

async function guardAdmin() {
  const { data } = await supabaseClient.auth.getUser();
  const user = data ? data.user : null;

  if (!user || !ADMIN_EMAILS.includes(user.email)) {
    document.getElementById("hiveGate").classList.add("visible");
    document.getElementById("hiveConsole").classList.remove("visible");
    return false;
  }
  document.getElementById("hiveGate").classList.remove("visible");
  document.getElementById("hiveConsole").classList.add("visible");
  return true;
}

function initImagePicker() {
  const input = document.getElementById("carImages");
  const preview = document.getElementById("imagePreview");

  input.addEventListener("change", () => {
    selectedFiles = Array.from(input.files);
    preview.innerHTML = selectedFiles
      .map((file) => `<div class="preview-thumb" style="background-image:url('${URL.createObjectURL(file)}')"></div>`)
      .join("");
  });
}

async function uploadImages(carId) {
  const urls = [];
  for (const file of selectedFiles) {
    const path = `${carId}/${Date.now()}-${file.name}`;
    const { error } = await supabaseClient.storage.from(CAR_IMAGES_BUCKET).upload(path, file);
    if (error) {
      console.error(error.message);
      continue;
    }
    const { data } = supabaseClient.storage.from(CAR_IMAGES_BUCKET).getPublicUrl(path);
    urls.push(data.publicUrl);
  }
  return urls;
}

async function handleAddCar(e) {
  e.preventDefault();
  const feedback = document.getElementById("hiveFeedback");
  feedback.textContent = "Saving car...";

  const name = document.getElementById("carName").value.trim();
  const model = document.getElementById("carModel").value.trim();
  const year = Number(document.getElementById("carYear").value);
  const price = Number(document.getElementById("carPrice").value);
  const condition = document.getElementById("carCondition").value;

  const { data: inserted, error: insertError } = await supabaseClient
    .from("cars")
    .insert({ name, model, year, price, condition, images: [] })
    .select()
    .single();

  if (insertError) {
    feedback.textContent = insertError.message;
    return;
  }

  const imageUrls = selectedFiles.length ? await uploadImages(inserted.id) : [];

  if (imageUrls.length) {
    await supabaseClient.from("cars").update({ images: imageUrls }).eq("id", inserted.id);
  }

  feedback.textContent = "Car added to the listings.";
  document.getElementById("addCarForm").reset();
  document.getElementById("imagePreview").innerHTML = "";
  selectedFiles = [];
  loadCarList();
}

async function loadCarList() {
  const { data, error } = await supabaseClient
    .from("cars")
    .select("*")
    .order("created_at", { ascending: false });

  const list = document.getElementById("carListTable");
  if (error) {
    list.innerHTML = `<p>${error.message}</p>`;
    return;
  }

  list.innerHTML = (data || [])
    .map(
      (car) => `
      <div class="hive-row">
        <div class="hive-row-thumb" style="background-image:url('${car.images && car.images[0] ? car.images[0] : ""}')"></div>
        <div class="hive-row-info">
          <strong>${car.name}</strong>
          <span>${car.model} &middot; ${car.year} &middot; KES ${Number(car.price).toLocaleString()}</span>
        </div>
        <button class="btn-ghost" data-id="${car.id}">Delete</button>
      </div>
    `
    )
    .join("");

  list.querySelectorAll("button[data-id]").forEach((btn) => {
    btn.addEventListener("click", () => deleteCar(btn.dataset.id));
  });
}

async function deleteCar(id) {
  if (!confirm("Remove this listing?")) return;
  const { error } = await supabaseClient.from("cars").delete().eq("id", id);
  if (error) {
    alert(error.message);
    return;
  }
  loadCarList();
}

function initHiveHamburger() {
  const toggle = document.getElementById("hamburgerBtn");
  const nav = document.getElementById("navLinks");
  if (!toggle || !nav) return;
  toggle.addEventListener("click", () => {
    nav.classList.toggle("open");
    toggle.classList.toggle("open");
  });
}

async function initHive() {
  initHiveHamburger();
  const isAdmin = await guardAdmin();
  if (!isAdmin) return;
  initImagePicker();
  document.getElementById("addCarForm").addEventListener("submit", handleAddCar);
  loadCarList();
}

document.addEventListener("DOMContentLoaded", initHive);
supabaseClient.auth.onAuthStateChange(() => initHive());