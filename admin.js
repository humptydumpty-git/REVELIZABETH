const adminDialog = document.querySelector("#admin-dialog");
const adminDialogEyebrow = document.querySelector("#admin-dialog-eyebrow");
const adminDialogTitle = document.querySelector("#admin-dialog-title");
const adminDialogIntro = document.querySelector(".admin-dialog__intro");
const adminClose = document.querySelector(".admin-dialog__close");
const bookForm = document.querySelector("#book-form");
const bookFormFeedback = document.querySelector("#book-form-feedback");

function openAdminDialog({ eyebrow, title, intro }) {
  adminDialogEyebrow.textContent = eyebrow;
  adminDialogTitle.textContent = title;
  adminDialogIntro.textContent = intro;
  adminDialog.showModal();
  adminClose.focus();
}

document.querySelector("#open-upload").addEventListener("click", () => {
  bookForm.reset();
  bookFormFeedback.textContent = "";
  openAdminDialog({
    eyebrow: "BOOK MANAGEMENT · CONCEPT",
    title: "Add a book",
    intro: "This form demonstrates the proposed publishing workflow. It does not upload or save information."
  });
});

document.querySelectorAll("[data-edit-book]").forEach((button) => {
  button.addEventListener("click", () => {
    const row = button.closest("tr");
    const title = row.querySelector(".admin-product strong").textContent;
    openAdminDialog({
      eyebrow: "SAMPLE RECORD · READ ONLY",
      title,
      intro: "This sample row is for layout review only. A production dashboard would let an authorized editor update the approved description, formats, files and prices. No changes can be saved here."
    });
  });
});

bookForm.addEventListener("submit", (event) => {
  event.preventDefault();
  bookFormFeedback.textContent = "Prototype only: no title, price or file has been uploaded or saved. Production storage and publishing are not connected.";
});

adminClose.addEventListener("click", () => adminDialog.close());
document.querySelector(".admin-cancel").addEventListener("click", () => adminDialog.close());
adminDialog.addEventListener("click", (event) => {
  if (event.target === adminDialog) adminDialog.close();
});

document.querySelectorAll("[data-admin-nav]").forEach((button) => {
  button.addEventListener("click", () => {
    const section = button.dataset.adminNav;
    if (section === "Books") return;
    openAdminDialog({
      eyebrow: "DASHBOARD MODULE · PROPOSED",
      title: section,
      intro: `The ${section.toLowerCase()} module is part of the system design brief. This visual prototype currently demonstrates the Books dashboard only.`
    });
  });
});

const searchInput = document.querySelector("#book-search");
const rows = [...document.querySelectorAll("[data-book-row]")];
const visibleCount = document.querySelector("#visible-count");
const emptyState = document.querySelector("#book-empty");
searchInput.addEventListener("input", () => {
  const query = searchInput.value.trim().toLowerCase();
  let count = 0;
  rows.forEach((row) => {
    const matches = row.dataset.search.includes(query);
    row.hidden = !matches;
    if (matches) count += 1;
  });
  visibleCount.textContent = String(count);
  emptyState.hidden = count !== 0;
});

const sidebar = document.querySelector("#admin-sidebar");
const mobileToggle = document.querySelector(".admin-mobile-toggle");
mobileToggle.addEventListener("click", () => {
  const isOpen = mobileToggle.getAttribute("aria-expanded") === "true";
  mobileToggle.setAttribute("aria-expanded", String(!isOpen));
  mobileToggle.setAttribute("aria-label", isOpen ? "Open dashboard menu" : "Close dashboard menu");
  sidebar.classList.toggle("is-open", !isOpen);
});
