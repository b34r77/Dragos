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

// ---- Publicații ----
const pub = JSON.parse(readFileSync("content/publicatii.json", "utf8"));
const cards = (pub.articole || []).map((a, i) => {
  // first card sits under the menu and needs the larger top padding
  const cls = i === 0 ? "cid-vdLsKQKGmn" : "cid-uPlMFwAzaP";
  const btn = a.pdf
    ? `\n\t\t\t\t\t\t<div class="mbr-section-btn mt-4"><a class="btn btn-lg btn-info display-7" href="${esc(url(a.pdf))}" target="_blank">${esc(a.buton || "Citește")}</a></div>`
    : "";
  return `<section data-bs-version="5.1" class="start article6 ${cls}" id="articol-${i + 1}">
	<div class="container">
		<div class="row justify-content-center">
			<div class="card col-md-12 col-lg-12">
				<div class="card-wrapper">
					<div class="card-box align-left">
						<h4 class="card-title mbr-fonts-style display-7"><strong>${esc(a.titlu)}</strong></h4>
						<p class="mbr-text mbr-fonts-style mt-4 display-7">${esc(a.sursa)}</p>${btn}
					</div>
				</div>
			</div>
		</div>
	</div>
</section>`;
});
replaceBlock("publicatii.html", "PUBLICATII", cards.join("\n\n"));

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
