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
> For your safety, your password is asked for **every time** you open the studio — even on
> the same device and after a refresh. The studio signs out automatically when the tab is
> closed or after **5 minutes without activity**, so always sign out when you finish.

---

## 2. The seven tabs in your studio

| Tab | What you can do |
| --- | --- |
| **Articles** | Write, edit, preview, publish, unpublish and delete written articles. |
| **Bible Studies** | Same tools, but everything you write appears on the Bible Studies page. |
| **Video Teachings** | Paste a YouTube link and the video appears, embedded, on the Video Teachings page. |
| **Testimonies** | Read stories people submitted; approve them for the website, hide them, or delete them. |
| **Books** | Upload free PDF/EPUB ebooks for visitors to download. |
| **Messages** | Read every message sent through the contact form. Reply by email, mark handled, delete. |

---

## 3. Writing and publishing

1. Choose **Articles**, **Bible Studies**, or **Teachings**, then select **＋ New**.
2. Enter the **Topic**, **Subtitle**, and **Date written**, and choose the category and content type. The writing boxes follow the format for that type, in order:
   - **Article:** Topic → Subtitle → Date → Abstract → Introduction → Main body → Conclusions → Keywords → References → Motto
   - **Bible Study:** Topic → Subtitle → Date → Introduction → Body → Conclusion → Motto
   - **Teaching:** Topic → Subtitle → Date → Introduction → Body → Conclusion → Motto
3. Fill in the numbered writing boxes in that order. The first box (Abstract for an Article, Introduction for a Study/Teaching) also becomes the short summary shown on library cards.
4. Use the small buttons above a box to make selected text **bold**, *italic*, underlined, or a bulleted/numbered list. You can also paste text from Word; the site applies its own consistent font and size after publication.
5. The motto “Touching lives through Christ” is shown on the finished published piece.
7. **Preview** to see the published reading style before publishing.
8. **Cover image** and **Web address** are optional. A wide image works best; maximum 5 MB (JPG/PNG/WebP). Leave the address blank for an automatic one.
9. Choose **Save as draft** (private) or **Publish** (live immediately). After publishing, **View on site ↗** opens the finished page.

Older articles and drafts remain stored. If an older piece uses headings that do not match the new writing boxes, those original sections are retained as “Earlier content (preserved)” when the item is next saved.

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

## 8. Paystack — the primary giving method (GHS)

Paystack is the main way people give on this site, in **Ghana cedis (GHS)**. The Give page
already has a large Paystack card waiting for your link. It currently shows a friendly
"details coming" message and points visitors to the contact form.

### Create the Payment Page (about 5 minutes, once)

1. Sign in at <https://dashboard.paystack.com> and make sure the dashboard is in **Live Mode**
   (top-right toggle). Pages created in Test Mode cannot accept real money.
2. In the left menu choose **Payment Pages**, then click **New Page → One-time Payment**.
3. Fill in the details:
   - **Name / Page title:** `Support Rev. Dr. Elizabeth Ofosu Ministries`
   - **Description:** `Thank you for sowing into the teaching and publishing work of the ministry.`
   - **Currency:** `GHS`
   - **Amount:** leave **"Let my customers enter their own amount"** switched on — that is what
     makes it a donation page. (Tick a fixed amount only if you ever want a set price.)
   - **Custom link:** something memorable, e.g. `elizabethofosu` →
     your page becomes `https://paystack.shop/pay/elizabethofosu`
4. Save, then copy the link Paystack shows you at the top of the page.

### Switch the site's button on

Open `public/site-config.js` and paste that link between the quotes:

```js
giving: {
  paystackUrl: 'https://paystack.shop/pay/elizabethofosu',   // your Paystack page
  paystackCurrency: 'GHS',
  cashAppTag: '',        // later, when you have a cashtag
  paypalUrl: ''          // later, when you have a PayPal.me link
},
```

Commit/save the file and the site redeploys automatically. The button switches to
**Give with Paystack** and opens your secure page in a new tab; the "coming soon" note
disappears by itself. No other change is needed.

**Good to know**

- Paystack accepts **cards, bank transfer, USSD and mobile money** (MTN MoMo, Telecel Cash,
  AirtelTigo) on live Ghanaian accounts.
- Money settles into the **bank account you verified with Paystack** — not into this website.
  This site never sees or stores card numbers.
- You can watch gifts arrive under **Transactions** in the Paystack dashboard, and refund from
  there if ever needed.
- Adding `?amount=100` (or `?amount=100&email=donor@example.com`) to the end of your page link
  pre-fills the form — handy when you send the link to someone directly by WhatsApp or email.

### Later: Cash App and PayPal

The two smaller cards under "More ways to give" work the same way — fill `cashAppTag`
(`'$YourCashtag'`, include the `$`) and `paypalUrl` (`'https://paypal.me/yourname'`) whenever
those accounts are ready. Each card is independent: you can switch on one and leave the others
as "coming soon".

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
