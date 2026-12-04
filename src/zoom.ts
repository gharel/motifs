// Zoom et déplacement d’un SVG au doigt, à la souris et au clavier (viewBox modifié).

interface Etat {
  x: number;
  y: number;
  l: number;
  h: number;
}

export function zoomable(conteneur: HTMLElement, svg: SVGSVGElement): { reinitialiser(): void; zoomer(k: number): void } {
  const [x0, y0, l0, h0] = (svg.getAttribute("viewBox") ?? "0 0 100 100").split(/[\s,]+/).map(Number);
  const depart: Etat = { x: x0, y: y0, l: l0, h: h0 };
  let e: Etat = { ...depart };
  const appliquer = () => svg.setAttribute("viewBox", `${e.x} ${e.y} ${e.l} ${e.h}`);
  // Échelle écran → repère du dessin, en tenant compte du « meet ».
  const echelle = () => {
    const r = svg.getBoundingClientRect();
    return Math.max(e.l / r.width, e.h / r.height);
  };
  const zoomer = (k: number, cx?: number, cy?: number) => {
    const nl = Math.min(depart.l * 1.5, Math.max(depart.l / 12, e.l / k));
    const f = nl / e.l;
    const px = cx ?? e.x + e.l / 2, py = cy ?? e.y + e.h / 2;
    e = { x: px - (px - e.x) * f, y: py - (py - e.y) * f, l: e.l * f, h: e.h * f };
    appliquer();
  };
  const versDessin = (clientX: number, clientY: number): [number, number] => {
    const r = svg.getBoundingClientRect();
    const s = echelle();
    const cx = e.x + e.l / 2 + (clientX - (r.left + r.width / 2)) * s;
    const cy = e.y + e.h / 2 + (clientY - (r.top + r.height / 2)) * s;
    return [cx, cy];
  };

  const pointeurs = new Map<number, { x: number; y: number }>();
  let distance = 0;
  conteneur.addEventListener("pointerdown", (ev) => {
    if ((ev.target as Element).closest("button")) return;
    conteneur.setPointerCapture(ev.pointerId);
    pointeurs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (pointeurs.size === 2) {
      const [a, b] = [...pointeurs.values()];
      distance = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });
  conteneur.addEventListener("pointermove", (ev) => {
    const avant = pointeurs.get(ev.pointerId);
    if (!avant) return;
    if (pointeurs.size === 1) {
      const s = echelle();
      e = { ...e, x: e.x - (ev.clientX - avant.x) * s, y: e.y - (ev.clientY - avant.y) * s };
      appliquer();
    }
    pointeurs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (pointeurs.size === 2) {
      const [a, b] = [...pointeurs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (distance > 0) {
        const [cx, cy] = versDessin((a.x + b.x) / 2, (a.y + b.y) / 2);
        zoomer(d / distance, cx, cy);
      }
      distance = d;
    }
  });
  const fin = (ev: PointerEvent) => {
    pointeurs.delete(ev.pointerId);
    distance = 0;
  };
  conteneur.addEventListener("pointerup", fin);
  conteneur.addEventListener("pointercancel", fin);
  conteneur.addEventListener(
    "wheel",
    (ev) => {
      ev.preventDefault();
      const [cx, cy] = versDessin(ev.clientX, ev.clientY);
      zoomer(ev.deltaY < 0 ? 1.15 : 1 / 1.15, cx, cy);
    },
    { passive: false },
  );
  conteneur.addEventListener("dblclick", () => reinitialiser());
  const reinitialiser = () => {
    e = { ...depart };
    appliquer();
  };
  return { reinitialiser, zoomer: (k: number) => zoomer(k) };
}
