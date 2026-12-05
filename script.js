const dialog = document.querySelector("#site-dialog");
const dialogEyebrow = document.querySelector("#dialog-eyebrow");
const dialogTitle = document.querySelector("#dialog-title");
const dialogBody = document.querySelector("#dialog-body");
const dialogFootnote = document.querySelector("#dialog-footnote");
const closeDialogButton = document.querySelector(".dialog-close");

const books = {
  grace: {
    title: "A Journey Held by Grace",
    excerpt: "Sample excerpt\n\nSome seasons ask us to move slowly. Even there, grace can meet us—in an honest prayer, a kind word, or the courage to begin again.\n\nThis short passage is illustrative copy for the prototype. Replace it with an excerpt supplied and approved by Elizabeth.",
    product: "Sample e-book · example price: US$12.00 / GH₵150.00"
  },
  rooted: {
    title: "Rooted in Purpose",
    excerpt: "Sample excerpt\n\nPurpose is not always a distant destination. Sometimes it grows quietly through the work, relationships and choices already in front of us.\n\nThis passage is sample copy only. Replace it with an approved excerpt and accurate book details.",
    product: "Sample paperback · example price: US$18.00 / GH₵220.00"
  },
  prayers: {
    title: "Prayers for the Journey",
    excerpt: "Sample excerpt\n\nGod, meet me in this day. Give me wisdom for the next step, compassion for the people I meet, and a grateful heart for the gifts I might otherwise miss. Amen.\n\nThis prayer is illustrative copy, not a quotation or published text by Elizabeth.",
    product: "Sample devotional · example price: US$9.00 / GH₵110.00"
  }
};

const articles = {
  waiting: {
    category: "Faith & life · sample article",
    title: "Grace in the waiting",
    body: "A sample article preview\n\nWaiting can make a season feel unfinished. It can also invite us to pay attention: to the people beside us, to the lessons taking shape, and to the small acts of faithfulness available today.\n\nThis is placeholder editorial copy for the prototype. The published version should be written or supplied by Elizabeth, reviewed by her, and presented with its original publication date and source."
  },
  becoming: {
    category: "Spiritual growth · sample article",
    title: "The quiet work of becoming",
    body: "A sample article preview\n\nGrowth is often quieter than we expect. It can happen through practice, reflection, community and the choices we make when no one is watching.\n\nThis is placeholder editorial copy. Replace it with an article authored or approved by Elizabeth before launch."
  },
  table: {
    category: "Family & community · sample article",
    title: "Faith around the table",
    body: "A sample article preview\n\nThe ordinary places we gather can hold some of our most meaningful conversations. This concept card demonstrates a personal essay format; it does not describe Elizabeth’s private family life.\n\nReplace with an approved article and obtain permission before including details about family members."
  }
};

function showDialog({ eyebrow, title, body, footnote }) {
  dialogEyebrow.textContent = eyebrow;
  dialogTitle.textContent = title;
  dialogBody.textContent = body;
  dialogFootnote.textContent = footnote || "Concept interaction · no information is sent or stored.";
  dialog.showModal();
  closeDialogButton.focus();
}

document.querySelectorAll("[data-currency]").forEach((button) => {
  button.addEventListener("click", () => {
    const currency = button.dataset.currency;
    document.querySelectorAll("[data-currency]").forEach((option) => {
      const selected = option === button;
      option.classList.toggle("is-active", selected);
      option.setAttribute("aria-pressed", String(selected));
    });
    document.querySelectorAll(".book-price").forEach((price) => {
      price.textContent = price.dataset[currency];
    });
  });
});

document.body.addEventListener("click", (event) => {
  const bookButton = event.target.closest("[data-book-action]");
  if (bookButton) {
    const book = books[bookButton.dataset.bookId];
    if (!book) return;

    if (bookButton.dataset.bookAction === "excerpt") {
      showDialog({
        eyebrow: "Sample book excerpt",
        title: book.title,
        body: book.excerpt,
        footnote: "Illustrative text only · no real book file is available in this prototype."
      });
      return;
    }

    showDialog({
      eyebrow: "Demo checkout",
      title: "Payments aren’t connected yet.",
      body: `${book.title}\n${book.product}\n\nIn the finished store, this button will take the reader to a secure hosted checkout selected for their market. After a verified payment, the reader will receive a receipt and a private download link (for digital books).`,
      footnote: "No payment details are requested. The sample prices and product information are not final."
    });
    return;
  }

  const articleButton = event.target.closest("[data-article-id]");
  if (articleButton) {
    const article = articles[articleButton.dataset.articleId];
    if (!article) return;
    showDialog({
      eyebrow: article.category,
      title: article.title,
      body: article.body,
      footnote: "Concept preview · sample writing only; replace with Elizabeth-approved content."
    });
    return;
  }

  if (event.target.closest("[data-contact-modal]")) {
    showDialog({
      eyebrow: "Ministry & speaking inquiries",
      title: "Let’s start a conversation.",
      body: "The finished site can include a short inquiry form for speaking, ministry and media requests, or a direct email link selected by Elizabeth.\n\nThis prototype is not connected to an inbox, and it does not send messages.",
      footnote: "Before launch, add an approved contact address, privacy notice and response expectations."
    });
  }
});

closeDialogButton.addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

document.querySelector("#newsletter-form").addEventListener("submit", (event) => {
  event.preventDefault();
  document.querySelector("#newsletter-feedback").textContent = "This is a prototype—your email was not sent or saved.";
  event.currentTarget.reset();
});

const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector("#primary-nav");
menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
  primaryNav.classList.toggle("is-open", !isOpen);
});

primaryNav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
    primaryNav.classList.remove("is-open");
  });
});

document.querySelector("#current-year").textContent = new Date().getFullYear();
