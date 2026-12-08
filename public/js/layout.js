/**
 * ============================================================================
 * ALIF 2K26 — Shared Layout Engine (Navbar, Footer, Emblems & Published Customizer)
 * ============================================================================
 * Automatically injects the responsive Header/Navbar into #site-header
 * and the complete Footer into #site-footer on all public pages.
 */

(function (global) {
  "use strict";

  const NAV_LINKS = [
    { href: "index.html", label: "Home" },
    { href: "leaderboard.html", label: "Scoreboard" },
    { href: "programs.html", label: "Programs" },
    { href: "schedule.html", label: "Schedule" },
    { href: "results.html", label: "Results" },
    { href: "downloads.html", label: "Downloads" },
    { href: "gallery.html", label: "Gallery" },
  ];

  const FOOTER_LINKS = [
    ...NAV_LINKS,
    { href: "candidate-search.html", label: "Find Me" },
    { href: "login.html", label: "Staff & Portals" },
  ];

  function currentPageFile() {
    const p = (window.location.pathname || "").split("/").pop();
    return p && p.endsWith(".html") ? p : "index.html";
  }

  function crestSvg(size = 36) {
    const colors = ["#0038FF", "#FFD100", "#E6007E", "#FF5500", "#00A878", "#0055FF", "#FF1F8F", "#0D9488"];
    const petals = colors
      .map(
        (fill, idx) =>
          `<path d="M20 4.5 C22.5 9.2, 22.5 13.5, 20 16.4 C17.5 13.5, 17.5 9.2, 20 4.5 Z" fill="${fill}" transform="rotate(${idx * 45} 20 20)"/>`
      )
      .join("");
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="18.8" fill="#FFFFFF" stroke="rgba(0,56,255,0.18)" stroke-width="1.4"/>
        <g>${petals}</g>
        <circle cx="20" cy="20" r="5.4" fill="#FFFFFF" stroke="#0038FF" stroke-width="1.2"/>
        <circle cx="20" cy="20" r="2.3" fill="#E6007E"/>
      </svg>`;
  }

  function findMeRingSvg(size = 18) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2.5 A9.5 9.5 0 0 1 21.5 12" fill="none" stroke="#00A878" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M21.5 12 A9.5 9.5 0 0 1 12 21.5" fill="none" stroke="#0038FF" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M12 21.5 A9.5 9.5 0 0 1 2.5 12" fill="none" stroke="#E6007E" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M2.5 12 A9.5 9.5 0 0 1 12 2.5" fill="none" stroke="#FFD100" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="12" cy="12" r="2.8" fill="#FF5500"/>
      </svg>`;
  }

  function teamGeometricMarkSvg(index, color, size = 15) {
    const v = ((index % 4) + 4) % 4;
    if (v === 0) {
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,2 14.4,7.8 20.5,6.2 16.8,11.4 22,14.5 16,15.8 17.5,21.5 12,17.8 6.5,21.5 8,15.8 2,14.5 7.2,11.4 3.5,6.2 9.6,7.8" fill="${color}"/><circle cx="12" cy="12" r="2.4" fill="#FFFFFF"/></svg>`;
    }
    if (v === 1) {
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 L14.8 9.2 L22 12 L14.8 14.8 L12 22 L9.2 14.8 L2 12 L9.2 9.2 Z" fill="${color}"/><circle cx="12" cy="12" r="2.2" fill="#FFFFFF"/></svg>`;
    }
    if (v === 2) {
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,2.5 21,12 12,21.5 3,12" fill="${color}"/><polygon points="12,6.5 17,12 12,17.5 7,12" fill="#FFFFFF"/><circle cx="12" cy="12" r="2.1" fill="${color}"/></svg>`;
    }
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="${color}" stroke-width="2.5"/><circle cx="12" cy="12" r="3.2" fill="${color}"/></svg>`;
  }

  // --------------------------------------------------------------------------
  // 1. Inject Shared Responsive Header & Navbar
  // --------------------------------------------------------------------------
  function renderHeader() {
    const host = document.getElementById("site-header");
    if (!host) return;
    const activeFile = currentPageFile();

    const desktopLinksHtml = NAV_LINKS.map((link) => {
      const isActive = activeFile === link.href;
      return `<a href="${link.href}" class="nav-link-item${isActive ? " is-active" : ""}">${link.label}</a>`;
    }).join("");

    const mobileLinksHtml = NAV_LINKS.map((link) => {
      const isActive = activeFile === link.href;
      return `
        <a href="${link.href}" class="nav-mobile-link${isActive ? " is-active" : ""}">
          <span>${link.label}</span>
          ${isActive ? '<span style="width:8px;height:8px;border-radius:99px;background:#E6007E;"></span>' : '<span style="font-size:11px;color:#64748B;">→</span>'}
        </a>`;
    }).join("");

    host.innerHTML = `
      <header class="site-header-wrap print-hidden">
        <nav class="site-navbar fest-glass-nav" aria-label="Primary Navigation">
          <a href="index.html" class="nav-brand">
            ${crestSvg(36)}
            <div>
              <div class="nav-brand-title">ALIF 2K26</div>
              <div class="nav-brand-subtitle">Manhaj Art Fiesta</div>
            </div>
          </a>

          <div class="nav-links-desktop">${desktopLinksHtml}</div>

          <div class="nav-actions">
            <a href="candidate-search.html" class="nav-findme-btn" aria-label="Find Me Candidate Search">
              ${findMeRingSvg(17)}
              <span>Find Me</span>
            </a>
            <a href="results.html" class="nav-cta-btn" aria-label="Check Results">
              <span>Check Results</span>
            </a>
            <a href="login.html" class="nav-portal-link" title="Staff, Team, Judge & Candidate Portals">
              <span>Portal</span>
            </a>
            <button type="button" class="nav-mobile-toggle" id="alif-mobile-menu-btn" aria-label="Toggle Menu" aria-expanded="false">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
                <line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/>
              </svg>
            </button>
          </div>
        </nav>

        <div id="alif-mobile-drawer" class="nav-mobile-drawer fest-glass-nav">
          ${mobileLinksHtml}
          <div style="display:flex;gap:8px;padding-top:8px;border-top:1px solid rgba(15,23,42,0.08);">
            <a href="candidate-search.html" class="btn btn-outline" style="flex:1;">
              ${findMeRingSvg(15)} <span>Find Me</span>
            </a>
            <a href="results.html" class="btn btn-primary" style="flex:1;background:linear-gradient(135deg,#0038FF,#E6007E);">
              Check Results
            </a>
          </div>
          <a href="login.html" class="btn btn-soft" style="width:100%;">Staff &amp; Role Portals Login</a>
        </div>
      </header>
    `;

    const toggleBtn = document.getElementById("alif-mobile-menu-btn");
    const drawer = document.getElementById("alif-mobile-drawer");
    if (toggleBtn && drawer) {
      toggleBtn.addEventListener("click", () => {
        const open = drawer.classList.toggle("is-open");
        toggleBtn.setAttribute("aria-expanded", String(open));
      });
    }
  }

  // --------------------------------------------------------------------------
  // 2. Inject Shared Responsive Footer (ALWAYS Visible)
  // --------------------------------------------------------------------------
  function renderFooter() {
    const host = document.getElementById("site-footer");
    if (!host) return;
    const cfg = global.AlifConfig || {
      institution: { name: "Al Manhajul Hidaya Da'wa Campus" },
      festival: {
        description:
          "Manhaj Art Fiesta — the annual arts and literary confluence of Al Manhajul Hidaya Da'wa Campus, celebrating eloquence, calligraphy, creative arts, and stage excellence.",
      },
      contact: {
        address: "Al Manhajul Hidaya, Nediyiruppu, Malappuram DT, Kerala, India – 673638",
        phone: "+91 9895580156",
        email: "manhajulhidayacm@gmail.com",
        mapsUrl: "https://maps.google.com/?q=Al+Manhajul+Hidaya+Nediyiruppu+Malappuram+Kerala+673638",
        whatsapp: "https://wa.me/919895580156",
      },
    };

    const quickLinksHtml = FOOTER_LINKS.map(
      (l) => `<a href="${l.href}" class="footer-chip-link">${l.label}</a>`
    ).join("");

    const dotsHtml = ["#0038FF", "#FFD100", "#E6007E", "#FF5500", "#00A878"]
      .map((c) => `<span class="team-dot" style="background:${c};"></span>`)
      .join("");

    host.innerHTML = `
      <footer class="site-footer-wrap print-hidden">
        <div class="site-footer-card fest-glass-footer">
          <div class="footer-rainbow-strip"></div>
          <div class="footer-inner">
            <div class="footer-grid">
              <!-- Column 1: Brand & Organizer -->
              <div style="display:flex;flex-direction:column;gap:12px;">
                <div style="display:flex;align-items:center;gap:12px;">
                  ${crestSvg(42)}
                  <div>
                    <div style="font-size:19px;font-weight:900;color:#0038FF;letter-spacing:-0.02em;">
                      Alif 2k26 — Manhaj Art Fiesta
                    </div>
                    <span class="badge-pill" style="background:#FFD100;color:#0038FF;margin-top:4px;">
                      20 – 22 Dec 2026 • Official Edition
                    </span>
                  </div>
                </div>

                <p style="margin:0;font-size:13.5px;line-height:1.65;color:#475569;">
                  ${cfg.festival.description}
                </p>

                <div style="border-radius:16px;border:1px solid rgba(0,168,120,0.22);background:rgba(0,168,120,0.08);padding:10px 14px;">
                  <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.16em;color:#0D9488;">
                    Organized By
                  </div>
                  <div style="font-size:13px;font-weight:800;color:#0F172A;margin-top:2px;">
                    ${cfg.institution.name}
                  </div>
                </div>
              </div>

              <!-- Column 2: Quick Platform Links -->
              <div style="display:flex;flex-direction:column;gap:12px;">
                <div style="font-size:11.5px;font-weight:900;text-transform:uppercase;letter-spacing:0.16em;color:#0038FF;">
                  Explore Platform
                </div>
                <div class="footer-quick-links">
                  ${quickLinksHtml}
                </div>
              </div>

              <!-- Column 3: Campus Venue & Connect -->
              <div style="display:flex;flex-direction:column;gap:12px;">
                <div style="font-size:11.5px;font-weight:900;text-transform:uppercase;letter-spacing:0.16em;color:#E6007E;">
                  Campus Venue &amp; Connect
                </div>
                <div style="font-size:12.5px;line-height:1.6;color:#334155;font-weight:600;">
                  <div>${cfg.contact.address}</div>
                  <div style="color:#0F172A;font-weight:800;margin-top:4px;">${cfg.contact.phone}</div>
                  <div style="color:#475569;">${cfg.contact.email}</div>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:10px;">
                  <a href="${cfg.contact.whatsapp}" target="_blank" rel="noopener" class="footer-social-btn" style="background:#00A878;" aria-label="WhatsApp" title="WhatsApp">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
                  </a>
                  <a href="mailto:${cfg.contact.email}" class="footer-social-btn" style="background:#0038FF;" aria-label="Email" title="Email">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                  </a>
                  <a href="tel:${cfg.contact.phone}" class="footer-social-btn" style="background:#FF5500;" aria-label="Call Phone" title="Phone">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                  </a>
                  <a href="${cfg.contact.mapsUrl}" target="_blank" rel="noopener" class="footer-social-btn" style="background:#E6007E;" aria-label="Campus Location Map" title="Google Maps">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                  </a>
                </div>
              </div>
            </div>

            <div class="footer-bottom-bar">
              <div style="font-size:12px;font-weight:700;color:#475569;">
                © 2026 Alif 2k26 • ${cfg.institution.name}
              </div>
              <button type="button" class="back-to-top-btn" id="alif-back-to-top-btn">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>
                <span>Back to top</span>
                <span class="team-dots-row">${dotsHtml}</span>
              </button>
            </div>
          </div>
        </div>
      </footer>
    `;

    const backTopBtn = document.getElementById("alif-back-to-top-btn");
    if (backTopBtn) {
      backTopBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  }

  // --------------------------------------------------------------------------
  // 3. Render Published Custom Visual Editor Sections (Responsive % Coordinates)
  // --------------------------------------------------------------------------
  function renderArtboardHtml(artboard) {
    if (!artboard || !Array.isArray(artboard.elements)) return "";
    const isMobile = window.innerWidth < 768;
    const minH = isMobile ? 420 : 520;
    const bgStyle = artboard.background?.color ? `background:${artboard.background.color};` : "background:rgba(255,255,255,0.9);";

    const elementsHtml = [...artboard.elements]
      .filter((el) => !el.hidden)
      .sort((a, b) => (a.z || 1) - (b.z || 1))
      .map((el) => {
        const pct = el.pct || {
          x: (el.x / (artboard.width || 1280)) * 100,
          y: (el.y / (artboard.height || 620)) * 100,
          w: (el.w / (artboard.width || 1280)) * 100,
          h: (el.h / (artboard.height || 620)) * 100,
        };
        const p = el.props || {};
        const common = `
          position:absolute;
          left:${pct.x}%;
          top:${pct.y}%;
          width:${pct.w}%;
          height:${pct.h}%;
          z-index:${el.z || 1};
          opacity:${el.opacity ?? 1};
          transform:rotate(${el.rotation || 0}deg);
          display:flex;
          align-items:center;
          justify-content:center;
          box-sizing:border-box;
        `;

        if (el.kind === "text") {
          const text = global.AlifAPI.escapeHtml(p.text || "");
          const color = p.color || "#0F172A";
          const fontSize = p.fontSize ? `clamp(12px, ${(Number(p.fontSize) / 12).toFixed(2)}vw, ${p.fontSize}px)` : "18px";
          const bg = p.bgColor ? `background:${p.bgColor};border-radius:${p.borderRadius || 12}px;padding:6px 12px;` : "";
          const inner = `<div style="width:100%;text-align:${p.align || "center"};color:${color};font-size:${fontSize};font-weight:${p.fontWeight || 700};${bg}">${text}</div>`;
          return p.href
            ? `<a href="${global.AlifAPI.escapeHtml(p.href)}" style="${common}">${inner}</a>`
            : `<div style="${common}">${inner}</div>`;
        }

        if (el.kind === "image") {
          const src = global.AlifAPI.siteEditorApi.getAssetPublicUrl(p.src || p.path || "");
          if (!src) return "";
          return `<div style="${common}overflow:hidden;border-radius:${p.borderRadius || 14}px;"><img src="${global.AlifAPI.escapeHtml(src)}" alt="${global.AlifAPI.escapeHtml(el.name || "Image")}" style="width:100%;height:100%;object-fit:${p.fit || "cover"};"/></div>`;
        }

        if (el.kind === "shape") {
          const fill = p.fill || "#0038FF";
          const radius = p.shape === "circle" ? "9999px" : `${p.borderRadius ?? 16}px`;
          return `<div style="${common}background:${fill};border-radius:${radius};"></div>`;
        }

        return "";
      })
      .join("");

    return `<section class="custom-site-canvas fest-glass-section" style="padding:0;min-height:${minH}px;${bgStyle}">${elementsHtml}</section>`;
  }

  async function renderPublishedSiteCustomizations(slug, targetElementId = "custom-published-sections") {
    const host = document.getElementById(targetElementId);
    if (!host || !global.AlifAPI) return;
    try {
      const doc = await global.AlifAPI.getPublicSitePage(slug);
      if (!doc || !Array.isArray(doc.sections)) return;
      const customSections = doc.sections.filter((s) => s.visible && s.kind === "artboard" && s.artboards);
      if (!customSections.length) return;
      const isMobile = window.innerWidth < 768;
      host.innerHTML = customSections
        .map((s) => renderArtboardHtml(isMobile ? s.artboards.mobile : s.artboards.desktop || s.artboards.mobile))
        .join("");
    } catch {
      // Ignore if no published custom page exists
    }
  }

  // --------------------------------------------------------------------------
  // 4. Toast Notification Helper
  // --------------------------------------------------------------------------
  function showToast(message, type = "info") {
    let el = document.getElementById("alif-global-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "alif-global-toast";
      el.style.cssText =
        "position:fixed;bottom:22px;right:22px;z-index:3500;padding:11px 18px;border-radius:16px;font-size:13px;font-weight:800;color:#fff;box-shadow:0 12px 30px rgba(0,0,0,0.22);transition:opacity 200ms ease;";
      document.body.appendChild(el);
    }
    el.style.background = type === "error" ? "#E11D48" : type === "success" ? "#00A878" : "#0038FF";
    el.textContent = message;
    el.style.opacity = "1";
    clearTimeout(el._timer);
    el._timer = setTimeout(() => {
      el.style.opacity = "0";
    }, 3200);
  }

  // Auto-run on DOMContentLoaded for any public page with #site-header / #site-footer
  document.addEventListener("DOMContentLoaded", () => {
    renderHeader();
    renderFooter();
  });

  global.AlifLayout = {
    renderHeader,
    renderFooter,
    crestSvg,
    findMeRingSvg,
    teamGeometricMarkSvg,
    renderPublishedSiteCustomizations,
    showToast,
  };
})(window);
