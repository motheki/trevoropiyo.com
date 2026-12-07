import { navigate } from "astro:transitions/client";
import type { OrbitScene } from "./scene";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** Resolves once the element is close to the viewport, or never if aborted first. */
function nearViewport(element: Element, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        resolve();
      },
      { rootMargin: "300px" },
    );
    observer.observe(element);
    signal.addEventListener("abort", () => observer.disconnect());
  });
}

/**
 * Upgrades the static logo composition inside <orbit-hero> to the WebGL scene.
 * A custom element starts and stops with its place in the document, which is
 * what keeps it correct across Astro's client-side page transitions.
 */
class OrbitHeroElement extends HTMLElement {
  #teardown: AbortController | null = null;
  #scene: OrbitScene | null = null;
  #host: HTMLElement | null = null;

  connectedCallback() {
    this.#teardown = new AbortController();
    this.#start(this.#teardown.signal).catch((error: unknown) => {
      // The static composition stays in place, so a missing WebGL context is not fatal.
      console.warn("Orbit hero: keeping the static version.", error);
      this.#stop();
    });
  }

  disconnectedCallback() {
    this.#stop();
  }

  #stop() {
    this.#teardown?.abort();
    this.#teardown = null;
    this.#scene?.dispose();
    this.#scene = null;
    this.#host?.remove();
    this.#host = null;
    delete this.dataset.state;
  }

  async #start(signal: AbortSignal) {
    const stage = this.closest<HTMLElement>("[data-orbit-stage]");
    const slot = this.querySelector<HTMLElement>("[data-orbit-slot]");
    const center = this.querySelector<HTMLImageElement>("[data-orbit-center]");
    const images = [...this.querySelectorAll<HTMLImageElement>("[data-orbit-item]")];
    const links = [...this.querySelectorAll<HTMLAnchorElement>("[data-orbit-link]")];
    const tip = this.querySelector<HTMLElement>("[data-orbit-tip]");
    if (!stage || !slot || !center || images.length === 0) return;

    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection;
    if (connection?.saveData) return;

    await nearViewport(slot, signal);
    const [{ createOrbitScene }] = await Promise.all([
      import("./scene"),
      ...[center, ...images].map((image) => image.decode()),
    ]);
    if (signal.aborted) return;

    // The canvas sits behind the hero content and extends past the slot so glow can spill out.
    const host = document.createElement("div");
    host.className = "orbit-canvas";
    host.setAttribute("aria-hidden", "true");
    stage.prepend(host);
    this.#host = host;

    const place = () => {
      const stageRect = stage.getBoundingClientRect();
      const slotRect = slot.getBoundingClientRect();
      const bleedX = slotRect.width * 0.26;
      const bleedY = slotRect.height * 0.26;
      const left = Math.max(stageRect.left, slotRect.left - bleedX);
      const right = Math.min(stageRect.right, slotRect.right + bleedX);
      const top = Math.max(stageRect.top, slotRect.top - bleedY);
      const bottom = Math.min(stageRect.bottom, slotRect.bottom + bleedY);
      host.style.left = `${left - stageRect.left}px`;
      host.style.top = `${top - stageRect.top}px`;
      host.style.width = `${Math.max(0, right - left)}px`;
      host.style.height = `${Math.max(0, bottom - top)}px`;
    };
    place();

    const motion = window.matchMedia(REDUCED_MOTION);
    const scene = createOrbitScene({
      host,
      slot,
      events: stage,
      center,
      items: images.map((image) => ({
        id: image.dataset.orbitItem ?? "",
        image,
        background: image.dataset.background ?? "#000",
      })),
      reducedMotion: motion.matches,
      onHighlight: (id) => {
        const link = links.find((candidate) => candidate.dataset.orbitLink === id);
        for (const candidate of links) candidate.toggleAttribute("data-active", candidate === link);
        if (!tip) return;
        if (link) tip.textContent = link.dataset.orbitName ?? "";
        tip.toggleAttribute("data-visible", link !== undefined);
      },
      onSelect: (id) => {
        const link = links.find((candidate) => candidate.dataset.orbitLink === id);
        if (link) void navigate(link.href);
      },
      onTrack: (clientX, clientY) => {
        if (!tip) return;
        const origin = this.getBoundingClientRect();
        tip.style.transform = `translate(${clientX - origin.left}px, ${clientY - origin.top}px) translate(-50%, 0.6rem)`;
      },
      onReady: () => {
        host.toggleAttribute("data-live", true);
        stage.toggleAttribute("data-orbit-live", true);
        this.dataset.state = "live";
      },
    });
    this.#scene = scene;

    // The legend doubles as keyboard access: focusing a project highlights its satellite.
    for (const link of links) {
      const id = link.dataset.orbitLink ?? null;
      const on = () => scene.setHighlight(id);
      const off = () => scene.setHighlight(null);
      link.addEventListener("pointerenter", on, { signal });
      link.addEventListener("focus", on, { signal });
      link.addEventListener("pointerleave", off, { signal });
      link.addEventListener("blur", off, { signal });
    }

    const resize = new ResizeObserver(place);
    resize.observe(stage);
    resize.observe(slot);

    let onScreen = true;
    const updateActive = () => scene.setActive(onScreen && !document.hidden);
    const visibility = new IntersectionObserver((entries) => {
      onScreen = entries.some((entry) => entry.isIntersecting);
      updateActive();
    });
    visibility.observe(host);
    document.addEventListener("visibilitychange", updateActive, { signal });
    motion.addEventListener("change", () => scene.setReducedMotion(motion.matches), { signal });

    signal.addEventListener("abort", () => {
      resize.disconnect();
      visibility.disconnect();
      stage.removeAttribute("data-orbit-live");
    });
  }
}

if (!customElements.get("orbit-hero")) customElements.define("orbit-hero", OrbitHeroElement);
