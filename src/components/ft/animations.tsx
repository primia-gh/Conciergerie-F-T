"use client";

import { useEffect, useRef } from "react";

const moinsDeMouvement = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Nombre qui « compte » de zéro à sa valeur quand il entre à l'écran. Le
 * serveur écrit la vraie valeur : sans JavaScript, ou si le visiteur a demandé
 * moins d'animations, elle reste simplement affichée.
 */
export function Compteur({ valeur, className }: { valeur: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window) || moinsDeMouvement()) return;
    let image = 0;
    const observateur = new IntersectionObserver(
      ([entree]) => {
        if (!entree.isIntersecting) return;
        observateur.disconnect();
        const debut = performance.now();
        const duree = 1400;
        const pas = (maintenant: number) => {
          const t = Math.min(1, (maintenant - debut) / duree);
          el.textContent = String(Math.round(valeur * (1 - Math.pow(1 - t, 3))));
          if (t < 1) image = requestAnimationFrame(pas);
        };
        image = requestAnimationFrame(pas);
      },
      { threshold: 0.6 },
    );
    observateur.observe(el);
    return () => {
      observateur.disconnect();
      cancelAnimationFrame(image);
      el.textContent = String(valeur);
    };
  }, [valeur]);

  return (
    <span ref={ref} className={className}>
      {valeur}
    </span>
  );
}

/**
 * Liste dont les cartes (`.ft-carte`) s'éclairent sous le pointeur : on ne
 * fait que transmettre la position de la souris au CSS (voir globals.css).
 */
export function Projecteur({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <ul
      className={className}
      onPointerMove={(e) => {
        const carte = (e.target as HTMLElement).closest<HTMLElement>(".ft-carte");
        if (!carte) return;
        const cadre = carte.getBoundingClientRect();
        carte.style.setProperty("--px", `${e.clientX - cadre.left}px`);
        carte.style.setProperty("--py", `${e.clientY - cadre.top}px`);
      }}
    >
      {children}
    </ul>
  );
}
