// Regenerates the editable blocks of the site from the files in content/.
// Runs on Netlify before each deploy (see netlify.toml). No dependencies.
import { readFileSync, writeFileSync } from "node:fs";

const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const url = (p = "") => {
  p = String(p).trim();
  if (/^https?:\/\//.test(p)) return p;
  return p.replace(/^\/+/, ""); // pages use relative paths like assets/files/x.pdf
};

function replaceBlock(file, name, html) {
  const src = readFileSync(file, "utf8");
  const start = `<!-- ${name}:START -->`;
  const end = `<!-- ${name}:END -->`;
  const i = src.indexOf(start);
  const j = src.indexOf(end);
  if (i < 0 || j < i) throw new Error(`Markers ${name} not found in ${file}`);
  const out = src.slice(0, i + start.length) + "\n" + html + "\n" + src.slice(j);
  if (out !== src) writeFileSync(file, out);
  console.log(`${file}: ${name} regenerated`);
}

// ---- Publicații (listă compactă) ----
const pub = JSON.parse(readFileSync("content/publicatii.json", "utf8"));
const anPub = (t) => (String(t).match(/\b(19|20)\d{2}\b/g) || []).pop() || "";
const pubItems = (pub.articole || []).map((a, i) => {
  const btn = a.pdf
    ? `<div class="mbr-section-btn"><a class="btn btn-info display-7" href="${esc(url(a.pdf))}" target="_blank">${esc(a.buton || "Citește")}</a></div>`
    : "";
  return `      <article class="pub-item" id="articol-${i + 1}">
        <div class="pub-an mbr-fonts-style display-7">${esc(anPub(a.sursa))}</div>
        <div class="pub-text">
          <h2 class="pub-titlu mbr-fonts-style display-7">${esc(a.titlu)}</h2>
          <p class="pub-sursa mbr-fonts-style display-7">${esc(a.sursa)}</p>
        </div>
        ${btn}
      </article>`;
});
replaceBlock("publicatii.html", "PUBLICATII", `<section data-bs-version="5.1" class="lista-publicatii" id="publicatii">
  <div class="container">
    <div class="pub-head"><h1>${esc(pub.titlu_pagina || "Publicații și articole")}</h1></div>
${pubItems.join("\n")}
  </div>
</section>`);

// ---- Video pages (documentare, călătorii) ----
const ytId = (u = "") => {
  u = String(u).trim();
  const m = u.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{6,})/);
  return m ? m[1] : u;
};
const para = (t = "") =>
  esc(String(t).trim()).replace(/\r/g, "").replace(/\*([^*\n]+)\*/g, "<em>$1</em>").replace(/\n/g, "<br>");

function videoSection({ cls, id, heading, titleHtml, titleSize, desc, video, col, link, linkText }) {
  const btn = link
    ? `\n                    <div class="mbr-section-btn mb-4"><a class="btn btn-info-outline display-7" href="${esc(link)}" target="_blank">${esc(linkText || "Află mai multe ->")}</a></div>`
    : "";
  const head = heading
    ? `
                <h4 class="mbr-section-maintitle mbr-fonts-style mb-0 display-2">
                    <strong>${esc(heading)}</strong><br><strong><br></strong></h4>`
    : "";
  return `<section data-bs-version="5.1" class="video05 ${cls}" id="${id}">
    <div class="container-fluid">
        <div class="row justify-content-center">
          <div class="col-12">
            <div class="title-wrapper mb-5">${head}
            </div>
          </div>
            <div class="col-12 col-md">
                <div class="text-wrapper">
                    <h2 class="mb-4 mbr-fonts-style mbr-section-title display-${titleSize}">${titleHtml}</h2>
                    <p class="mbr-text mb-4 mbr-fonts-style display-7">${para(desc)}</p>${btn}
                </div>
            </div>
            <div class="col-12 col-md-${col} video-block">
                <div class="mbr-figure"><iframe class="mbr-embedded-video" src="https://www.youtube.com/embed/${esc(ytId(video))}?rel=0&amp;showinfo=0&amp;autoplay=0&amp;loop=0" width="1280" height="720" frameborder="0" allowfullscreen></iframe></div>
            </div>
        </div>
    </div>
</section>`;
}

// Documentare: categories, each with its films. Styles are picked by position
// (they reuse the original Mobirise section styles).
const doc = JSON.parse(readFileSync("content/documentare.json", "utf8"));
const docOut = [];
let n = 0;
(doc.categorii || []).forEach((cat, ci) => {
  (cat.filme || []).forEach((f, fi) => {
    let cls;
    if (fi === 0) cls = ci === 0 ? "cid-uPjWCVqj9N" : "cid-uPk8MoasbW"; // white, with category heading
    else cls = fi % 2 ? "cid-uPk60fu5QK" : "cid-uPk3Mgev0z";             // grey / white
    const title = `<strong>${esc(f.titlu)}</strong>` + (f.subtitlu ? `<br><strong>${esc(f.subtitlu)}</strong>` : "");
    docOut.push(videoSection({ cls, id: `film-${++n}`, heading: fi === 0 ? cat.nume : "", titleHtml: title, titleSize: 7, desc: f.descriere, video: f.youtube, col: 6, link: f.link }));
  });
});
replaceBlock("documentare.html", "DOCUMENTARE", docOut.join("\n\n"));

// Călătorii: alternating white / grey (mirrored) sections
const cal = JSON.parse(readFileSync("content/calatorii.json", "utf8"));
const calOut = (cal.videoclipuri || []).map((v, i) =>
  videoSection({ cls: i % 2 ? "cid-uR5MQ63zTO" : "cid-uR5ME3xLHB", id: `calatorie-${i + 1}`, heading: "", titleHtml: `<strong>${esc(v.titlu)}</strong>`, titleSize: 2, desc: v.descriere, video: v.youtube, col: 7, link: v.link })
);
replaceBlock("calatorii.html", "CALATORII", calOut.join("\n\n"));

// ---- Acasă (home page) ----
const rich = (t = "") =>
  esc(String(t).trim()).replace(/\r/g, "")
    .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*\n]+)\*/g, "<em>$1</em>")
    .replace(/\n/g, "<br>");
const home = JSON.parse(readFileSync("content/acasa.json", "utf8"));
replaceBlock("index.html", "ACASA_COPERTA", `    <div class="image-block m-auto">
        <img src="${esc(url(home.imagine_coperta))}" alt="${esc(home.titlu || "Dragoș Marinescu")}">
        <div class="hero-text">
            <h1>${esc(home.titlu || "")}</h1>
            ${home.subtitlu ? `<p>${esc(home.subtitlu)}</p>` : ""}
        </div>
    </div>`);
const tags = esc(home.hashtaguri || "");
const ticker = `<div class="item display-1" data-linewords="${tags}" data-direction="-1" data-speed="0.01">${tags}</div>`;
replaceBlock("index.html", "ACASA_HASHTAGURI", `  <div class="container-fluid">
      <div class="loop-container">
        ${ticker}
        ${ticker}
      </div>
  </div>`);
const pages = ["documentare.html", "publicatii.html", "calatorii.html"];
const cardsHtml = (home.carduri || []).map((c, i) => `      <div class="item features-without-image col-12 col-lg-4">
        <div class="item-wrapper">
          <div class="img-wrapper">
            <img src="${esc(url(c.imagine))}" alt="${esc(c.rand1 + " " + c.rand2)}">
          </div>
          <div class="card-box align-center">
            <p class="mbr-text mbr-fonts-style mb-4 display-7"><br><strong>${esc(c.rand1)}</strong><br><strong>${esc(c.rand2)}</strong></p>
            <div class="mbr-section-btn mt-3"><a class="btn btn-info display-7" href="${esc(c.pagina || pages[i] || "#")}">${esc(c.buton || "Descoperă")}</a></div>
          </div>
        </div>
      </div>`).join("\n");
replaceBlock("index.html", "ACASA_CARDURI", `  <div class="container-fluid">
    <div class="row justify-content-center">
      <div class="col-12 content-head">
      </div>
    </div>
    <div class="row">
${cardsHtml}
    </div>
  </div>`);
replaceBlock("index.html", "ACASA_PREZENTARE", `    <div class="container-fluid">
        <div class="row ">
            <div class="col-12 col-lg-6">
                <div class="image-wrapper mb-4">
                    <img class="w-100" src="${esc(url(home.imagine_prezentare))}" alt="Dragoș Marinescu">
                </div>
            </div>
            <div class="col-12 col-lg">
                <p class="mbr-side-description mbr-fonts-style mb-0 align-center display-7">${rich(home.prezentare)}</p>
            </div>
        </div>
    </div>`);
replaceBlock("index.html", "ACASA_CONTACT", `<strong>${esc(home.titlu_contact || "Scrie-mi un mesaj")}</strong><br><strong><br></strong>`);

// ---- Footer year on every page ----
const year = new Date().getFullYear();
for (const f of ["index.html", "publicatii.html", "documentare.html", "calatorii.html", "pastiladecultura.html"]) {
  const src = readFileSync(f, "utf8");
  const out = src.replace(/© Copyright \d{4}/g, `© Copyright ${year}`);
  if (out !== src) writeFileSync(f, out);
}

// ---- SEO: titluri, descrieri, previzualizări, date structurate, sitemap ----
const seo = JSON.parse(readFileSync("content/seo.json", "utf8"));
const SITE = "https://dragos.ing";
const abs = (p = "") => (/^https?:\/\//.test(p) ? p : SITE + "/" + String(p).replace(/^\/+/, ""));
const pageUrl = (f) => (f === "index.html" ? SITE + "/" : SITE + "/" + f.replace(/\.html$/, ""));
const plain = (t = "") => String(t).replace(/\*\*?([^*]+)\*\*?/g, "$1");
const person = {
  "@type": "Person",
  "@id": SITE + "/#dragos",
  name: seo.nume,
  jobTitle: seo.functie,
  url: SITE + "/",
  image: abs(seo.imagine),
  worksFor: { "@type": "Organization", name: seo.institutie, url: seo.institutie_url },
  address: { "@type": "PostalAddress", addressLocality: seo.oras, addressCountry: "RO" },
  ...(seo.profiluri?.length ? { sameAs: seo.profiluri } : {}),
};
const pubYear = (t) => (String(t).match(/\b(19|20)\d{2}\b/g) || []).pop();
const videoLd = (v) => ({
  "@type": "VideoObject",
  name: [v.titlu, v.subtitlu].filter(Boolean).join(" "),
  description: plain(v.descriere).slice(0, 500),
  thumbnailUrl: `https://i.ytimg.com/vi/${ytId(v.youtube)}/hqdefault.jpg`,
  embedUrl: `https://www.youtube.com/embed/${ytId(v.youtube)}`,
  contentUrl: `https://www.youtube.com/watch?v=${ytId(v.youtube)}`,
  creator: { "@id": SITE + "/#dragos" },
});
const extraLd = {
  "index.html": [{ "@type": "WebSite", name: seo.nume, url: SITE + "/", inLanguage: "ro" }],
  "publicatii.html": (pub.articole || []).map((a) => ({
    "@type": "ScholarlyArticle",
    headline: a.titlu,
    description: a.sursa,
    author: { "@id": SITE + "/#dragos" },
    ...(pubYear(a.sursa) ? { datePublished: pubYear(a.sursa) } : {}),
    ...(a.pdf ? { url: abs(a.pdf), encodingFormat: "application/pdf" } : {}),
  })),
  "documentare.html": (doc.categorii || []).flatMap((c) => (c.filme || []).map(videoLd)),
  "calatorii.html": (cal.videoclipuri || []).map(videoLd),
};
const sitemap = [];
for (const p of seo.pagini || []) {
  const u = pageUrl(p.fisier);
  const img = abs(seo.imagine);
  const ld = { "@context": "https://schema.org", "@graph": [person, ...(extraLd[p.fisier] || [])] };
  const head = `<title>${esc(p.titlu)}</title>
  <meta name="description" content="${esc(p.descriere)}">
  <link rel="canonical" href="${u}">${p.ascunsa ? '\n  <meta name="robots" content="noindex">' : ""}
  <meta property="og:type" content="website">
  <meta property="og:locale" content="ro_RO">
  <meta property="og:site_name" content="${esc(seo.nume)}">
  <meta property="og:title" content="${esc(p.titlu)}">
  <meta property="og:description" content="${esc(p.descriere)}">
  <meta property="og:url" content="${u}">
  <meta property="og:image" content="${img}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`;
  replaceBlock(p.fisier, "SEO", head);
  if (!p.ascunsa) sitemap.push(`  <url><loc>${u}</loc></url>`);
}
writeFileSync("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.join("\n")}
</urlset>
`);
writeFileSync("robots.txt", `User-agent: *
Disallow: /admin/

Sitemap: ${SITE}/sitemap.xml
`);
