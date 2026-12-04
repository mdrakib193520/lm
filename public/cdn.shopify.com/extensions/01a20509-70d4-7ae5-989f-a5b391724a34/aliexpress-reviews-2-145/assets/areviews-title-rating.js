(function () {
        "use strict";

        // Keep the same block when placement changes DOM order or the asset runs
        // again. Choosing the first node on every run could hide both copies.
        function selectTitleAnchor() {
            var all = document.querySelectorAll('.areviews_header_stars');
            var anchor = window.__areviewsTitleRatingAnchor;
            if (!anchor || !document.documentElement.contains(anchor)) anchor = all[0] || null;
            window.__areviewsTitleRatingAnchor = anchor;
            for (var i = 0; i < all.length; i++) {
                if (all[i] !== anchor) {
                    all[i].style.display = 'none';
                } else if (anchor.getAttribute('data-areviews-hidden') !== '1'
                    && !anchor.classList.contains('areviews_header_stars--hidden')) {
                    anchor.style.removeProperty('display');
                }
            }
            return anchor;
        }
        selectTitleAnchor();

        // ------------------------------------------------------------------
        // Rating dedupe. Two renders of the product-title rating can land on
        // the page at once: this block (and the fresh areviews_app.js) render or
        // rebuild it INSIDE <div class="areviews_header_stars">, while an OLD
        // cached areviews_app.js on the same shop inserts a second
        // .areviews_main_header_container as a sibling just BELOW it (and, in
        // some older versions, ABOVE it — right after the product title).
        //
        // Strategy: keep the container that lives INSIDE .areviews_header_stars —
        // the canonical, styled one this block controls — and remove every other
        // .areviews_main_header_container, wherever the old code placed it (below
        // or above). Pinning the keeper this way (instead of "keep the first in
        // the DOM") is what makes the below-AND-above cases both safe. When there
        // is no .areviews_header_stars on the page at all, fall back to the first.
        //
        // The hidden rating inside the reviews section (#az_reviews) — the copy we
        // render there on purpose so the app can read the numbers without a second
        // AJAX call — is a DATA SOURCE, not a visible duplicate, so it (and any
        // .Products_reviews source markup) is always excluded.
        // ------------------------------------------------------------------
        function dedupeTitleRating() {
            var az = document.getElementById('az_reviews');

            var containers = document.querySelectorAll('.areviews_main_header_container');
            var visible = [];
            for (var i = 0; i < containers.length; i++) {
                if (az && az.contains(containers[i])) continue;
                if (containers[i].closest && containers[i].closest('.Products_reviews')) continue;
                visible.push(containers[i]);
            }

            // Use the same keeper even after the app block has been moved.
            var headerStars = selectTitleAnchor();
            var keeper = null;
            if (headerStars) {
                for (var k = 0; k < visible.length; k++) {
                    if (headerStars.contains(visible[k])) { keeper = visible[k]; break; }
                }
            }
            if (!keeper) keeper = visible[0];

            for (var j = 0; j < visible.length; j++) {
                var node = visible[j];
                if (!keeper || node === keeper) continue;
                // Never remove the keeper's own wrapper/ancestor or a child of it.
                if (node.contains(keeper) || keeper.contains(node)) continue;
                // Take an old <a href="#"> wrapper along with the duplicate.
                var wrapper = node.closest ? node.closest('a[href="#"]') : null;
                if (wrapper && !wrapper.contains(keeper)) node = wrapper;
                if (node.parentNode) node.parentNode.removeChild(node);
            }
        }

        // Register once even when this block is placed on the page multiple
        // times (each instance runs its own copy of this script). Old code
        // injects its duplicate only after its AJAX finishes, so watch the DOM.
        if (!window.__areviewsRatingDedupe) {
            window.__areviewsRatingDedupe = true;
            if (window.MutationObserver) {
                new MutationObserver(dedupeTitleRating).observe(document.body || document.documentElement, { childList: true, subtree: true });
            }
            dedupeTitleRating();
        }
    })();

(function () {
        "use strict";

        function qs(selector, root) {
            return (root || document).querySelector(selector);
        }

        function injectProductRatingFallback() {
            var anchor = window.__areviewsTitleRatingAnchor || qs(".areviews_header_stars");

            if (!anchor) return;

            var hasMetafieldRating = anchor.getAttribute("data-areviews-has-metafield") === "1";
            var hasDesignMetafield = anchor.getAttribute("data-areviews-has-design-metafield") === "1";
            var showTopTitleRating = anchor.getAttribute("data-areviews-show-top-title-rating") === "1";
            var hasRatingBreakdown = anchor.getAttribute("data-areviews-has-rating-breakdown") === "1";
            var needsHoverFallback = showTopTitleRating && !hasRatingBreakdown;

            if (hasMetafieldRating && hasDesignMetafield && anchor.innerHTML.trim() !== "") {
                // A missing hover breakdown must not replace the selected title design.
                // The app also fills this tooltip when its reviews response arrives later.
                if (needsHoverFallback) {
                    var source = qs(".Products_reviews .areviewstooltiptext");
                    var host = anchor.querySelector(".arv-seg-r");
                    if (source && host && !host.querySelector(".areviewstooltiptext")) {
                        host.appendChild(source.cloneNode(true));
                        host.classList.add("areviewstooltip");
                        anchor.setAttribute("data-areviews-has-rating-breakdown", "1");
                    }
                }
                return;
            }

            var productRatingEl = qs(".Products_reviews");
            if (!productRatingEl) return;

            var productRatingHtml = productRatingEl.innerHTML || "";
            if (!productRatingHtml.trim()) return;

            var html =
                '<div style="text-decoration: none!important;" class="areviews_main_header_container areviews_from_app">' +
                productRatingHtml +
                "</div>";

            anchor.innerHTML = html;

            var average = productRatingEl.getAttribute("data-areviews-average");
            var count = productRatingEl.getAttribute("data-areviews-count");
            var separator = productRatingEl.getAttribute("data-areviews-decimal-separator");
            if (average !== null) anchor.setAttribute("data-areviews-average", average);
            if (count !== null) anchor.setAttribute("data-areviews-count", count);
            if (separator !== null) anchor.setAttribute("data-areviews-decimal-separator", separator);
            anchor.setAttribute("data-areviews-render-source", "app");
        }

        injectProductRatingFallback();
    })();

(function () {
        "use strict";

        function startRatingAnimation() {
            // Global guard: when the block is placed on the page more than once,
            // every instance ships its own copy of this script but only the first
            // (visible) anchor may animate — never start a second count-up loop.
            if (window.__areviewsRatingAnimStarted) return;
            var anchor = window.__areviewsTitleRatingAnchor;
            if (!anchor || !anchor.classList.contains('areviews_rating_animate')) return;
            window.__areviewsRatingAnimStarted = true;

            var ratingEl = anchor.querySelector(".areviews_rating_text");
            var countEl = anchor.querySelector(".AreviewsTotalNumber");
            var targetRating = parseFloat(anchor.getAttribute("data-areviews-average")) || 0;
            var targetCount = parseInt(anchor.getAttribute("data-areviews-count"), 10) || 0;
            var decimalSeparator = anchor.getAttribute("data-areviews-decimal-separator") === "," ? "," : ".";
            function formatRating(value) {
                return value.toFixed(1).replace(".", decimalSeparator);
            }
            // Custom (dynamic) titles show the plain average ("4.7"); only the
            // classic fixed layout appends " / 5".
            var ratingSuffix = anchor.getAttribute("data-areviews-custom-title") === "1" ? "" : " / 5";
            var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            var canAnimateNumbers = !reduceMotion && window.requestAnimationFrame && targetCount > 0;

            // Zero the numbers before the badge slides in so the count-up starts clean.
            if (canAnimateNumbers) {
                if (ratingEl) ratingEl.textContent = formatRating(0) + ratingSuffix;
                if (countEl) countEl.textContent = "0";
            }

            var duration = 1400;
            var startTime = null;

            // Thousands separators, matching the server-rendered markup and the
            // app's number_format() (5424 -> "5,424"), so the count-up ends on
            // exactly the same text Liquid rendered.
            function formatCount(n) {
                return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
            }

            function easeOut(t) {
                return 1 - Math.pow(1 - t, 3);
            }

            function frame(ts) {
                if (!startTime) startTime = ts;
                var progress = Math.min((ts - startTime) / duration, 1);
                var eased = easeOut(progress);

                if (ratingEl) ratingEl.textContent = formatRating(eased * targetRating) + ratingSuffix;
                if (countEl) countEl.textContent = formatCount(Math.floor(eased * targetCount));

                if (progress < 1) {
                    window.requestAnimationFrame(frame);
                } else {
                    if (ratingEl) ratingEl.textContent = formatRating(targetRating) + ratingSuffix;
                    if (countEl) countEl.textContent = formatCount(targetCount);
                }
            }

            function reveal() {
                anchor.classList.add("areviews_rating_visible");
                if (canAnimateNumbers) window.requestAnimationFrame(frame);
            }

            // Double rAF: commit the hidden initial state, then reveal on the very
            // next frame — no artificial delay before the animation starts.
            if (window.requestAnimationFrame) {
                window.requestAnimationFrame(function () {
                    window.requestAnimationFrame(reveal);
                });
            } else {
                setTimeout(reveal, 16);
            }
        }

        // The deferred asset runs after the block markup is parsed.
        startRatingAnimation();
    })();

(function () {
        "use strict";

        // Global guard: the block can be placed on the page more than once —
        // only the first copy of this snippet runs.
        if (window.__areviewsTooltipPortal) return;
        window.__areviewsTooltipPortal = true;

        var OPEN_CLASS = "areviews_tooltip_open";
        var ABOVE_CLASS = "areviews_tooltip_above";
        var portal = null;
        var currentHost = null;
        var hideTimer = null;

        function ensurePortal() {
            if (portal && portal.parentNode) return portal;
            portal = document.createElement("div");
            portal.className = "areviews_tooltip_portal areviewstooltip";
            portal.addEventListener("mouseenter", cancelHide);
            portal.addEventListener("mouseleave", scheduleHide);
            (document.body || document.documentElement).appendChild(portal);
            return portal;
        }

        function cancelHide() {
            if (hideTimer) {
                clearTimeout(hideTimer);
                hideTimer = null;
            }
        }

        // Grace delay so the pointer can travel from the stars into the
        // tooltip (they are separate DOM branches once portaled).
        function scheduleHide() {
            cancelHide();
            hideTimer = setTimeout(closeTooltip, 200);
        }

        function closeTooltip() {
            cancelHide();
            if (portal) portal.classList.remove(OPEN_CLASS);
            currentHost = null;
        }

        function positionPortal(host) {
            if (!portal) return;
            // Theme re-rendered the product info (variant change) — bail out.
            if (!document.documentElement.contains(host)) {
                closeTooltip();
                return;
            }

            var rect = host.getBoundingClientRect();
            var vw = window.innerWidth || document.documentElement.clientWidth;
            var vh = window.innerHeight || document.documentElement.clientHeight;
            var pw = portal.offsetWidth;
            var ph = portal.offsetHeight;

            var left = Math.round(rect.left + rect.width / 2 - pw / 2);
            left = Math.max(8, Math.min(left, vw - pw - 8));

            var top = Math.round(rect.bottom + 10);
            var above = false;
            if (top + ph > vh - 8 && rect.top - ph - 10 >= 8) {
                top = Math.round(rect.top - ph - 10);
                above = true;
            }

            var arrowX = Math.round(rect.left + rect.width / 2 - left);
            arrowX = Math.max(14, Math.min(arrowX, pw - 14));

            portal.style.top = top + "px";
            portal.style.left = left + "px";
            portal.style.setProperty("--areviews-arrow-x", arrowX + "px");
            portal.classList.toggle(ABOVE_CLASS, above);
        }

        function openTooltip(host) {
            cancelHide();
            if (currentHost === host && portal && portal.classList.contains(OPEN_CLASS)) {
                positionPortal(host);
                return;
            }

            // The tip may already live in the portal from a previous hover of
            // the same host — host.__areviewsTipNode remembers it.
            var tip = host.__areviewsTipNode && portal && portal.contains(host.__areviewsTipNode)
                ? host.__areviewsTipNode
                : host.querySelector(".areviewstooltiptext");
            if (!tip) return;

            var p = ensurePortal();
            if (tip.parentNode !== p) {
                while (p.firstChild) p.removeChild(p.firstChild);
                p.appendChild(tip);
            }
            host.__areviewsTipNode = tip;
            currentHost = host;
            p.classList.add(OPEN_CLASS);
            positionPortal(host);
            positionPortal(host); // second pass once the final size is known
        }

        document.addEventListener("mouseover", function (e) {
            if (!e.target || !e.target.closest) return;
            // Hovering the portal itself keeps it open (checked FIRST — the
            // portal carries the areviewstooltip class too).
            if (portal && portal.contains(e.target)) {
                cancelHide();
                return;
            }
            var host = e.target.closest(".areviewstooltip");
            if (host) {
                openTooltip(host);
                return;
            }
            if (currentHost) scheduleHide();
        }, true);

        // Pointer left the window entirely.
        document.addEventListener("mouseout", function (e) {
            if (!e.relatedTarget && currentHost) scheduleHide();
        }, true);

        // Capture-phase scroll so scrollable theme containers reposition the
        // tooltip too, not just the window.
        window.addEventListener("scroll", function () {
            if (currentHost) positionPortal(currentHost);
        }, true);

        window.addEventListener("resize", function () {
            if (currentHost) positionPortal(currentHost);
        });
    })();
