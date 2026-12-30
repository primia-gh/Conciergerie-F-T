// Démonstration : ce script remplace, dans chaque écran capturé, ce que le vrai site fait avec son serveur.
// Rien n'est enregistré nulle part.
(function () {
  var RUBRIQUES = {
    "Séjours": [["Calendrier", "calendrier"], ["Ménages et équipe", "menages"], ["Messages aux voyageurs", "messages"]],
    "Logements": [["Logements et fiches", "logements"], ["Incidents", "incidents"], ["Stocks", "stocks"]],
    "Gestion": [["Pilotage", "pilotage"], ["Facturation", "facturation"]],
    "Assistant": [],
  };

  function aller(page, ancre) {
    parent.postMessage({ proto: "aller", page: page, ancre: ancre || "" }, "*");
  }

  var bulle;
  function dire(texte) {
    if (!bulle) {
      bulle = document.createElement("div");
      bulle.setAttribute("role", "status");
      bulle.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9999;max-width:90vw;padding:12px 18px;border-radius:12px;background:#f6f3ee;color:#101613;font:500 14px/1.4 system-ui,sans-serif;box-shadow:0 20px 40px -10px rgba(0,0,0,.6);transition:opacity .3s";
      document.body.appendChild(bulle);
    }
    bulle.textContent = texte;
    bulle.style.opacity = "1";
    clearTimeout(dire.minuterie);
    dire.minuterie = setTimeout(function () { bulle.style.opacity = "0"; }, 2600);
  }

  var menu;
  function fermerMenu() { if (menu) { menu.remove(); menu = null; } }
  function ouvrirMenu(bouton, liens) {
    fermerMenu();
    var r = bouton.getBoundingClientRect();
    menu = document.createElement("div");
    menu.style.cssText = "position:fixed;z-index:9998;top:" + (r.bottom + 6) + "px;left:" + r.left + "px;min-width:220px;padding:4px;border-radius:10px;border:1px solid #26332c;background:#17221d;box-shadow:0 20px 40px -10px rgba(0,0,0,.6)";
    if (liens.length === 0) {
      var vide = document.createElement("p");
      vide.textContent = "Écrans de l'assistant : non inclus dans la démonstration.";
      vide.style.cssText = "margin:0;padding:10px 12px;color:#b4bbb5;font:14px/1.4 system-ui,sans-serif;max-width:240px";
      menu.appendChild(vide);
    }
    liens.forEach(function (l) {
      var a = document.createElement("a");
      a.href = "#";
      a.textContent = l[0];
      a.dataset.protoPage = l[1];
      a.style.cssText = "display:flex;align-items:center;min-height:44px;padding:0 12px;border-radius:6px;color:#f6f3ee;font:14px system-ui,sans-serif;text-decoration:none";
      a.onmouseenter = function () { a.style.background = "#121b17"; };
      a.onmouseleave = function () { a.style.background = ""; };
      menu.appendChild(a);
    });
    document.body.appendChild(menu);
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest("a");
    if (a) {
      var href = a.getAttribute("href") || "";
      if (a.dataset.protoPage) { e.preventDefault(); fermerMenu(); aller(a.dataset.protoPage, a.dataset.protoAncre); }
      else if (href.charAt(0) === "#" && href.length > 1) { /* ancre de la page : comportement normal */ }
      else { e.preventDefault(); dire(/^(https?:|mailto:|tel:)/.test(href) ? "Lien extérieur : désactivé dans la démonstration." : "Cet écran n'est pas dans la démonstration."); }
      return;
    }
    var b = e.target.closest("button");
    if (!b) { fermerMenu(); return; }
    var nom = b.textContent.trim();
    if (RUBRIQUES[nom]) { e.preventDefault(); if (menu) fermerMenu(); else ouvrirMenu(b, RUBRIQUES[nom]); return; }
    fermerMenu();
    if (b.type === "submit" || b.closest("form")) return; // géré par « submit »
    if (nom === "Menu") { dire("Pour changer d'écran, utilisez la liste en haut de la démonstration."); return; }
    dire("Démonstration : cette action n'enregistre rien.");
  }, true);

  document.addEventListener("submit", function (e) {
    e.preventDefault();
    dire("Démonstration : le formulaire n'enregistre rien.");
  }, true);

  // Apparition des blocs au défilement, comme sur le vrai site.
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var observateur = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("est-visible"); observateur.unobserve(x.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    document.querySelectorAll(".apparition").forEach(function (el) { observateur.observe(el); });
  } else {
    document.documentElement.classList.remove("apparition-active");
  }

  // Arrivée sur une section précise (« /#estimation »).
  addEventListener("message", function (e) {
    if (e.data && e.data.proto === "ancre" && e.data.ancre) {
      var cible = document.getElementById(e.data.ancre);
      if (cible) cible.scrollIntoView();
    }
  });
})();
