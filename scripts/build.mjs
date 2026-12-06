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
