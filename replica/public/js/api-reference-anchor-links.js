(() => {
  const CONTAINER_SELECTOR = "[data-api-anchor-links]";
  const MAIN_FRAME_SELECTOR = ".page > main, .page > .main-frame, .page";
  const DEFAULT_SCROLL_OFFSET = 28;
  const DEFAULT_SCROLL_BEHAVIOR = "instant";
  const TRUE_VALUES = new Set(["true", "1", "yes", "on"]);

  function parseBoolean(value) {
    if (typeof value !== "string") return false;
    return TRUE_VALUES.has(value.trim().toLowerCase());
  }

  function normalizeHash(value) {
    return decodeURIComponent((value ?? "").replace(/^#/, "")).trim();
  }

  function getContainerOptions(container) {
    const offsetValue = Number.parseInt(
      container.dataset.apiAnchorOffset ?? "",
      10
    );
    const offset = Number.isFinite(offsetValue)
      ? Math.max(0, offsetValue)
      : DEFAULT_SCROLL_OFFSET;

    const behaviorCandidate =
      container.dataset.apiAnchorBehavior?.trim().toLowerCase() ?? "";
    const behavior =
      behaviorCandidate === "smooth" ? "smooth" : DEFAULT_SCROLL_BEHAVIOR;

    return {
      copyOnClick: parseBoolean(container.dataset.apiAnchorCopy),
      offset,
      behavior,
    };
  }

  async function copyTextToClipboard(value) {
    if (
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === "function"
    ) {
      await navigator.clipboard.writeText(value);
      return;
    }

    const input = document.createElement("textarea");
    input.value = value;
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.append(input);
    input.focus();
    input.select();
    document.execCommand("copy");
    input.remove();
  }

  function resolveSectionId(link) {
    const byDataAttribute =
      link.dataset.apiAnchorId ?? link.dataset.streamingAnchorId;
    if (typeof byDataAttribute === "string" && byDataAttribute.trim()) {
      return byDataAttribute.trim();
    }

    const byHrefHash = normalizeHash(link.hash);
    if (byHrefHash) return byHrefHash;

    const rawHref = link.getAttribute("href");
    if (!rawHref) return "";
    return normalizeHash(rawHref);
  }

  function isScrollableElement(element) {
    if (!(element instanceof HTMLElement)) return false;

    const style = window.getComputedStyle(element);
    const overflowY = style.overflowY;
    const allowsScroll =
      overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay";

    return allowsScroll && element.scrollHeight > element.clientHeight + 1;
  }

  function getScrollContainer() {
    const candidates = document.querySelectorAll(MAIN_FRAME_SELECTOR);
    for (const candidate of candidates) {
      if (isScrollableElement(candidate)) {
        return candidate;
      }
    }

    return null;
  }

  function getPageHeaderOffset() {
    const header = document.getElementById("header");
    if (header instanceof HTMLElement) {
      return header.getBoundingClientRect().height;
    }

    const navHeight = Number.parseFloat(
      window
        .getComputedStyle(document.documentElement)
        .getPropertyValue("--sl-nav-height")
    );

    return Number.isFinite(navHeight) ? navHeight : 0;
  }

  function scrollToSection({ sectionId, offset, behavior }) {
    const section = document.getElementById(sectionId);
    if (!(section instanceof HTMLElement)) {
      return false;
    }

    const mainFrame = getScrollContainer();
    if (mainFrame instanceof HTMLElement) {
      const targetTop =
        section.getBoundingClientRect().top -
        mainFrame.getBoundingClientRect().top +
        mainFrame.scrollTop -
        offset;

      mainFrame.scrollTo({
        top: Math.max(0, targetTop),
        behavior,
      });
      return true;
    }

    const targetTop =
      section.getBoundingClientRect().top +
      window.scrollY -
      getPageHeaderOffset() -
      offset;
    window.scrollTo({
      top: Math.max(0, targetTop),
      behavior,
    });
    return true;
  }

  function isPlainLeftClick(event) {
    return (
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey
    );
  }

  function wireApiReferenceAnchorLinks() {
    if (window.__apiReferenceAnchorLinksWired) return;
    window.__apiReferenceAnchorLinksWired = true;

    document.addEventListener(
      "click",
      (event) => {
        if (event.defaultPrevented || !isPlainLeftClick(event)) {
          return;
        }

        const target = event.target;
        if (!(target instanceof Element)) return;

        const link = target.closest(
          "a.sl-anchor-link, a[data-streaming-anchor-link], a[data-api-anchor-link]"
        );
        if (!(link instanceof HTMLAnchorElement)) return;

        const container = link.closest(CONTAINER_SELECTOR);
        if (!(container instanceof HTMLElement)) return;

        const sectionId = resolveSectionId(link);
        if (!sectionId) return;

        const options = getContainerOptions(container);
        const didScroll = scrollToSection({
          sectionId,
          offset: options.offset,
          behavior: options.behavior,
        });
        if (!didScroll) return;

        event.preventDefault();
        window.history.replaceState(
          window.history.state,
          "",
          `#${encodeURIComponent(sectionId)}`
        );

        if (options.copyOnClick) {
          const url = new URL(window.location.href);
          url.hash = sectionId;
          void copyTextToClipboard(url.toString());
        }

        if (document.activeElement === link) {
          link.blur();
        }
      },
      true
    );
  }

  wireApiReferenceAnchorLinks();
  document.addEventListener("DOMContentLoaded", wireApiReferenceAnchorLinks);
  document.addEventListener("astro:page-load", wireApiReferenceAnchorLinks);
})();
