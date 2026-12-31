#!/usr/bin/env python3
"""Generates the static HTML pages for Rev. Dr. Elizabeth Ofosu Ministries.

Run from the repository root:  python3 tools/build_pages.py
The generated .html files are committed, so this script is only needed when
changing shared layout, navigation or page copy.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

SITE = 'Rev. Dr. Elizabeth Ofosu Ministries'
SITE_URL = 'https://reveliz.vercel.app'
SHARE_IMAGE = SITE_URL + '/public/images/social-share.jpg'
# Clean (rewrite) URL per page key, used for canonical + og:url. The article
# reader passes path='' because each article has its own ?slug= address,
# which src/content.js fills in once the piece is loaded.
PAGE_PATHS = {
    'home': '/', 'articles': '/articles', 'studies': '/studies',
    'teachings': '/teachings', 'videos': '/videos', 'testimonies': '/testimonies',
    'books': '/books', 'giving': '/give', 'about': '/about',
    'author': '/author', 'contact': '/contact',
}
EMAIL = 'revdrelizabethamaofosuministries@gmail.com'
WHATSAPP = 'https://wa.me/12672492295'
DESC = ('Biblical teaching, theological studies, Bible studies, Christian living and prayer '
        'with Rev. Dr. Elizabeth Ofosu Ministries. Touching lives through Christ.')

NAV = [
    ('index.html', 'Home', 'home'),
    ('articles.html', 'Articles', 'articles'),
    ('studies.html', 'Bible Studies', 'studies'),
    ('teachings.html', 'Teachings', 'teachings'),
    ('videos.html', 'Video Teachings', 'videos'),
    (None, 'About', 'about'),
    ('testimonies.html', 'Testimonies', 'testimonies'),
    ('books.html', 'Books', 'books'),
    ('giving.html', 'Give', 'giving'),
    ('contact.html', 'Contact', 'contact'),
]
ABOUT_LINKS = [
    ('about.html', 'About the Ministry', 'about'),
    ('author.html', 'About the Author', 'author'),
]

WHATSAPP_SVG = ('<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.06 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35z"/><path d="M12.04 2.02c-5.5 0-9.96 4.46-9.96 9.96 0 1.76.46 3.48 1.34 5L2 22l5.14-1.35a9.94 9.94 0 0 0 4.9 1.28h.01c5.5 0 9.96-4.46 9.96-9.96 0-2.66-1.04-5.16-2.92-7.04a9.9 9.9 0 0 0-7.05-2.91zm0 18.15h-.01a8.24 8.24 0 0 1-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.22 8.22 0 0 1-1.26-4.39c0-4.56 3.71-8.27 8.27-8.27 2.21 0 4.28.86 5.84 2.42a8.21 8.21 0 0 1 2.42 5.85c0 4.56-3.71 8.25-8.27 8.25z"/></svg>')


def head(title: str, description: str, page: str, canonical: str = '', extra: str = '', path=None) -> str:
    if path is None:
        path = PAGE_PATHS.get(page, '')
    page_url = SITE_URL + path if path else ''
    canonical_tag = f'<link rel="canonical" href="{page_url}">\n' if page_url else ''
    og_url_tag = f'<meta property="og:url" content="{page_url}">\n' if page_url else ''
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#000000">
<meta name="description" content="{description}">
<title>{title} | {SITE}</title>
{canonical_tag}<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="public/icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta property="og:site_name" content="{SITE}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:type" content="website">
{og_url_tag}<meta property="og:image" content="{SHARE_IMAGE}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Rev. Dr. Elizabeth Ofosu Ministries — Touching Lives Through Christ">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title} | {SITE}">
<meta name="twitter:description" content="{description}">
<meta name="twitter:image" content="{SHARE_IMAGE}">
<link rel="stylesheet" href="styles.css">
<script src="public/config.js" defer></script>
<script src="public/site-config.js" defer></script>
<script src="public/setup.js" defer></script>
<script src="public/js/public.js" defer></script>
{extra}</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<div class="read-progress" aria-hidden="true"></div>
<div class="topline"><div class="wrap"><span>TOUCHING LIVES THROUGH CHRIST</span><span class="topline-right">Faith <i>✦</i> Truth <i>✦</i> Purpose</span></div></div>
'''


def header(active: str) -> str:
    items = []
    for href, label, key in NAV:
        if href is None:
            children = ''.join(
                '<a href="%s"%s>%s</a>' % (h, ' class="active" aria-current="page"' if k == active else '', t)
                for h, t, k in ABOUT_LINKS)
            cls = ' active' if active in ('about', 'author') else ''
            items.append(
                f'<div class="nav-drop"><button class="nav-drop-toggle{cls}" type="button" '
                f'aria-expanded="false" aria-controls="about-menu">About <span aria-hidden="true">▾</span></button>'
                f'<div class="nav-drop-menu" id="about-menu">{children}</div></div>')
            continue
        cls = 'nav-give' if key == 'giving' else ''
        current = ' active" aria-current="page' if key == active else ''
        items.append(f'<a href="{href}" class="{cls}{current}">{label}</a>')
    nav = ''.join(items)
    return f'''<header class="site-header">
<div class="wrap header-inner">
<a class="brand" href="index.html" aria-label="{SITE}, home">
<img src="public/images/ministry-logo.jpg" alt="Ministry logo" width="1402" height="1122">
<span><strong>REV. DR. ELIZABETH OFOSU</strong><small>MINISTRIES</small></span>
</a>
<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="primary-nav" aria-label="Open navigation"><span></span><span></span><span></span></button>
<nav id="primary-nav" class="nav" aria-label="Main navigation">{nav}</nav>
</div>
</header>
'''


def footer(before_close: str = '') -> str:
    return f'''<footer>
<div class="wrap footer-grid">
<div>
<a class="footer-brand" href="index.html">
<img src="public/images/ministry-logo.jpg" alt="" width="1402" height="1122">
<span><strong>REV. DR. ELIZABETH OFOSU MINISTRIES</strong><small>Touching Lives Through Christ</small></span>
</a>
<p class="footer-about">A ministry devoted to biblical truth, sound theology and transformed lives — a welcoming place to grow in the knowledge and love of Jesus Christ.</p>
<div class="footer-social">
<a href="mailto:{EMAIL}" aria-label="Email the ministry" title="Email the ministry">✉</a>
<a href="{WHATSAPP}" target="_blank" rel="noopener" aria-label="Message the ministry on WhatsApp" title="WhatsApp">{WHATSAPP_SVG}</a>
<a href="giving.html" aria-label="Give to the ministry" title="Give">❤</a>
</div>
</div>
<div class="footer-col">
<h3>Explore</h3>
<a href="articles.html">Articles</a>
<a href="studies.html">Bible Studies</a>
<a href="videos.html">Video Teachings</a>
<a href="testimonies.html">Testimonies</a>
<a href="books.html">Books</a>
</div>
<div class="footer-col">
<h3>The Ministry</h3>
<a href="about.html">About the Ministry</a>
<a href="author.html">About the Author</a>
<a href="contact.html">Contact</a>
<a href="giving.html">Give / Partner</a>
<a href="admin-preview.html">Editor Studio</a>
</div>
<div class="footer-col">
<h3>Connect</h3>
<p>{EMAIL}</p>
<p>WhatsApp: +1 (267) 249-2295</p>
<a href="giving.html">Paystack · Cash App · PayPal</a>
<a href="contact.html">Send a prayer request</a>
</div>
</div>
<div class="wrap install-help"><details><summary>Install this website on your phone</summary><p>Android: open this site in Chrome, then choose Install app or Add to Home screen from the browser menu. iPhone or iPad: open this site in Safari, tap Share, then Add to Home Screen. Menu names may vary by device.</p></details></div>
<div class="wrap footer-bottom"><span>© <span id="year"></span> {SITE}. All rights reserved.</span><span>Touching lives through Christ. <b>✦</b></span></div>
</footer>
<a class="whatsapp" href="{WHATSAPP}" target="_blank" rel="noopener" aria-label="Chat with the ministry on WhatsApp">{WHATSAPP_SVG}<span>WhatsApp</span></a>
{before_close}</body>
</html>
'''


def page_banner(eyebrow: str, title: str, text: str) -> str:
    return f'''<section class="page-banner"><div class="wrap"><p class="eyebrow light"><span></span>{eyebrow}</p><h1>{title}</h1><p>{text}</p></div></section>'''


def write(name: str, html: str):
    (ROOT / name).write_text(html, encoding='utf-8')
    print('wrote', name, len(html))


# --------------------------------------------------------------------------
# HOME
# --------------------------------------------------------------------------
home_extra = '''<script src="public/js/content.js" defer></script>
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"Rev. Dr. Elizabeth Ofosu Ministries","slogan":"Touching Lives Through Christ","email":"revdrelizabethamaofosuministries@gmail.com","description":"Biblical teaching, theological studies, Bible studies and prayer with Rev. Dr. Elizabeth Ofosu Ministries."}</script>
'''
home = head('Home', DESC, 'home', extra=home_extra) + header('home') + f'''
<main id="main">
<section class="hero" id="home">
<div class="hero-media" aria-hidden="true">
<div class="hero-slide is-active"><img src="public/images/rev-ofosu-robe.jpg" alt="" width="900" height="1125" fetchpriority="high"></div>
<div class="hero-slide"><img src="public/images/elizabeth-hero-opt.jpg" alt="" width="900" height="1200" loading="lazy"></div>
<div class="hero-slide slide-left"><img src="public/images/rev-ofosu-doctoral.jpg" alt="" width="1000" height="935" loading="lazy"></div>
<div class="hero-shade"></div>
</div>
<div class="wrap hero-content">
<p class="eyebrow light"><span></span> TOUCHING LIVES THROUGH CHRIST</p>
<h1>Rooted in truth.<br><em>Growing in faith.</em></h1>
<p class="hero-text">Welcome to the ministry of Rev. Dr. Elizabeth Ofosu — a place for biblical teaching, theological study, prayer and spiritual growth in Christ.</p>
<div class="hero-actions">
<a class="button gold" href="articles.html">Explore the library <span>↗</span></a>
<a class="button hero-donate" href="giving.html">Donate / Support the ministry <span>♥</span></a>
<a class="hero-link" href="author.html">Meet Rev. Dr. Ofosu <span>→</span></a>
</div>
</div>
<div class="hero-motto"><div class="wrap">
<span>REV. DR. ELIZABETH OFOSU MINISTRIES</span>
<div class="hero-dots" role="group" aria-label="Choose hero photo">
<button type="button" aria-label="Photo 1" aria-current="true"></button>
<button type="button" aria-label="Photo 2" aria-current="false"></button>
<button type="button" aria-label="Photo 3" aria-current="false"></button>
</div>
</div></div>
</section>

<section class="mission" id="mission">
<div class="wrap mission-inner">
<div>
<p class="eyebrow"><span></span> OUR MISSION &amp; MOTTO</p>
<h2>A heart for God.<br><em>A life of purpose.</em></h2>
<p class="lead">To teach God’s Word faithfully, nurture believers in sound biblical truth, and lead souls into a living relationship with Jesus Christ.</p>
<p>Rev. Dr. Elizabeth Ofosu Ministries exists to make the wisdom of Scripture clear, practical and life-giving — for the scholar, the seeker and the everyday believer. Through articles, Bible studies, video teachings and prayer, we help people grow rooted in Christ and fruitful in His service.</p>
<a class="text-link" href="about.html" style="margin-top:8px">MORE ABOUT THE MINISTRY <span>→</span></a>
</div>
<aside class="mission-motto">
<span class="mark" aria-hidden="true">✝</span>
<div>
<blockquote>“Touching Lives<br>Through Christ.”</blockquote>
<small>The ministry motto</small>
</div>
</aside>
</div>
</section>

<section class="section" id="explore">
<div class="wrap">
<div class="section-head center">
<p class="eyebrow"><span></span> EXPLORE THE MINISTRY</p>
<h2>Everything you need<br><em>to grow in the Word.</em></h2>
<p>Six doors into the same calling — knowing Christ and making Him known.</p>
</div>
<div class="explore-grid">
<article class="explore-card"><div class="explore-icon" aria-hidden="true">✍</div><h3>Articles</h3><p>Theological articles and reflections on Christian living, written with scholarship and pastoral warmth.</p><a class="text-link" href="articles.html">READ ARTICLES <span>↗</span></a></article>
<article class="explore-card"><div class="explore-icon" aria-hidden="true">📖</div><h3>Bible Studies</h3><p>Structured studies that open Scripture book by book, theme by theme, for personal or group study.</p><a class="text-link" href="studies.html">START STUDYING <span>↗</span></a></article>
<article class="explore-card"><div class="explore-icon" aria-hidden="true">▶</div><h3>Video Teachings</h3><p>Watch the Word taught with clarity and conviction, wherever you are.</p><a class="text-link" href="videos.html">WATCH TEACHINGS <span>↗</span></a></article>
<article class="explore-card"><div class="explore-icon" aria-hidden="true">✦</div><h3>Testimonies</h3><p>Stories of God’s faithfulness that encourage faith and remind us of His goodness.</p><a class="text-link" href="testimonies.html">READ STORIES <span>↗</span></a></article>
<article class="explore-card"><div class="explore-icon" aria-hidden="true">📚</div><h3>Books</h3><p>Free ebooks and upcoming releases from the ministry library.</p><a class="text-link" href="books.html">VISIT THE LIBRARY <span>↗</span></a></article>
<article class="explore-card"><div class="explore-icon" aria-hidden="true">❤</div><h3>Partner With Us</h3><p>Support the work of the ministry through giving, prayer and sharing the message.</p><a class="text-link" href="giving.html">GIVE &amp; PARTNER <span>↗</span></a></article>
</div>
</div>
</section>

<section class="section-tight" style="background:var(--tint-light);border-top:1px solid var(--lh);border-bottom:1px solid var(--lh)">
<div class="wrap">
<div class="section-top">
<div><p class="eyebrow"><span></span> FROM THE LIBRARY</p><h2>Latest <em>writing.</em></h2></div>
<a class="text-link" href="articles.html">VIEW ALL ARTICLES <span>↗</span></a>
</div>
<div id="home-articles" class="article-grid" aria-live="polite">
<div class="skeleton"><div class="sk-cover"></div><div class="sk-line tall"></div><div class="sk-line"></div><div class="sk-line short"></div></div>
<div class="skeleton"><div class="sk-cover"></div><div class="sk-line tall"></div><div class="sk-line"></div><div class="sk-line short"></div></div>
<div class="skeleton"><div class="sk-cover"></div><div class="sk-line tall"></div><div class="sk-line"></div><div class="sk-line short"></div></div>
</div>
</div>
</section>

<section class="verse">
<div class="wrap verse-inner">
<span class="verse-cross" aria-hidden="true">✝</span>
<blockquote>“For the word of God is living and active...”</blockquote>
<p>HEBREWS 4:12</p>
</div>
</section>

<section class="section">
<div class="wrap feature">
<div class="feature-media">
<div class="feature-frame"><img src="public/images/author-portrait.jpg" alt="Rev. Dr. Elizabeth Ofosu" width="640" height="800" loading="lazy"></div>
<div class="feature-outline" aria-hidden="true"></div>
<div class="feature-badge"><span class="mark" aria-hidden="true">✝</span><span><strong>Rev. Dr. Elizabeth Ofosu</strong><small>Founder &amp; Teacher of the Word</small></span></div>
</div>
<div class="feature-copy">
<p class="eyebrow"><span></span> ABOUT THE AUTHOR</p>
<h2>A life given<br><em>to the Word.</em></h2>
<p class="lead">Teacher. Theologian. Pastor. Author.</p>
<p>Rev. Dr. Elizabeth Ofosu is an ordained minister, Bible teacher and author whose calling is to open the Scriptures with clarity, depth and love. Her ministry carries a rare blend of academic rigour and pastoral tenderness — truth that informs the mind and warms the heart.</p>
<div class="feature-facts">
<div><strong>Doctoral</strong><span>Theological study</span></div>
<div><strong>Ordained</strong><span>Minister of the Gospel</span></div>
<div><strong>Called</strong><span>To teach &amp; shepherd</span></div>
</div>
<a class="button" href="author.html">Read her story <span>↗</span></a>
</div>
</div>
</section>

<section class="section home-testimony">
<div class="wrap home-testimony-inner">
<div>
<p class="eyebrow"><span></span> STORIES OF FAITH</p>
<h2>There is power in <em>your story.</em></h2>
<p>Share how God has touched your life and encourage others on their journey. Testimonies are reviewed privately before they appear.</p>
</div>
<a class="button gold" href="testimonies.html">Share a testimony <span>↗</span></a>
</div>
</section>

<section class="section-tight" style="background:var(--black-deep);color:#fff">
<div class="wrap home-testimony-inner">
<div>
<p class="eyebrow light"><span></span> PARTNER WITH THE MINISTRY</p>
<h2 style="color:#fff">Help carry <em style="color:var(--gold-bright)">the Word</em> further.</h2>
<p style="color:#d8cfbd">Your giving sustains teaching, publishing and outreach. Give securely in Ghana cedis through Paystack — card, bank transfer or mobile money — or partner with us by Cash App and PayPal. Every gift is received with gratitude and used prayerfully.</p>
</div>
<a class="button gold" href="giving.html">Give &amp; partner <span>↗</span></a>
</div>
</section>
</main>
''' + footer()
write('index.html', home)

# --------------------------------------------------------------------------
# ARTICLES LIBRARY
# --------------------------------------------------------------------------
articles = head('Articles', 'Theological articles, biblical teachings and reflections on Christian living by Rev. Dr. Elizabeth Ofosu.',
                'articles', extra='<script src="public/js/content.js" defer></script>\n') + header('articles') + f'''
<main id="main">
{page_banner('FROM THE MINISTRY LIBRARY', 'Words to <em>grow by.</em>', 'Theological articles, biblical teaching and reflections on Christian living — written with scholarship and pastoral warmth.')}
<section class="section" style="padding-top:56px">
<div class="wrap">
<div class="library-bar">
<div><p class="eyebrow"><span></span> THE ARTICLE LIBRARY</p><h2>Read, reflect, grow.</h2></div>
<div class="filters" id="article-filters" role="group" aria-label="Filter articles by category">
<button class="filter" type="button" data-category="all" aria-pressed="true">All articles</button>
<button class="filter" type="button" data-category="Theological Articles" aria-pressed="false">Theological</button>
<button class="filter" type="button" data-category="Biblical Teachings" aria-pressed="false">Biblical Teaching</button>
<button class="filter" type="button" data-category="Christian Living" aria-pressed="false">Christian Living</button>
<button class="filter" type="button" data-category="Prayer and Devotion" aria-pressed="false">Prayer &amp; Devotion</button>
</div>
</div>
<div class="library-bar" style="margin-top:-14px">
<label class="sr-only" for="article-search">Search articles</label>
<input id="article-search" type="search" placeholder="Search by title or theme…" autocomplete="off" style="max-width:340px;width:100%;border:1px solid #ddd5c6;background:#fbfaf7;padding:11px 14px;font-size:14.5px">
<span class="filter-count" id="article-count" aria-live="polite"></span>
</div>
<p class="library-status" id="article-status">Loading the library…</p>
<div id="article-list" class="article-grid" aria-live="polite">
<div class="skeleton"><div class="sk-cover"></div><div class="sk-line tall"></div><div class="sk-line"></div><div class="sk-line short"></div></div>
<div class="skeleton"><div class="sk-cover"></div><div class="sk-line tall"></div><div class="sk-line"></div><div class="sk-line short"></div></div>
<div class="skeleton"><div class="sk-cover"></div><div class="sk-line tall"></div><div class="sk-line"></div><div class="sk-line short"></div></div>
</div>
</div>
</section>
</main>
''' + footer()
write('articles.html', articles)

# --------------------------------------------------------------------------
# BIBLE STUDIES
# --------------------------------------------------------------------------
studies = head('Bible Studies', 'Structured Bible studies and biblical teachings by Rev. Dr. Elizabeth Ofosu, for personal devotion and group study.',
               'studies', extra='<script src="public/js/content.js" defer></script>\n') + header('studies') + f'''
<main id="main">
{page_banner('GROW DEEPER IN SCRIPTURE', 'Studies that <em>anchor</em> the soul.', 'Structured Bible studies and biblical teachings — arranged for personal devotion, small groups and discipleship classes.')}
<section class="section" style="padding-top:56px">
<div class="wrap">
<div class="library-bar">
<div><p class="eyebrow"><span></span> BIBLE STUDY LIBRARY</p><h2>Open the Word. Take your time.</h2></div>
<div class="filters" id="study-filters" role="group" aria-label="Filter studies by category">
<button class="filter" type="button" data-category="all" aria-pressed="true">All studies</button>
<button class="filter" type="button" data-category="Theological Articles" aria-pressed="false">Theological</button>
<button class="filter" type="button" data-category="Biblical Teachings" aria-pressed="false">Biblical Teaching</button>
<button class="filter" type="button" data-category="Christian Living" aria-pressed="false">Christian Living</button>
<button class="filter" type="button" data-category="Prayer and Devotion" aria-pressed="false">Prayer &amp; Devotion</button>
</div>
</div>
<p class="library-status" id="study-status">Loading Bible studies…</p>
<div id="study-list" class="article-grid" aria-live="polite">
<div class="skeleton"><div class="sk-cover"></div><div class="sk-line tall"></div><div class="sk-line"></div><div class="sk-line short"></div></div>
<div class="skeleton"><div class="sk-cover"></div><div class="sk-line tall"></div><div class="sk-line"></div><div class="sk-line short"></div></div>
</div>
<div class="library-bar" style="margin-top:46px;padding-top:26px;border-top:1px solid var(--line)">
<div><p class="eyebrow"><span></span> HOW TO USE THESE STUDIES</p><h2 style="font-size:28px">Study alone or in a group.</h2></div>
<p style="max-width:520px;color:var(--muted);font-size:14.5px;margin:0">Begin with prayer and a Bible open beside you. Read the passages, take notes, and discuss the questions together. Each study is written to be used without a separate workbook — you can print it, save it, or read it on your phone.</p>
</div>
<div class="explore-grid" style="margin-top:26px">
<article class="explore-card"><div class="explore-icon" aria-hidden="true">✍</div><h3>For personal devotion</h3><p>Set aside a quiet hour, read the passage slowly, and journal what the Spirit shows you.</p><a class="text-link" href="articles.html">ALSO SEE ARTICLES <span>↗</span></a></article>
<article class="explore-card"><div class="explore-icon" aria-hidden="true">▶</div><h3>Watch and listen</h3><p>Pair each study with a video teaching for a richer understanding of the text.</p><a class="text-link" href="videos.html">VIDEO TEACHINGS <span>↗</span></a></article>
<article class="explore-card"><div class="explore-icon" aria-hidden="true">✉</div><h3>Ask a question</h3><p>Send your study questions to the ministry — we would love to help you grow.</p><a class="text-link" href="contact.html">CONTACT THE MINISTRY <span>↗</span></a></article>
</div>
</div>
</section>
</main>
''' + footer()
write('studies.html', studies)

# --------------------------------------------------------------------------
PDF_SCRIPT = r'''<script>
document.getElementById('pdf-download').addEventListener('click', async () => {
  const header = document.getElementById('reader-header');
  const body = document.getElementById('article-body');
  const titleEl = header?.querySelector('h1');
  const title = titleEl ? titleEl.textContent.trim() : 'Teaching';
  const container = document.createElement('div');
  container.style.padding = '24px';
  container.style.background = '#fff';
  container.style.color = '#111';
  container.style.fontFamily = 'Georgia, serif';
  container.style.maxWidth = '700px';
  if (header) container.appendChild(header.cloneNode(true));
  const hr = document.createElement('hr');
  hr.style.margin = '16px 0';
  container.appendChild(hr);
  if (body) container.appendChild(body.cloneNode(true));
  document.body.appendChild(container);
  try {
    const canvas = await html2canvas(container, { scale: 2 });
    const img = canvas.toDataURL('image/png');
    const { jsPDF } = window.jspdf || {};
    if (!jsPDF) { alert('PDF library not loaded'); return; }
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const imgW = pageW - 20;
    const imgH = (canvas.height * imgW) / canvas.width;
    let y = 10;
    pdf.addImage(img, 'PNG', 10, y, imgW, Math.min(imgH, pageH - 20));
    pdf.save((title.replace(/[^\w\s-]/g, '').trim() || 'Teaching') + '.pdf');
  } catch (e) { console.error(e); alert('Could not generate PDF'); }
  finally { container.remove(); }
});
</script>
'''

# ARTICLE READER (single page)
# --------------------------------------------------------------------------
reader = head('Article', 'Read a full article from Rev. Dr. Elizabeth Ofosu Ministries.', 'articles', path='',
              extra='<script src="public/js/content.js" defer></script>\n<script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"></script>\n<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>\n') + header('articles') + f'''
<main id="main">
<article id="reader" class="reader">
<section class="reader-hero">
<div class="wrap">
<nav class="breadcrumb" aria-label="Breadcrumb">
<a href="index.html">Home</a><span>/</span><a href="articles.html">Articles</a><span>/</span><span id="breadcrumb-title">Article</span>
</nav>
<div id="reader-header" aria-live="polite">
<p class="library-status" style="margin:0">Loading the article…</p>
</div>
</div>
</section>
<div class="wrap"><div class="reader-cover" id="reader-cover" hidden></div></div>
<div class="wrap reader-main no-cover" id="reader-main">
<div id="article-body" class="article-body-prose"></div>
<div class="article-end" id="article-end" hidden>
<div class="author-line">
<img src="public/images/author-portrait.jpg" alt="" width="640" height="800" loading="lazy">
<span><strong>Rev. Dr. Elizabeth Ofosu</strong><small>Founder &amp; Teacher of the Word</small></span>
</div>
<button class="text-link" type="button" id="pdf-download" style="margin-right:10px">DOWNLOAD PDF <span>↓</span></button>
<button class="text-link" type="button" id="copy-link">SHARE THIS ARTICLE <span>⧉</span></button>
</div>
<div class="reader-cta" id="reader-cta" hidden>
<div><h3>Grow deeper in the Word.</h3><p>Browse more articles or watch a video teaching.</p></div>
<div class="button-row"><a class="button gold" href="articles.html">All articles <span>↗</span></a><a class="button light" href="videos.html">Video teachings <span>↗</span></a></div>
</div>
</div>
<section class="next-article" id="next-article" hidden>
<div class="wrap">
<h2>Continue <em>reading.</em></h2>
<div id="next-articles" class="article-grid"></div>
</div>
</section>
</article>
</main>
''' + footer(PDF_SCRIPT + '\n')
write('article.html', reader)

# --------------------------------------------------------------------------
# VIDEO TEACHINGS
# --------------------------------------------------------------------------
videos = head('Video Teachings', 'Watch biblical teaching videos from Rev. Dr. Elizabeth Ofosu Ministries.',
              'videos', extra='<script src="public/js/content.js" defer></script>\n') + header('videos') + f'''
<main id="main">
{page_banner('WATCH &amp; GROW', 'The Word, <em>taught clearly.</em>', 'Video teachings that open the Scriptures with clarity and conviction — watch here, or share with someone who needs a word today.')}
<section class="section" style="padding-top:52px">
<div class="wrap">
<div class="channel-banner">
<div><h2>Video Teachings Library</h2><p>Faith-filled teaching, available whenever you need it.</p></div>
<a class="button gold" href="#" id="youtube-channel" hidden>Visit our YouTube channel <span>↗</span></a>
</div>
<p class="library-status" id="video-status">Loading teachings…</p>
<div id="video-list" class="video-grid" aria-live="polite">
<div class="skeleton"><div class="sk-cover"></div><div class="sk-line tall"></div><div class="sk-line short"></div></div>
<div class="skeleton"><div class="sk-cover"></div><div class="sk-line tall"></div><div class="sk-line short"></div></div>
</div>
<div id="video-empty" class="video-empty" hidden>
<span class="empty-icon" aria-hidden="true">▶</span>
<div>
<h3>Video teachings are on the way.</h3>
<p>New teachings will appear here as they are released. Meanwhile, explore the written library — or contact the ministry if you would like a teaching on a particular passage.</p>
<p style="margin-top:14px"><a class="text-link" href="articles.html">READ ARTICLES <span>↗</span></a> &nbsp; <a class="text-link" href="contact.html">REQUEST A TEACHING <span>↗</span></a></p>
</div>
</div>
<div id="video-slots" class="video-grid" style="margin-top:26px" hidden>
<div class="video-slot"><strong>Add your first teaching</strong><p>Sign in to the Editor Studio and paste a YouTube link to publish it here.</p><p><code>/admin</code></p></div>
<div class="video-slot"><strong>Teachings appear automatically</strong><p>Titles, descriptions and thumbnails are handled for you.</p></div>
<div class="video-slot"><strong>Share with the world</strong><p>Every video can be watched without leaving the website.</p></div>
</div>
</div>
</section>
<section class="verse">
<div class="wrap verse-inner">
<span class="verse-cross" aria-hidden="true">✝</span>
<blockquote>“Faith comes by hearing, and hearing by the word of God.”</blockquote>
<p>ROMANS 10:17</p>
</div>
</section>
</main>
''' + footer()
write('videos.html', videos)

# --------------------------------------------------------------------------
# TESTIMONIES
# --------------------------------------------------------------------------
testimonies = head('Testimonies', 'Read testimonies of God’s faithfulness, and share your own story with Rev. Dr. Elizabeth Ofosu Ministries.',
                   'testimonies', extra='<script src="public/js/content.js" defer></script>\n') + header('testimonies') + f'''
<main id="main">
{page_banner('STORIES OF FAITH', 'The power of <em>testimony.</em>', 'Stories of faith can encourage, uplift, and remind us of the goodness of God.')}
<section class="section" style="padding-top:56px">
<div class="wrap testimony-layout">
<div>
<p class="eyebrow"><span></span> STORIES SHARED WITH US</p>
<h2 style="font-size:clamp(32px,3.6vw,44px);line-height:1.08;margin:0 0 12px">Faith in <em>every story.</em></h2>
<p class="testimony-intro">Stories are reviewed by the ministry before they appear. Illustrative stories are clearly identified as examples, not personal accounts.</p>
<div id="testimony-list" class="testimony-grid" aria-live="polite">
<div class="testimony-card"><span class="testimony-quote">“</span><p class="testimony-text">Approved testimonies will appear here. You’re invited to share yours.</p><strong class="testimony-author">— The Ministry</strong></div>
</div>
</div>
<div class="testimony-form-card">
<p class="eyebrow"><span></span> SHARE YOUR STORY</p>
<h2>Share a <em>testimony.</em></h2>
<p>Your story will be sent privately to the ministry for review. If approved, your name and testimony will be visible to everyone on this page.</p>
<form id="testimony-form" novalidate>
<label for="testimony-name">Name to display</label>
<input id="testimony-name" name="name" type="text" maxlength="80" autocomplete="name" required>
<label for="testimony-message">Your testimony</label>
<textarea id="testimony-message" name="testimony" rows="6" minlength="10" maxlength="3000" required></textarea>
<p class="field-hint">Words only: links, website and email addresses are not accepted. Repeated messages are rejected. Please avoid sharing sensitive details or information about others without permission.</p>
<label class="consent-label"><input type="checkbox" name="consent" required> I agree that my name above and testimony may be published publicly after review.</label>
<button class="button" type="submit">Send for review <span>↗</span></button>
<p class="form-feedback" id="testimony-feedback" role="status" aria-live="polite"></p>
</form>
</div>
</div>
</section>
</main>
''' + footer()
write('testimonies.html', testimonies)

# --------------------------------------------------------------------------
# BOOKS
# --------------------------------------------------------------------------
books = head('Books', 'Free ebooks and upcoming books from Rev. Dr. Elizabeth Ofosu Ministries.',
             'books', extra='<script src="public/js/content.js" defer></script>\n') + header('books') + f'''
<main id="main">
{page_banner('THE MINISTRY LIBRARY', 'Read, reflect, <em>grow.</em>', 'Explore books and resources to encourage your walk of faith, wherever you are.')}
<section class="section book-library" style="padding-top:56px">
<div class="wrap">
<div class="section-top">
<div><p class="eyebrow"><span></span> RESOURCES FOR YOUR JOURNEY</p><h2>Free <em>ebooks.</em></h2></div>
<p>Download a free resource to read and share. New titles will appear here as they become available.</p>
</div>
<div id="free-books" class="book-grid" aria-live="polite">
<div class="book-empty">Loading the library…</div>
</div>
<div class="paid-books">
<p class="eyebrow"><span></span> PUBLISHED BOOKS</p>
		<h2>Published <em>books.</em></h2>
		<p>Buy a book and download it instantly and securely. Every copy is paid for and personally watermarked for your use.</p>
		<div id="paid-books" class="book-grid" aria-live="polite"></div>
		<div id="book-receipt" class="book-receipt" hidden></div>
</div>
</div>
</section>
<section class="section-tight" style="background:var(--tint-light);border-top:1px solid var(--lh)">
<div class="wrap" style="display:flex;justify-content:space-between;align-items:center;gap:26px;flex-wrap:wrap">
<div><p class="eyebrow" style="margin-bottom:8px"><span></span> RECOMMENDED NEXT</p><h2 style="font-size:32px;margin:0">Prefer to listen or study?</h2></div>
<div class="button-row"><a class="button" href="videos.html">Video teachings <span>↗</span></a><a class="button ghost" href="studies.html">Bible studies <span>↗</span></a></div>
</div>
</section>
</main>
''' + footer()
write('books.html', books)

# --------------------------------------------------------------------------
# ABOUT THE MINISTRY
# --------------------------------------------------------------------------
about = head('About the Ministry', 'The story, mission and beliefs of Rev. Dr. Elizabeth Ofosu Ministries — a teaching ministry devoted to biblical truth and transformed lives.',
             'about') + header('about') + f'''
<main id="main">
{page_banner('ABOUT THE MINISTRY', 'A heart for God.<br><em>A life of purpose.</em>', 'A welcoming place to grow in faith, truth, and the knowledge of God’s Word.')}
<section class="section">
<div class="wrap feature">
<div class="feature-media">
<div class="feature-frame"><img src="public/images/rev-ofosu-doctoral.jpg" alt="Rev. Dr. Elizabeth Ofosu in doctoral regalia" width="1000" height="935" loading="lazy"></div>
<div class="feature-outline" aria-hidden="true"></div>
<div class="feature-badge"><span class="mark" aria-hidden="true">✝</span><span><strong>Touching lives</strong><small>Through Christ</small></span></div>
</div>
<div class="feature-copy">
<p class="eyebrow"><span></span> WELCOME</p>
<h2>A ministry of <em>truth and grace.</em></h2>
<p class="lead">Welcome to Rev. Dr. Elizabeth Ofosu Ministries.</p>
<p>This ministry is a place to share biblical truth, sound theology, and encouragement for a Christ-centered life. Through teaching, prayer, and reflection, we hope to inspire spiritual growth and touch lives through Christ.</p>
<p>We invite you to journey with us as we grow together in faith and in the knowledge of God’s Word — whether you are taking your first steps of faith or have walked with the Lord for many years.</p>
<div class="button-row" style="margin-top:22px"><a class="button" href="author.html">Meet the founder <span>↗</span></a><a class="button ghost" href="contact.html">Connect with us <span>↗</span></a></div>
</div>
</div>
</section>

<section class="mission">
<div class="wrap mission-inner">
<div>
<p class="eyebrow"><span></span> OUR MISSION</p>
<h2>To know Christ,<br><em>and make Him known.</em></h2>
<p class="lead">To teach God’s Word faithfully, nurture believers in sound biblical truth, and lead souls into a living relationship with Jesus Christ.</p>
<p>We pursue this calling through clear biblical teaching, theological reflection, prayer, discipleship resources and a welcoming online community. Our desire is that every visitor would leave with a deeper love for Scripture and a closer walk with the Lord.</p>
</div>
<aside class="mission-motto">
<span class="mark" aria-hidden="true">✝</span>
<div><blockquote>“Touching Lives<br>Through Christ.”</blockquote><small>The ministry motto</small></div>
</aside>
</div>
</section>

<section class="section">
<div class="wrap">
<div class="section-head center">
<p class="eyebrow"><span></span> WHAT WE BELIEVE</p>
<h2>Rooted in the <em>whole counsel of God.</em></h2>
<p>Clear convictions, held with humility and taught with love.</p>
</div>
<div class="explore-grid">
<article class="explore-card"><div class="explore-icon" aria-hidden="true">✝</div><h3>Jesus Christ</h3><p>We believe in the eternal Son of God, who became flesh, died for our sins, rose again, and reigns as Lord and Saviour.</p></article>
<article class="explore-card"><div class="explore-icon" aria-hidden="true">📖</div><h3>The Scriptures</h3><p>The Bible is the inspired, trustworthy Word of God — our final authority for faith, doctrine and daily living.</p></article>
<article class="explore-card"><div class="explore-icon" aria-hidden="true">❤</div><h3>Grace Alone</h3><p>Salvation is the free gift of God’s grace, received through faith in Jesus Christ — not earned, but gratefully lived.</p></article>
<article class="explore-card"><div class="explore-icon" aria-hidden="true">🕊</div><h3>The Holy Spirit</h3><p>The Spirit teaches, comforts and empowers believers for holy living, prayer and witness in the world.</p></article>
<article class="explore-card"><div class="explore-icon" aria-hidden="true">🌍</div><h3>The Church</h3><p>One body across nations and traditions, called to worship God, love one another and make disciples of all peoples.</p></article>
<article class="explore-card"><div class="explore-icon" aria-hidden="true">✦</div><h3>Hope Eternal</h3><p>We look for the return of Christ and the resurrection of the saints — a living hope that steadies us today.</p></article>
</div>
</div>
</section>

<section class="verse">
<div class="wrap verse-inner">
<span class="verse-cross" aria-hidden="true">✝</span>
<blockquote>“For the word of God is living and active...”</blockquote>
<p>HEBREWS 4:12</p>
</div>
</section>

<section class="section">
<div class="wrap feature">
<div class="feature-copy">
<p class="eyebrow"><span></span> OUR HEART</p>
<h2>More than content — <em>a community.</em></h2>
<p>Ministry happens between the pages. If you are carrying a question, a burden, or a prayer, we would count it a privilege to hear from you. Write to the ministry, share a testimony, or request a Bible study on a topic that matters to you.</p>
<div class="feature-facts" style="grid-template-columns:1fr 1fr">
<div><strong>Teach</strong><span>Biblical clarity</span></div>
<div><strong>Pray</strong><span>Pastoral care</span></div>
</div>
<div class="button-row"><a class="button" href="contact.html">Contact the ministry <span>↗</span></a><a class="text-link" href="giving.html">PARTNER WITH US <span>→</span></a></div>
</div>
<div class="feature-media" style="margin-left:26px;margin-right:0">
<div class="feature-frame"><img src="public/images/rev-ofosu-robe.jpg" alt="Rev. Dr. Elizabeth Ofosu in ministry robes" width="900" height="1125" loading="lazy" style="object-position:center 12%"></div>
<div class="feature-outline" aria-hidden="true"></div>
</div>
</div>
</section>
</main>
''' + footer()
write('about.html', about)

# --------------------------------------------------------------------------
# ABOUT THE AUTHOR
# --------------------------------------------------------------------------
author = head('About the Author', 'Meet Rev. Dr. Elizabeth A. Ofosu, PhD — ordained Charismatic minister, theologian, Christian counsellor, author and Bible teacher with over ten years of ministry experience.',
              'author') + header('author') + f'''
<main id="main">
{page_banner('ABOUT THE AUTHOR', 'Meet <em>Rev. Dr. Elizabeth A. Ofosu.</em>', 'Ordained Charismatic minister, theologian, Christian counsellor, author and Bible teacher — Founder of Rev. Dr. Elizabeth Ofosu Ministries.')}
<section class="section" style="padding-top:60px">
<div class="wrap author-hero">
<div class="author-photo">
<div class="outline" aria-hidden="true"></div>
<div class="frame"><img src="public/images/author-portrait.jpg" alt="Portrait of Rev. Dr. Elizabeth Ofosu" width="640" height="800" fetchpriority="high"></div>
<div class="author-card"><strong>Rev. Dr. Elizabeth A. Ofosu, PhD</strong><small>Founder &amp; Teacher of the Word</small></div>
</div>
<div class="author-copy">
<p class="eyebrow"><span></span> BIOGRAPHY</p>
<h2>A calling to <em>teach the Word.</em></h2>
<p class="lead">“Touching lives through Christ.”</p>
<p>Rev. Dr. Elizabeth A. Ofosu, PhD, is an ordained Charismatic minister, theologian, Christian counsellor, author and Bible teacher with over ten years of teaching and prophetic ministry experience.</p>
<p>She is passionate about biblical truth, sound theological education, spiritual development and the practical application of God’s Word. Her ministry is devoted to teaching Scripture, encouraging spiritual maturity, strengthening believers, and helping people understand the person and work of Jesus Christ.</p>
<p>She communicates biblical principles with theological depth, clarity and practical relevance — so that the truths of Scripture are not only understood but lived. Through this ministry she writes, teaches and counsels, equipping believers to grow rooted in Christ and fruitful in His service.</p>
<div class="pull-quote">“My vision is touching lives through Christ.”</div>
<p>She is married and blessed with three children. Above all, Rev. Dr. Elizabeth A. Ofosu describes herself as a servant of Jesus Christ, and everything this ministry publishes flows from that identity and from a deep conviction that God’s Word is living and active.</p>
<a class="button" href="articles.html">Read her writings <span>↗</span></a>
<button class="text-link" type="button" id="copy-link" style="margin-left:18px">SHARE THIS PAGE <span>⧉</span></button>
</div>
</div>
</section>

<section class="section" style="background:var(--tint-light);border-top:1px solid var(--lh);border-bottom:1px solid var(--lh)">
<div class="wrap">
<div class="section-head">
<p class="eyebrow"><span></span> ACADEMIC QUALIFICATIONS &amp; FORMATION</p>
<h2>Prepared for the <em>work of ministry.</em></h2>
<p>A ministry shaped by study, prayer and years of faithful service — nine qualifications in theology, ministry, counselling and business.</p>
</div>
<ul class="credential-list">
<li><strong>Certificate in Ministry</strong>Foundational training in ministry practice, service and the call to pastoral work.</li>
<li><strong>Certificate in Theology</strong>Formal study of the doctrines of the Christian faith and the interpretation of Scripture.</li>
<li><strong>Diploma in Biblical Studies</strong>Concentrated study of the biblical text, its context, languages and theology.</li>
<li><strong>Degree in Business Administration</strong>Bachelor’s degree in Business Administration (Accounting), grounding the ministry in sound stewardship and administration.</li>
<li><strong>Master’s in Biblical Counseling</strong>Advanced training in counselling that is grounded in Scripture and applied to real pastoral need.</li>
<li><strong>Master’s in Systematic Theology</strong>Advanced study of Christian doctrine, integrating exegesis, history and theology into a coherent whole.</li>
<li><strong>Doctor of Theology (ThD)</strong>Doctoral research and writing in theology, strengthening a ministry of teaching, exposition and scholarship.</li>
<li><strong>PhD in Theology</strong>Research doctorate in theology, deepening the ministry’s academic and theological foundation.</li>
<li><strong>PhD in Christian Counseling</strong>Research doctorate in Christian counselling, joining theological reflection with compassionate pastoral care.</li>
</ul>
<p class="field-hint" style="margin-top:16px">Ten years and more of teaching and prophetic ministry experience in the body of Christ.</p>
</div>
</section>

<section class="section">
<div class="wrap">
<div class="section-head center">
<p class="eyebrow"><span></span> MINISTRY BACKGROUND</p>
<h2>Faithful in <em>the field.</em></h2>
<p>Her ministry is lived out in three movements: teaching, writing and prayer.</p>
</div>
<div class="explore-grid">
<article class="explore-card"><div class="explore-icon" aria-hidden="true">✍</div><h3>Teaching &amp; preaching</h3><p>Bringing the text to life with clarity, so that hearers can read, apply and obey the Scriptures for themselves.</p></article>
<article class="explore-card"><div class="explore-icon" aria-hidden="true">📚</div><h3>Writing &amp; publishing</h3><p>Articles, studies and books that serve the Church long after the teaching ends.</p></article>
<article class="explore-card"><div class="explore-icon" aria-hidden="true">🙏</div><h3>Prayer &amp; pastoral care</h3><p>Standing with believers in prayer, offering counsel and encouragement in the journeys of life.</p></article>
</div>
</div>
</section>

<section class="section" style="background:var(--black-deep);color:#fff">
<div class="wrap" style="max-width:860px;text-align:center">
<p class="eyebrow light" style="justify-content:center"><span></span> HER VISION</p>
<h2 style="color:#fff;font-size:clamp(32px,4vw,48px);line-height:1.1;margin:0 0 18px">“Touching lives through Christ.”</h2>
<p style="color:#d8cfbd;font-size:17px;line-height:1.85;margin:0 auto;max-width:700px">Her ministry is devoted to teaching Scripture, encouraging spiritual maturity, strengthening believers, and helping people understand the person and work of Jesus Christ. That calling is the reason this ministry exists — to make the Scriptures clear, to strengthen faith, and to welcome the seeker home.</p>
<div class="button-row" style="justify-content:center;margin-top:30px"><a class="button gold" href="contact.html">Connect with the ministry <span>↗</span></a><a class="button light" href="about.html">About the ministry <span>↗</span></a></div>
</div>
</section>
</main>
''' + footer()
write('author.html', author)

# --------------------------------------------------------------------------
# GIVING
# --------------------------------------------------------------------------
giving = head('Give & Partner', 'Give securely in Ghana cedis through Paystack (card, bank transfer, MTN MoMo or mobile money), or with Cash App and PayPal. Every gift sustains teaching, publishing and outreach.',
              'giving', extra='<script src="public/js/content.js" defer></script>\n') + header('giving') + f'''
<main id="main">
{page_banner('GIVE &amp; PARTNER', 'Sowing into <em>the Word.</em>', 'Every gift sustains biblical teaching, publishing and ministry outreach. Thank you for sowing generously and prayerfully.')}
<section class="section" style="padding-top:60px">
<div class="wrap">
<div class="section-head center">
<p class="eyebrow"><span></span> WAYS TO GIVE</p>
<h2>Choose how you would like <em>to give.</em></h2>
<p>All giving is voluntary and received with gratitude. Details are never stored on this website.</p>
</div>
<div class="give-grid give-grid--primary" id="give-grid">
<article class="give-card give-card--feature" data-give="paystack">
<div class="give-icon" aria-hidden="true">P</div>
<p class="give-tag">Ghana · GHS · Card, bank transfer &amp; mobile money</p>
<h3>Give any amount</h3>
<p>Choose the amount you wish to give in Ghana cedis (GHS). Pay securely by card, bank transfer or mobile money (MTN MoMo, Telecel Cash, AirtelTigo and more) through Paystack. Your card details never touch this website.</p>
<form id="donate-form" class="donate-form" novalidate>
<div class="donate-chips" role="group" aria-label="Quick amounts">
<button type="button" class="chip" data-amount="20">GHS 20</button>
<button type="button" class="chip" data-amount="50">GHS 50</button>
<button type="button" class="chip" data-amount="100">GHS 100</button>
<button type="button" class="chip" data-amount="200">GHS 200</button>
</div>
<label for="donate-amount">Amount (GHS)</label>
<div class="donate-amount">
<span class="donate-currency" aria-hidden="true">GH₵</span>
<input id="donate-amount" type="number" min="1" max="100000" step="0.01" inputmode="decimal" placeholder="Enter any amount" required>
</div>
<label for="donate-name">Your name <span class="opt">optional</span></label>
<input id="donate-name" type="text" maxlength="120" autocomplete="name">
<label for="donate-email">Email for your receipt</label>
<input id="donate-email" type="email" maxlength="254" autocomplete="email" required>
<button class="button donate-submit" type="submit" id="donate-submit">Give with Paystack <span>↗</span></button>
<p class="donate-feedback" id="donate-feedback" role="status" aria-live="polite"></p>
</form>
<p class="donate-or">or give on our Paystack Payment Page</p>
<a class="button ghost donate-page" href="contact.html" data-link="paystack" data-label="Open our Paystack giving page">Open our Paystack giving page <span>↗</span></a>
</article>
</div>

<p class="give-divider"><span></span> MORE WAYS TO GIVE <span></span></p>
<div class="give-grid give-grid--secondary" id="give-grid-secondary">
<article class="give-card" data-give="cashapp">
<div class="give-icon" aria-hidden="true">$</div>
<p class="give-tag">United States · Cashtag</p>
<h3>Cash App</h3>
<p>Send a gift directly through Cash App using the ministry cashtag.</p>
<p class="give-handle" data-handle hidden></p>
<a class="button ghost" href="contact.html" data-link="cashapp" data-label="Give with Cash App">Give with Cash App <span>↗</span></a>
</article>
<article class="give-card" data-give="paypal">
<div class="give-icon" aria-hidden="true">◉</div>
<p class="give-tag">International · PayPal</p>
<h3>PayPal</h3>
<p>Give internationally with PayPal — a simple and secure way to support the ministry from anywhere.</p>
<p class="give-handle" data-handle hidden></p>
<a class="button ghost" href="contact.html" data-link="paypal" data-label="Give with PayPal">Give with PayPal <span>↗</span></a>
</article>
</div>
<p class="give-note" id="give-note">Giving is voluntary and received with gratitude. <strong>Never send card details by email or WhatsApp</strong> — payments are handled entirely by Paystack, Cash App or PayPal.</p>

<div class="scripture-card">
<span class="mark" aria-hidden="true">“</span>
<div>
<blockquote>Each of you should give what you have decided in your heart to give, not reluctantly or under compulsion, for God loves a cheerful giver.</blockquote>
<small>2 Corinthians 9:7</small>
</div>
</div>

<div class="section-head center" style="margin-top:64px;margin-bottom:0">
<p class="eyebrow" style="justify-content:center"><span></span> OTHER WAYS TO PARTNER</p>
<h2 style="font-size:clamp(30px,3.4vw,42px)">Giving is more than <em>money.</em></h2>
<p>You can also support the ministry through prayer, by sharing these teachings with others, and by serving. Write to us if you would like to volunteer or discuss a partnership.</p>
<div class="button-row" style="justify-content:center;margin-top:24px"><a class="button" href="contact.html">Contact the ministry <span>↗</span></a><a class="button ghost" href="about.html">About the ministry <span>↗</span></a></div>
</div>
</div>
</section>
</main>
''' + footer()
write('giving.html', giving)

# --------------------------------------------------------------------------
# CONTACT
# --------------------------------------------------------------------------
contact = head('Contact', 'Contact Rev. Dr. Elizabeth Ofosu Ministries by email, WhatsApp or the secure contact form. Prayer requests are welcome.',
               'contact', extra='<script src="public/js/content.js" defer></script>\n') + header('contact') + f'''
<main id="main">
{page_banner('WE’D LOVE TO HEAR FROM YOU', 'Let’s stay <em>connected.</em>', 'Have a question, a prayer request, or a message for the ministry? We would love to hear from you.')}
<section class="section" style="padding-top:60px;background:var(--tint-light)">
<div class="wrap contact-grid">
<div class="contact-copy">
<p class="eyebrow"><span></span> REACH OUT</p>
<h2>A conversation <em>starts here.</em></h2>
<p>Write to us using the form, email the ministry directly, or send a message on WhatsApp. Every message is read privately by the ministry team.</p>
<div class="contact-methods">
<div class="contact-method">
<div class="method-icon" aria-hidden="true">✉</div>
<div><small>Email the ministry</small><a href="mailto:{EMAIL}">{EMAIL}</a><p>Opens your email app.</p></div>
</div>
<div class="contact-method">
<div class="method-icon whatsapp-icon" aria-hidden="true">{WHATSAPP_SVG}</div>
<div><small>Message on WhatsApp</small><a href="{WHATSAPP}" target="_blank" rel="noopener">+1 (267) 249-2295</a><p>Opens WhatsApp.</p></div>
</div>
<div class="contact-method">
<div class="method-icon" aria-hidden="true">❤</div>
<div><small>Prayer requests</small><span class="value">Send a prayer request through the form</span><p>Prayed for privately by the ministry.</p></div>
</div>
<div class="contact-method">
<div class="method-icon" aria-hidden="true">✦</div>
<div><small>Give &amp; partner</small><a href="giving.html">Support the ministry</a><p>Paystack, Cash App and PayPal.</p></div>
</div>
</div>
</div>
<div class="contact-form-card">
<p class="eyebrow"><span></span> SEND A MESSAGE</p>
<h2>Write to <em>the ministry.</em></h2>
<p>Fields marked * are required. Your message is sent securely to the ministry inbox.</p>
<form id="contact-form" novalidate>
<div class="form-row">
<div><label for="contact-name">Your name *</label><input id="contact-name" name="name" type="text" maxlength="120" autocomplete="name" required></div>
<div><label for="contact-email">Email address *</label><input id="contact-email" name="email" type="email" maxlength="254" autocomplete="email" required></div>
</div>
<label for="contact-subject">Subject <span class="opt">(optional)</span></label>
<input id="contact-subject" name="subject" type="text" maxlength="160" placeholder="Prayer request, question, invitation…">
<label for="contact-message">Your message *</label>
<textarea id="contact-message" name="message" minlength="10" maxlength="5000" required></textarea>
<div class="hp" aria-hidden="true"><label for="contact-website">Website</label><input id="contact-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
<button class="button" type="submit" id="contact-submit">Send message <span>↗</span></button>
<p class="form-feedback" id="contact-feedback" role="status" aria-live="polite"></p>
<p class="field-hint">We usually reply by email. Please do not send passwords or card details.</p>
</form>
</div>
</div>
</section>
<section class="section-tight">
<div class="wrap" style="text-align:center;max-width:760px">
<p class="eyebrow" style="justify-content:center"><span></span> A WORD FOR YOU</p>
<h2 style="font-size:clamp(28px,3.4vw,40px)">“The LORD is near to all who call on him.”</h2>
<p style="color:var(--muted);margin:8px 0 26px">PSALM 145:18</p>
<div class="button-row" style="justify-content:center"><a class="button" href="studies.html">Grow in the Word <span>↗</span></a><a class="button ghost" href="giving.html">Give &amp; partner <span>↗</span></a></div>
</div>
</section>
</main>
''' + footer()
write('contact.html', contact)

# --------------------------------------------------------------------------
# TEACHINGS LIBRARY
# --------------------------------------------------------------------------
teachings = head('Teachings', 'Biblical teachings and Christian studies by Rev. Dr. Elizabeth Ofosu.',
                 'teachings', extra='<script src="public/js/content.js" defer></script>') + header('teachings') + f'''
<main id="main">
{page_banner('TEACHINGS', 'The Word, <em>taught clearly.</em>', 'Biblical teachings, structured studies and reflections for personal growth and group study.')}
<section class="section">
<div class="wrap">
<div class="section-head center">
<p class="eyebrow"><span></span> TEACHINGS LIBRARY</p>
<h2>Teachings that <em>transform.</em></h2>
<p>Browse articles, Bible studies, and Christian teachings — each with a cover page, structured sections, and a downloadable PDF.</p>
</div>
<div class="library-bar" aria-label="Library controls">
<div class="filters" id="teaching-filters" role="group" aria-label="Filter by category">
<button class="filter active" type="button" data-category="all" aria-pressed="true">All</button>
<button class="filter" type="button" data-category="Theological Articles" aria-pressed="false">Theological</button>
<button class="filter" type="button" data-category="Biblical Teachings" aria-pressed="false">Biblical</button>
<button class="filter" type="button" data-category="Christian Living" aria-pressed="false">Christian Living</button>
<button class="filter" type="button" data-category="Prayer and Devotion" aria-pressed="false">Prayer</button>
</div>
<div class="search-wrap"><input id="teaching-search" type="search" placeholder="Search teachings…" aria-label="Search teachings"></div>
</div>
<p class="library-status" id="teaching-status">Loading teachings…</p>
<div id="teaching-list" class="article-grid" aria-live="polite"></div>
<p class="library-count" id="teaching-count" aria-live="polite"></p>
</div>
</section>
<section class="verse"><div class="wrap verse-inner"><span class="verse-cross" aria-hidden="true">✝</span><blockquote>“For the word of God is living and active...”</blockquote><p>HEBREWS 4:12</p></div></section>
</main>
''' + footer()
write('teachings.html', teachings)

print('\nAll pages generated.')
