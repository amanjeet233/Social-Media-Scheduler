let posts = JSON.parse(localStorage.getItem("posts")) || [];
let templates = JSON.parse(localStorage.getItem("templates")) || [];
let imageData = "";
let selectedPlatforms = [];
let selectedPosts = new Set();

const preview = document.getElementById("preview");
const toast = document.getElementById("toast");

/* PLATFORM CARD TOGGLE */
document.querySelectorAll(".platform-card").forEach(card => {
  card.addEventListener("click", () => {
    const value = card.dataset.value;
    card.classList.toggle("active");

    if (selectedPlatforms.includes(value)) {
      selectedPlatforms = selectedPlatforms.filter(p => p !== value);
    } else {
      selectedPlatforms.push(value);
    }
  });
});

/* CHARACTER COUNTER */
content.addEventListener("input", () => {
  const count = content.value.length;
  charCounter.textContent = `${count} characters`;
  charCounter.style.color = count > 280 ? "red" : count > 250 ? "orange" : "#666";
});

/* IMAGE */
image.onchange = () => {
  const file = image.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    imageData = reader.result;
    preview.src = imageData;
    preview.style.display = "block";
  };
  reader.readAsDataURL(file);
};

/* TOAST */
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
}

/* SAVE / UPDATE */
document.getElementById("saveBtn").addEventListener("click", savePost);

function savePost() {
  if (!title.value || !content.value || !date.value || !time.value || selectedPlatforms.length === 0) {
    showToast("Fill all fields");
    return;
  }

  const data = {
    id: editId.value || Date.now(),
    title: title.value,
    content: content.value,
    platforms: selectedPlatforms,
    schedule: `${date.value} ${time.value}`,
    image: imageData,
    status: status.value,
    tags: tags.value.split(",").map(t => t.trim()).filter(t => t),
    repeat: repeat.value
  };

  posts = editId.value
    ? posts.map(p => p.id == editId.value ? data : p)
    : [...posts, data];

  localStorage.setItem("posts", JSON.stringify(posts));
  resetForm();
  renderPosts();
  renderAnalytics();
  renderCalendar();
  showToast(editId.value ? "Post updated" : "Post added");
}

/* RENDER */
function renderPosts() {
  const searchTerm = document.getElementById("search").value.toLowerCase();
  postList.innerHTML = "";
  const filteredPosts = posts.filter(p => 
    p.title.toLowerCase().includes(searchTerm) || 
    p.content.toLowerCase().includes(searchTerm) ||
    p.platforms.some(platform => platform.toLowerCase().includes(searchTerm)) ||
    (p.tags && p.tags.some(tag => tag.toLowerCase().includes(searchTerm)))
  );
  filteredPosts.sort((a, b) => new Date(a.schedule) - new Date(b.schedule));
  filteredPosts.forEach(p => {
    const d = document.createElement("div");
    d.className = "post";
    d.innerHTML = `
      <input type="checkbox" class="post-checkbox" data-id="${p.id}">
      <b>${p.title}</b>
      <p>${p.content}</p>
      ${p.image ? `<img src="${p.image}">` : ""}
      <small>${p.platforms.join(", ")} - ${p.status}</small><br>
      ${p.tags && p.tags.length ? `<small>Tags: ${p.tags.join(", ")}</small><br>` : ""}
      <small>${p.schedule}</small><br>
      <button data-action="edit" data-id="${p.id}">Edit</button>
      <button data-action="delete" data-id="${p.id}">Delete</button>
      <button data-action="publish" data-id="${p.id}">Mark as Published</button>
      <button data-action="duplicate" data-id="${p.id}">Duplicate</button>
    `;
    postList.appendChild(d);
  });
}

// Event delegation for post actions
postList.addEventListener("click", (e) => {
  const action = e.target.dataset.action;
  const id = parseInt(e.target.dataset.id);
  if (action === "edit") editPost(id);
  else if (action === "delete") deletePost(id);
  else if (action === "publish") publishPost(id);
  else if (action === "duplicate") duplicatePost(id);
});

// Checkbox handling
postList.addEventListener("change", (e) => {
  if (e.target.classList.contains("post-checkbox")) {
    const id = parseInt(e.target.dataset.id);
    if (e.target.checked) {
      selectedPosts.add(id);
    } else {
      selectedPosts.delete(id);
    }
  }
});

/* EDIT */
function editPost(id) {
  const p = posts.find(x => x.id === id);
  editId.value = p.id;
  title.value = p.title;
  content.value = p.content;
  date.value = p.schedule.split(" ")[0];
  time.value = p.schedule.split(" ")[1];
  imageData = p.image || "";
  preview.src = p.image;
  preview.style.display = p.image ? "block" : "none";

  selectedPlatforms = p.platforms;
  document.querySelectorAll(".platform-card").forEach(c =>
    c.classList.toggle("active", selectedPlatforms.includes(c.dataset.value))
  );

  tags.value = p.tags ? p.tags.join(", ") : "";
  status.value = p.status || "scheduled";
  repeat.value = p.repeat || "none";

  // Update character counter
  charCounter.textContent = `${content.value.length} characters`;

  showToast("Editing post");
}

/* DELETE */
function deletePost(id) {
  if (confirm("Are you sure you want to delete this post?")) {
    posts = posts.filter(p => p.id !== id);
    localStorage.setItem("posts", JSON.stringify(posts));
    renderPosts();
    showToast("Post deleted");
  }
}

/* PUBLISH */
function publishPost(id) {
  posts = posts.map(p => p.id === id ? { ...p, status: "published" } : p);
  localStorage.setItem("posts", JSON.stringify(posts));
  renderPosts();
  showToast("Post marked as published");
}

/* DUPLICATE */
function duplicatePost(id) {
  const p = posts.find(x => x.id === id);
  const duplicate = { ...p, id: Date.now(), title: p.title + " (Copy)", status: "draft" };
  posts.push(duplicate);
  localStorage.setItem("posts", JSON.stringify(posts));
  renderPosts();
  renderAnalytics();
  showToast("Post duplicated");
}

/* RESET */
function resetForm() {
  editId.value = "";
  title.value = content.value = date.value = time.value = tags.value = "";
  image.value = "";
  imageData = "";
  preview.style.display = "none";
  selectedPlatforms = [];
  selectedPosts.clear();
  status.value = "scheduled";
  repeat.value = "none";
  charCounter.textContent = "0 characters";
  charCounter.style.color = "#666";
  document.querySelectorAll(".platform-card").forEach(c => c.classList.remove("active"));
  document.querySelectorAll(".post-checkbox").forEach(cb => cb.checked = false);
}

/* DARK MODE */
darkToggle.onclick = () => document.body.classList.toggle("dark");

/* BULK ACTIONS */
selectAllBtn.addEventListener("click", () => {
  const checkboxes = document.querySelectorAll(".post-checkbox");
  const allChecked = Array.from(checkboxes).every(cb => cb.checked);
  checkboxes.forEach(cb => {
    cb.checked = !allChecked;
    const id = parseInt(cb.dataset.id);
    if (cb.checked) {
      selectedPosts.add(id);
    } else {
      selectedPosts.delete(id);
    }
  });
});

bulkDeleteBtn.addEventListener("click", () => {
  if (selectedPosts.size === 0) {
    showToast("No posts selected");
    return;
  }
  if (confirm(`Delete ${selectedPosts.size} selected posts?`)) {
    posts = posts.filter(p => !selectedPosts.has(p.id));
    localStorage.setItem("posts", JSON.stringify(posts));
    selectedPosts.clear();
    renderPosts();
    renderAnalytics();
    renderCalendar();
    showToast("Selected posts deleted");
  }
});

bulkPublishBtn.addEventListener("click", () => {
  if (selectedPosts.size === 0) {
    showToast("No posts selected");
    return;
  }
  posts = posts.map(p => selectedPosts.has(p.id) ? { ...p, status: "published" } : p);
  localStorage.setItem("posts", JSON.stringify(posts));
  selectedPosts.clear();
  renderPosts();
  renderAnalytics();
  showToast("Selected posts published");
});

/* SEARCH */
document.getElementById("search").addEventListener("input", renderPosts);

/* TEMPLATES */
function renderTemplates() {
  templateSelect.innerHTML = '<option value="">Select Template</option>';
  templates.forEach(template => {
    const option = document.createElement("option");
    option.value = template.id;
    option.textContent = template.name;
    templateSelect.appendChild(option);
  });
}

templateSelect.addEventListener("change", () => {
  const templateId = templateSelect.value;
  if (!templateId) return;
  const template = templates.find(t => t.id == templateId);
  if (template) {
    title.value = template.title;
    content.value = template.content;
    tags.value = template.tags ? template.tags.join(", ") : "";
    selectedPlatforms = template.platforms;
    document.querySelectorAll(".platform-card").forEach(c =>
      c.classList.toggle("active", selectedPlatforms.includes(c.dataset.value))
    );
    charCounter.textContent = `${content.value.length} characters`;
    showToast("Template loaded");
  }
});

saveTemplateBtn.addEventListener("click", () => {
  if (!title.value || !content.value || !templateName.value) {
    showToast("Fill template name and post content");
    return;
  }
  const template = {
    id: Date.now(),
    name: templateName.value,
    title: title.value,
    content: content.value,
    platforms: selectedPlatforms,
    tags: tags.value.split(",").map(t => t.trim()).filter(t => t)
  };
  templates.push(template);
  localStorage.setItem("templates", JSON.stringify(templates));
  renderTemplates();
  templateName.value = "";
  showToast("Template saved");
});

/* ANALYTICS */
function renderAnalytics() {
  const total = posts.length;
  const scheduled = posts.filter(p => p.status === "scheduled").length;
  const published = posts.filter(p => p.status === "published").length;
  const drafts = posts.filter(p => p.status === "draft").length;

  totalPosts.textContent = total;
  scheduledPosts.textContent = scheduled;
  publishedPosts.textContent = published;
  draftPosts.textContent = drafts;

  // Platform distribution
  const platformCount = {};
  posts.forEach(p => {
    p.platforms.forEach(platform => {
      platformCount[platform] = (platformCount[platform] || 0) + 1;
    });
  });

  platformChart.innerHTML = "";
  Object.entries(platformCount).forEach(([platform, count]) => {
    const div = document.createElement("div");
    div.className = "platform-stat";
    div.innerHTML = `<strong>${platform}:</strong> ${count}`;
    platformChart.appendChild(div);
  });
}

/* CALENDAR */
function renderCalendar() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startDate = new Date(firstDay);
  startDate.setDate(startDate.getDate() - firstDay.getDay());

  calendar.innerHTML = "";
  
  // Days of week header
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  days.forEach(day => {
    const header = document.createElement("div");
    header.className = "calendar-day";
    header.innerHTML = `<strong>${day}</strong>`;
    calendar.appendChild(header);
  });

  // Calendar days
  for (let d = new Date(startDate); d <= lastDay; d.setDate(d.getDate() + 1)) {
    const dayDiv = document.createElement("div");
    dayDiv.className = "calendar-day";
    
    const dayPosts = posts.filter(p => {
      const postDate = new Date(p.schedule.split(" ")[0]);
      return postDate.toDateString() === d.toDateString();
    });
    
    if (dayPosts.length > 0) {
      dayDiv.classList.add("has-posts");
    }
    
    dayDiv.innerHTML = `
      <div class="date">${d.getDate()}</div>
      ${dayPosts.slice(0, 3).map(p => `<div class="post-item">${p.title.substring(0, 15)}...</div>`).join("")}
      ${dayPosts.length > 3 ? `<div class="post-item">+${dayPosts.length - 3} more</div>` : ""}
    `;
    
    calendar.appendChild(dayDiv);
  }
}

/* PREVIEW */
previewBtn.addEventListener("click", () => {
  if (!title.value || !content.value) {
    showToast("Add title and content to preview");
    return;
  }
  
  previewContent.innerHTML = "";
  selectedPlatforms.forEach(platform => {
    const div = document.createElement("div");
    div.className = "preview-platform";
    div.innerHTML = `
      <h4>${platform}</h4>
      <div class="preview-post">
        <h5>${title.value}</h5>
        <p>${content.value}</p>
        ${imageData ? `<img src="${imageData}" style="max-width: 100%; border-radius: 8px;">` : ""}
        ${tags.value ? `<small>Tags: ${tags.value}</small>` : ""}
      </div>
    `;
    previewContent.appendChild(div);
  });
  
  previewModal.style.display = "block";
});

// Close modal
document.querySelector(".close").addEventListener("click", () => {
  previewModal.style.display = "none";
});

window.addEventListener("click", (e) => {
  if (e.target === previewModal) {
    previewModal.style.display = "none";
  }
});

renderPosts();
renderAnalytics();
renderCalendar();
renderTemplates();
