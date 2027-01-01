// =====================================================================
// PAGES — the clues you find: notes to read and pictures to look at
// =====================================================================
// The game waits while a page is open. The paper button next to the ?
// opens the pages you already have.

const $ = (id) => document.getElementById(id);

export function createPages(signal, onClose, isMirror) {
  $("pagePicture").style.transform = isMirror ? "scaleX(-1)" : ""; // pictures match a backwards room
  const pages = { all: [], found: [], isOpen: false };
  let showing = 0;

  pages.begin = (texts) => { pages.all = texts; pages.found = []; refresh(); };
  const refresh = () => { $("pagesButton").hidden = !pages.found.length; $("pagesButton").lastElementChild.textContent = pages.found.length; };
  function show(i) {
    showing = Math.max(0, Math.min(pages.found.length - 1, i));
    const page = pages.found[showing];
    // A clue is either a note (text) or a picture (a canvas).
    $("pageText").textContent = page.text ?? ""; $("pageText").hidden = !page.text;
    $("pagePicture").replaceChildren(...(page.picture ? [page.picture] : [])); $("pagePicture").hidden = !page.picture;
    $("pageNext").textContent = page.next ?? ""; $("pageNext").hidden = !page.next;
    $("pageCount").textContent = `${pages.found.length} of ${pages.all.length} clues`;
    $("pageBack").disabled = showing === 0; $("pageForward").disabled = showing === pages.found.length - 1;
    $("pageBack").style.visibility = $("pageForward").style.visibility = pages.found.length > 1 ? "" : "hidden";
  }
  // Pick a page up. They stay in the order they were written.
  pages.find = (number) => {
    const page = pages.all[number];
    if (!pages.found.includes(page)) { pages.found.push(page); pages.found.sort((a, b) => pages.all.indexOf(a) - pages.all.indexOf(b)); refresh(); }
    pages.open(pages.found.indexOf(page)); $("pageClose").textContent = "Keep it";
  };
  pages.open = (i = pages.found.length - 1) => { if (!pages.found.length) return; pages.isOpen = true; $("pageClose").textContent = "Done"; show(i); $("page").hidden = false; };
  pages.close = () => { if (!pages.isOpen) return; pages.isOpen = false; $("page").hidden = true; onClose(); };
  $("pageBack").addEventListener("click", () => show(showing - 1), { signal });
  $("pageForward").addEventListener("click", () => show(showing + 1), { signal });
  $("pageClose").addEventListener("click", pages.close, { signal });
  $("page").hidden = true; refresh();
  return pages;
}

