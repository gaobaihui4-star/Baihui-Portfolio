// Images accept either .jpg or .png: when the extension written in HTML
// is missing, try the other one. Cards hide themselves if neither exists;
// the avatar falls back to a "BG" placeholder.
document.addEventListener("DOMContentLoaded", function () {
    const CANDIDATES = ["jpg", "png"];
    const AVATAR_PLACEHOLDER = "data:image/svg+xml;utf8," + encodeURIComponent(
        "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'>" +
        "<rect fill='#ccc' width='100' height='100'/>" +
        "<text x='50' y='58' font-size='40' text-anchor='middle' fill='#888'>BG</text>" +
        "</svg>"
    );

    function useNextFormat(img, onGiveUp) {
        const src = img.getAttribute("src") || "";
        const match = src.match(/^(.*)\.(jpg|jpeg|png)$/i);

        // Anything without a jpg/png extension (e.g. the placeholder itself)
        // is considered final, otherwise the error handler would loop forever.
        if (!match) {
            if (src.indexOf("data:") !== 0) { onGiveUp(); }
            return;
        }

        const base = match[1];
        const tried = (img.dataset.tried || "").split(",").filter(Boolean);
        const current = match[2].toLowerCase();
        if (tried.indexOf(current) === -1) { tried.push(current); }

        const next = CANDIDATES.filter(function (ext) {
            return tried.indexOf(ext) === -1;
        })[0];

        if (!next) { onGiveUp(); return; }

        tried.push(next);
        img.dataset.tried = tried.join(",");
        img.setAttribute("src", base + "." + next);
    }

    document.querySelectorAll(".card-thumb img").forEach(function (img) {
        img.addEventListener("error", function () {
            useNextFormat(img, function () { img.style.display = "none"; });
        });
    });

    // Artworks wall: images are shown directly, no album step.
    // Justified rows: every row fills the full width, so there are no gaps
    // and no cropping. featured: true gives a piece a row of its own.
    const ARTWORKS = [
        { src: "assets/oc1.jpg", title: "Character Design 1", tag: "OC Design" },
        { src: "assets/oc2.jpg", title: "Character Design 2", tag: "OC Design" },
        { src: "assets/oc3.png", title: "Character Design 3", tag: "OC Design", breakAfter: true },
        { src: "assets/logo1.jpg", title: "Logo Design 1", tag: "Logo Design" },
        { src: "assets/logo2.jpg", title: "Logo Design 2", tag: "Logo Design" },
        { src: "assets/logo3.jpg", title: "Logo Design 3", tag: "Logo Design" },
        { src: "assets/ill1.jpg", title: "Illustration 1", tag: "Illustration", badge: "Commission", featured: true },
        { src: "assets/ill2.jpg", title: "Illustration 2", tag: "Illustration", badge: "Commission" },
        { src: "assets/ill3.jpg", title: "Illustration 3", tag: "Illustration", badge: "Commission", featured: true },
        { src: "assets/ill4.jpg", title: "Illustration 4", tag: "Illustration", badge: "Commission" },
        { src: "assets/ill5.jpg", title: "Illustration 5", tag: "Illustration", badge: "Commission", featured: true },
        { src: "assets/ill6.png", title: "Illustration 6", tag: "Illustration", badge: "Commission" }
    ];
    window.ARTWORKS = ARTWORKS;

    const masonry = document.getElementById("masonry");

    if (masonry) {
        let pending = ARTWORKS.length;

        // Group pieces into rows whose images share one height, then let
        // flex-grow distribute the width by aspect ratio: no gaps, no cropping.
        function layout() {
            const width = masonry.clientWidth;
            const gap = width < 560 ? 12 : 22;
            const target = width < 560 ? 230 : width < 900 ? 270 : 310;
            const rows = [];
            let row = [];
            let ratioSum = 0;

            ARTWORKS.forEach(function (art) {
                if (art.hidden) { return; }
                if (art.featured) {
                    if (row.length) { rows.push(row); row = []; ratioSum = 0; }
                    rows.push([art]);
                    return;
                }
                row.push(art);
                ratioSum += art.ratio;
                const rowHeight = (width - gap * (row.length - 1)) / ratioSum;
                // breakAfter keeps a set of pieces on their own row so they
                // are not shrunk to make room for the next piece
                if (art.breakAfter || rowHeight <= target) {
                    rows.push(row);
                    row = [];
                    ratioSum = 0;
                }
            });
            if (row.length) { rows.push(row); }

            masonry.innerHTML = "";
            rows.forEach(function (rowArts) {
                const rowEl = document.createElement("div");
                rowEl.className = "art-row";
                rowArts.forEach(function (art) {
                    art.el.style.setProperty("--ratio", art.ratio);
                    rowEl.appendChild(art.el);
                });
                masonry.appendChild(rowEl);
            });

            // Tiles are created after the reveal observer was registered
            ARTWORKS.forEach(function (art) {
                if (art.hidden || !art.el) { return; }
                if (window.__revealObserver) {
                    window.__revealObserver.observe(art.el);
                } else {
                    art.el.classList.add("is-visible");
                }
            });
        }

        ARTWORKS.forEach(function (art, i) {
            const item = document.createElement("div");
            item.className = "masonry-item reveal" + (art.featured ? " featured" : "");
            item.style.setProperty("--reveal-delay", (i * 60) + "ms");
            item.dataset.index = i;
            art.el = item;
            art.ratio = 1.5;

            const img = document.createElement("img");
            img.alt = art.title;
            let settled = false;

            function done() {
                if (settled) { return; }
                settled = true;
                if (--pending === 0) { layout(); }
            }

            img.addEventListener("load", function () {
                art.ratio = img.naturalWidth / img.naturalHeight;
                done();
            });
            img.addEventListener("error", function () {
                useNextFormat(img, function () { art.hidden = true; done(); });
            });
            img.src = art.src;

            const info = document.createElement("div");
            info.className = "masonry-info";

            const text = document.createElement("div");
            text.className = "masonry-text";
            text.innerHTML =
                '<span class="masonry-name">' + art.title + "</span>" +
                '<span class="masonry-tag">' + art.tag + "</span>";
            info.appendChild(text);

            if (art.badge) {
                const badge = document.createElement("span");
                badge.className = "masonry-badge";
                badge.textContent = art.badge;
                info.appendChild(badge);
            }

            item.appendChild(img);
            item.appendChild(info);
        });

        let resizeTimer;
        window.addEventListener("resize", function () {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(layout, 150);
        });
    }

    const avatar = document.querySelector(".avatar img");
    if (avatar) {
        avatar.addEventListener("error", function () {
            useNextFormat(avatar, function () {
                avatar.setAttribute("src", AVATAR_PLACEHOLDER);
            });
        });
    }
});

// Lightbox for the Art Works wall: click any image to enlarge it,
// use the arrows / keyboard / backdrop to browse and close.
document.addEventListener("DOMContentLoaded", function () {
    const lightbox = document.getElementById("lightbox");
    if (!lightbox) { return; }

    const lbImg = lightbox.querySelector("img");
    const lbCaption = lightbox.querySelector(".lightbox-caption");
    const items = window.ARTWORKS || [];
    let current = 0;

    function show(index) {
        if (!items.length) { return; }
        current = (index + items.length) % items.length;
        const art = items[current];
        lbImg.src = art.src;
        lbImg.alt = art.title;
        lbCaption.textContent = art.title + "  ·  " + (current + 1) + " / " + items.length;
        lightbox.classList.add("open");
        lightbox.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
    }

    function close() {
        lightbox.classList.remove("open");
        lightbox.setAttribute("aria-hidden", "true");
        lbImg.removeAttribute("src");
        document.body.style.overflow = "";
    }

    // Delegate: tiles are (re)built by the justified layout after images load
    const wall = document.getElementById("masonry");
    if (wall) {
        wall.addEventListener("click", function (e) {
            const item = e.target.closest(".masonry-item");
            if (item) { show(Number(item.dataset.index)); }
        });
    }

    lightbox.querySelector(".lightbox-close").addEventListener("click", close);
    lightbox.querySelector(".lightbox-prev").addEventListener("click", function (e) { e.stopPropagation(); show(current - 1); });
    lightbox.querySelector(".lightbox-next").addEventListener("click", function (e) { e.stopPropagation(); show(current + 1); });

    lightbox.addEventListener("click", function (e) {
        if (e.target === lightbox) { close(); }
    });

    document.addEventListener("keydown", function (e) {
        if (!lightbox.classList.contains("open")) { return; }
        if (e.key === "Escape") { close(); }
        else if (e.key === "ArrowLeft") { show(current - 1); }
        else if (e.key === "ArrowRight") { show(current + 1); }
    });
});

// Scroll reveal: fade/slide elements in as they enter the viewport
document.addEventListener("DOMContentLoaded", function () {
    const reveals = document.querySelectorAll(".reveal");
    if (!reveals.length) { return; }

    // Stagger game cards so they appear one after another
    document.querySelectorAll(".cards").forEach(function (grid) {
        Array.prototype.forEach.call(grid.children, function (child, i) {
            child.style.setProperty("--reveal-delay", (i * 70) + "ms");
        });
    });

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || !("IntersectionObserver" in window)) {
        reveals.forEach(function (el) { el.classList.add("is-visible"); });
        return;
    }

    const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    reveals.forEach(function (el) { observer.observe(el); });
    // The artwork wall is built after images load, so expose the observer
    window.__revealObserver = observer;
});

// Game card YouTube video: click the overlay to expand, click again to collapse
document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".card-video-btn").forEach(function (btn) {
        const videoId = (btn.dataset.video || "").trim();

        // No video configured yet: hide the play overlay
        if (!videoId) {
            btn.style.display = "none";
            return;
        }

        const card = btn.closest(".card");
        const panel = card.querySelector(".card-video");

        btn.addEventListener("click", function () {
            if (panel.classList.contains("is-open")) {
                closeCardVideo(panel);
                return;
            }

            // Only one video plays at a time
            document.querySelectorAll(".card-video.is-open").forEach(function (open) {
                closeCardVideo(open);
            });

            panel.innerHTML =
                '<div class="card-video-frame">' +
                '<iframe src="https://www.youtube-nocookie.com/embed/' + videoId +
                '?autoplay=1&rel=0" title="Game video" ' +
                'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" ' +
                'allowfullscreen></iframe>' +
                "</div>";
            panel.classList.add("is-open");

            btn.classList.add("is-playing");
            btn.querySelector(".card-video-label").textContent = "Close video";
            btn.querySelector(".play-icon").textContent = "\u00D7";
        });
    });

    function closeCardVideo(panel) {
        panel.classList.remove("is-open");
        panel.innerHTML = "";

        const btn = panel.closest(".card").querySelector(".card-video-btn");
        if (!btn) { return; }
        btn.classList.remove("is-playing");
        btn.querySelector(".card-video-label").textContent = "Watch video";
        btn.querySelector(".play-icon").textContent = "\u25B6";
    }
});

// Page details: reading progress, compact nav, active section link, back to top
document.addEventListener("DOMContentLoaded", function () {
    const progress = document.querySelector(".scroll-progress");
    const nav = document.querySelector(".topnav");
    const toTop = document.querySelector(".to-top");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const sections = Array.prototype.slice
        .call(document.querySelectorAll(".nav-links a"))
        .map(function (link) {
            return { link: link, el: document.querySelector(link.getAttribute("href")) };
        })
        .filter(function (item) { return item.el; });

    let ticking = false;

    function update() {
        const y = window.scrollY || window.pageYOffset;
        const max = document.documentElement.scrollHeight - window.innerHeight;

        if (progress) {
            const ratio = max > 0 ? Math.min(y / max, 1) : 0;
            progress.style.transform = "scaleX(" + ratio + ")";
        }
        if (nav) { nav.classList.toggle("is-compact", y > 90); }
        if (toTop) { toTop.classList.toggle("is-visible", y > 600); }

        // Highlight the section whose heading passed under the nav
        let active = -1;
        sections.forEach(function (item, i) {
            if (item.el.getBoundingClientRect().top <= 150) { active = i; }
        });
        sections.forEach(function (item, i) {
            item.link.classList.toggle("is-active", i === active);
        });

        ticking = false;
    }

    function onScroll() {
        if (ticking) { return; }
        ticking = true;
        window.requestAnimationFrame(update);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();

    if (toTop) {
        toTop.addEventListener("click", function () {
            window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
        });
    }
});

