# Owner's Guide — Rev. Dr. Elizabeth Ofosu Ministries

Everything you need to run the website without a developer.
No technical knowledge is required for day-to-day publishing.

---

## 1. Signing in to your studio

1. Go to **https://reveliz.vercel.app/admin**
2. Enter the email address and password the ministry administrator created for you.
3. If you have forgotten your password, choose **Forgot your password?** and follow the email link.

> Your account is private. Visitors can never reach the studio: it is protected by a secure
> login and the database itself refuses changes from anyone who is not a registered editor.

---

## 2. The six tabs in your studio

| Tab | What you can do |
| --- | --- |
| **Articles** | Write, edit, preview, publish, unpublish and delete written articles. |
| **Bible Studies** | Same tools, but everything you write appears on the Bible Studies page. |
| **Video Teachings** | Paste a YouTube link and the video appears, embedded, on the Video Teachings page. |
| **Testimonies** | Read stories people submitted; approve them for the website, hide them, or delete them. |
| **Books** | Upload free PDF/EPUB ebooks for visitors to download. |
| **Messages** | Read every message sent through the contact form. Reply by email, mark handled, delete. |

---

## 3. Publishing an article or Bible study

1. Choose **Articles** (or **Bible Studies**), then **＋ New article**.
2. **Title** — the headline readers see.
3. **Type** — Article or Bible Study (this decides which page it appears on).
4. **Category** — Theological, Biblical Teaching, Christian Living, or Prayer & Devotion.
5. **Short description** — one or two sentences for the library card. Optional but recommended.
6. **Full text** — the whole piece. There is no word limit.
   - Leave a **blank line** between paragraphs.
   - Start a line with `## ` for a sub-heading.
   - Start a line with `> ` for a quotation.
   - Start lines with `- ` for a bullet list (or `1. ` for a numbered list).
7. **Cover image** — optional; a wide photo works best. Maximum 5 MB, JPG/PNG/WebP.
8. **Web address** — optional. Leave blank and a clean address is created automatically.
9. Choose **Save as draft** (private) or **Publish** (live immediately).
10. After publishing, **View on site ↗** opens the finished page.

**To edit a published article:** open it from the list on the left, make your changes, and choose
**Update & keep published**. Nothing goes live until you press that button.

**To remove an article:** open it and choose **Delete** (or **Unpublish & save draft** to keep it privately).

---

## 4. Adding a video teaching

1. Find the video on YouTube and copy its address from the browser bar.
2. In the studio, open **Video Teachings**.
3. Paste the link, give the video a title, add a short description if you wish, choose **Add video**.
4. The video appears on the Video Teachings page and plays without leaving the website.
5. Use **Hide from website** to remove one temporarily, or **Delete** to remove it completely.

---

## 5. Approving testimonies

1. Open **Testimonies**. Every new story is marked **PENDING REVIEW**.
2. Choose **Approve & publish** to make it public, or **Delete** to discard it.
3. To take a published testimony down, choose **Remove from website**.

Testimonies are checked automatically for links, emails and duplicate text before they reach you.

---

## 6. Uploading a free ebook

1. Open **Books**.
2. Enter the title and a short description, choose your PDF or EPUB (up to 20 MB), then **Upload ebook**.
3. It appears on the Books page for download immediately. Choose **Delete ebook** to remove it.

---

## 7. Reading messages from the contact form

Every message sent through the website form is stored privately in **Messages**:

- **Reply by email** opens your mail app with the visitor's address filled in.
- **Mark handled** keeps your inbox tidy.
- Nothing is ever shown publicly.

If email notifications have been switched on, each message also arrives in the ministry inbox.

---

## 8. Giving links (Paystack, Cash App, PayPal)

Open `public/site-config.js` and paste your details between the quotes:

```js
giving: {
  paystackUrl: 'https://paystack.shop/pay/your-link',   // your Paystack page
  cashAppTag: '$YourCashtag',                            // include the $
  paypalUrl: 'https://paypal.me/yourname'                // your PayPal.me link
},
```

Save the file and the **Give** page switches each button from “Coming soon” to the real link.
No other changes are needed.

**Safety:** never send card details by email or WhatsApp, and never publish your banking PIN.
Paystack, Cash App and PayPal handle payments; this website never sees or stores card numbers.

---

## 9. Your YouTube channel link

In the same `public/site-config.js` file:

```js
youtubeChannel: 'https://www.youtube.com/@yourchannel'
```

The Video Teachings page will show a **Visit our YouTube channel** button.

---

## 10. Publishing your changes to the live site

Any change you make in the studio (articles, studies, videos, testimonies, books) is **live instantly**.
Changes to the files in this repository (`public/site-config.js`, page text, design) go live after the
change is merged to the `main` branch, which redeploys the site automatically through Vercel.

---

## 11. Your ownership

You own:

- the **domain name** (registered in your own account),
- the **Vercel project** (in your own account → Settings → Team),
- the **Supabase database** (in your own account),
- the **GitHub repository** with all the source code,
- and **every article, study, video and image** you publish.

No outside party can lock you out of any of them. Keep the login details for those four services
somewhere safe, and give editor accounts only to people you trust.
