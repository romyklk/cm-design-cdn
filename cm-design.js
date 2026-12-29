/**
 * @version 1.1.0
 * @license MIT
 */

; (function () {
    'use strict';

    const savedTheme = localStorage.getItem('cm-theme');
    if (savedTheme) {
        document.documentElement.setAttribute('data-theme', savedTheme);
        _syncThemeIcon(savedTheme === 'dark');
    }

    /**
     * Toggle aria-expanded on a button element.
     * @param {Element|null} btn
     * @param {boolean} state  true = expanded / open
     */
    function _setExpanded(btn, state) {
        if (btn) btn.setAttribute('aria-expanded', state ? 'true' : 'false');
    }

    /**
     * Sync the moon/sun icon inside a theme-toggle button.
     * @param {boolean} isDark  true when the current theme is dark
     * @param {Element} [btn]   the toggle button (searches DOM if omitted)
     */
    function _syncThemeIcon(isDark, btn) {
        const toggle = btn || document.querySelector('[data-cm="theme-toggle"]');
        if (!toggle) return;
        const icon = toggle.querySelector('i');
        if (icon) {
            icon.className = isDark ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
        }
        const label = isDark ? 'Activer le thème clair' : 'Activer le thème sombre';
        toggle.setAttribute('aria-label', label);
        toggle.setAttribute('title', label);
    }

    /**
     * Trap Tab / Shift+Tab focus within a container element.
     * Attaches a single keydown listener on the container.
     * @param {Element} container
     */
    function _trapFocus(container) {
        const FOCUSABLE = [
            'a[href]',
            'button:not([disabled])',
            'input:not([disabled])',
            'select:not([disabled])',
            'textarea:not([disabled])',
            '[tabindex]:not([tabindex="-1"])',
        ].join(', ');

        container.addEventListener('keydown', function (e) {
            if (e.key !== 'Tab') return;

            const nodes = Array.from(container.querySelectorAll(FOCUSABLE))
                .filter(function (el) { return el.offsetParent !== null; }); // visible only

            if (!nodes.length) return;

            const first = nodes[0];
            const last = nodes[nodes.length - 1];

            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        });
    }

    document.addEventListener('click', function (e) {
        const target = e.target.closest('[data-cm]');
        if (!target) return;

        const action = target.getAttribute('data-cm');

        if (action === 'sidebar-collapse') {
            const sidebar = document.getElementById('sidebar');
            if (!sidebar) return;
            const isCollapsed = sidebar.classList.toggle('sidebar--collapsed');
            _setExpanded(target, !isCollapsed);
        }

        if (action === 'sidebar-open' || action === 'sidebar-close') {
            const sb = document.getElementById('sidebar');
            if (!sb) return;
            const isOpen = sb.classList.toggle('sidebar--open');
            const backdrop = document.getElementById('sidebarBackdrop');
            if (backdrop) {
                backdrop.classList.toggle('sidebar__backdrop--visible', isOpen);
            }
            const openTrigger = document.querySelector('[data-cm="sidebar-open"]');
            _setExpanded(openTrigger, isOpen);
            if (isOpen) {
                const firstLink = sb.querySelector('a, button');
                if (firstLink) firstLink.focus();
            }
        }

        if (action === 'theme-toggle') {
            const html = document.documentElement;
            const isDark = html.getAttribute('data-theme') === 'dark';
            const next = isDark ? 'light' : 'dark';
            const _apply = function () {
                html.setAttribute('data-theme', next);
                localStorage.setItem('cm-theme', next);
                _syncThemeIcon(!isDark, target);
            };
            if (document.startViewTransition) {
                html.setAttribute('data-theme-switching', 'to-' + next);
                const transition = document.startViewTransition(_apply);
                transition.finished.finally(function () {
                    html.removeAttribute('data-theme-switching');
                });
            } else {
                _apply();
            }
        }

        if (action === 'docs-toggle') {
            const ds = document.getElementById('sidebar');
            const ov = document.getElementById('overlay');
            const ham = document.getElementById('hamburger');

            if (ds) ds.classList.toggle('open');
            if (ov) ov.classList.toggle('active');

            const isOpen = ds ? ds.classList.contains('open') : false;
            _setExpanded(ham, isOpen);

            if (isOpen && ds) {
                const firstFocusable = ds.querySelector('a, button');
                if (firstFocusable) firstFocusable.focus();
            } else if (!isOpen && ham) {
                ham.focus();
            }
        }

        if (action === 'tab') {
            e.preventDefault();
            const container = target.closest('.topbar__subnav');
            if (!container) return;
            container.querySelectorAll('.topbar__subnav-link').forEach(function (link) {
                link.classList.remove('topbar__subnav-link--active');
                link.removeAttribute('aria-current');
            });
            target.classList.add('topbar__subnav-link--active');
            target.setAttribute('aria-current', 'page');
        }

        if (action === 'copy') {
            const codeBlock = target.closest('.docs-code');
            if (!codeBlock) return;
            const code = codeBlock.querySelector('code');
            if (!code) return;
            const text = code.textContent;

            const _onSuccess = function () {
                target.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i> Copié !';
                target.classList.add('docs-code__copy--copied');
                setTimeout(function () {
                    target.innerHTML = '<i class="fa-regular fa-clipboard" aria-hidden="true"></i> Copier';
                    target.classList.remove('docs-code__copy--copied');
                }, 2000);
            };

            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(_onSuccess).catch(function () {
                    _copyFallback(code, _onSuccess);
                });
            } else {
                _copyFallback(code, _onSuccess);
            }
        }
    });

    /**
     * Legacy clipboard copy using Selection + execCommand.
     * @param {Element} node     DOM node whose text to copy
     * @param {Function} onDone  called after copy attempt
     */
    function _copyFallback(node, onDone) {
        try {
            const range = document.createRange();
            range.selectNode(node);
            const sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(range);
            document.execCommand('copy');
            sel.removeAllRanges();
            onDone();
        } catch (_) {
        }
    }

    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;

        const docsSidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('overlay');
        const hamburger = document.getElementById('hamburger');

        if (docsSidebar && docsSidebar.classList.contains('open')) {
            docsSidebar.classList.remove('open');
            if (overlay) overlay.classList.remove('active');
            _setExpanded(hamburger, false);
            if (hamburger) hamburger.focus();
        }

        if (docsSidebar && docsSidebar.classList.contains('sidebar--open')) {
            docsSidebar.classList.remove('sidebar--open');
            const backdrop = document.getElementById('sidebarBackdrop');
            if (backdrop) backdrop.classList.remove('sidebar__backdrop--visible');
            const openTrigger = document.querySelector('[data-cm="sidebar-open"]');
            _setExpanded(openTrigger, false);
            if (openTrigger) openTrigger.focus();
        }
    });


    document.querySelectorAll('[role="dialog"]').forEach(function (modal) {
        _trapFocus(modal);
    });

    // ── File upload (.file-upload) ──────────────────────────────────────────
    // Fills .file-upload__filename on selection and mirrors the native
    // drag-and-drop with an .is-dragover visual state. The native input
    // keeps selection and submission: this is presentation only.
    document.addEventListener('change', function (e) {
        const input = e.target.closest ? e.target.closest('.file-upload__input') : null;
        if (!input) return;
        const zone = input.closest('.file-upload');
        if (!zone) return;
        const file = input.files && input.files[0];
        zone.classList.toggle('has-file', !!file);
        const nameEl = zone.querySelector('.file-upload__filename');
        if (nameEl) nameEl.textContent = file ? file.name : '';
    });

    ['dragenter', 'dragover'].forEach(function (type) {
        document.addEventListener(type, function (e) {
            const zone = e.target.closest ? e.target.closest('.file-upload') : null;
            if (zone) zone.classList.add('is-dragover');
        });
    });

    ['dragleave', 'drop'].forEach(function (type) {
        document.addEventListener(type, function (e) {
            const zone = e.target.closest ? e.target.closest('.file-upload') : null;
            if (zone && (type === 'drop' || !zone.contains(e.relatedTarget))) {
                zone.classList.remove('is-dragover');
            }
        });
    });
    // ── Signature pad (.signature-pad) ──────────────────────────────────────
    // Thin API over the Signature Pad library (MIT, dist/signature-pad.min.js,
    // loaded separately as window.SignaturePad). Handles hi-DPI sizing and
    // keeps the drawing through resize and orientation changes; each screen
    // reads the PNG with toDataURL() and applies its own storage rules.
    //
    //   const pad = CMSignaturePad.create(canvasEl);
    //   pad.onChange(() => confirmBtn.disabled = pad.isEmpty());
    //   confirmBtn.onclick = () => use(pad.toDataURL());
    window.CMSignaturePad = {
        /**
         * Attach Signature Pad to a canvas.
         * @param {HTMLCanvasElement} canvas
         * @param {Object} [options]  passed through to SignaturePad
         * @returns {Object|null} API, or null when the library is missing
         */
        create: function (canvas, options) {
            if (!window.SignaturePad || !canvas) return null;
            // Default stroke ~20% thinner than the library's 0.5-2.5 range,
            // keeping the natural velocity-based variation. strokeScale is
            // the single visible knob: it scales the whole range at once
            // (explicit minWidth/maxWidth in options still win).
            const scale = (options && options.strokeScale) || 1;
            const opts = Object.assign({ minWidth: 0.4 * scale, maxWidth: 2 * scale }, options || {});
            delete opts.strokeScale;
            const pad = new window.SignaturePad(canvas, opts);
            const host = canvas.closest('.signature-pad');

            // .has-drawing drives the placeholder visibility in CSS.
            function syncDrawing() {
                if (host) host.classList.toggle('has-drawing', !pad.isEmpty());
            }
            pad.addEventListener('beginStroke', function () {
                if (host) host.classList.add('has-drawing');
            });

            function resize() {
                if (!canvas.offsetWidth) return; // hidden (e.g. closed popover)
                const ratio = Math.max(window.devicePixelRatio || 1, 1);
                const data = pad.toData();
                canvas.width = canvas.offsetWidth * ratio;
                canvas.height = canvas.offsetHeight * ratio;
                canvas.getContext('2d').scale(ratio, ratio);
                pad.fromData(data); // keep strokes through rotation / resize
                syncDrawing();
            }
            window.addEventListener('resize', resize);
            resize();

            return {
                pad: pad,
                resize: resize,
                clear: function () { pad.clear(); syncDrawing(); },
                isEmpty: function () { return pad.isEmpty(); },
                // PNG keeps the transparent background; JPEG cannot carry
                // one, so the strokes are composited on white first.
                toDataURL: function (type) {
                    if ('image/jpeg' === type) {
                        const out = document.createElement('canvas');
                        out.width = canvas.width;
                        out.height = canvas.height;
                        const c = out.getContext('2d');
                        c.fillStyle = '#fff';
                        c.fillRect(0, 0, out.width, out.height);
                        c.drawImage(canvas, 0, 0);
                        return out.toDataURL('image/jpeg', 0.92);
                    }
                    return pad.toDataURL('image/png');
                },
                // Strokes only: placeholder and guideline live outside the
                // canvas. Leaves the pad, and any open dialog, untouched.
                download: function (type, filename) {
                    const a = document.createElement('a');
                    a.href = this.toDataURL(type);
                    a.download = filename || ('image/jpeg' === type ? 'signature.jpg' : 'signature.png');
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                },
                onChange: function (cb) { pad.addEventListener('endStroke', cb); },
                destroy: function () {
                    window.removeEventListener('resize', resize);
                    pad.off();
                }
            };
        }
    };

    // ── Scrollable region keyboard access (WCAG 2.1 SC 2.1.1) ───────────────
    // Inject tabindex="0" on <pre> and .table-responsive so keyboard users
    // can scroll them without a pointing device.
    document.querySelectorAll('pre, .table-responsive').forEach(function (el) {
        if (!el.hasAttribute('tabindex')) {
            el.setAttribute('tabindex', '0');
        }
    });

    // ── Number input guard ───────────────────────────────────────────────────
    // Default behaviour for every <input type="number">, ported from Church
    // Manager's Stimulus `number-input` controller so applications no longer
    // duplicate it field by field:
    //  - letters are refused on typing, pasting and dropping, including the
    //    exponent "e" / "E" of the 1e3 notation;
    //  - an invalid transfer is refused whole: pasting "12abc34" keeps the
    //    previous value, it never becomes "1234";
    //  - digits, decimal separators ("." or ",") and spaces stay allowed;
    //  - a leading minus stays allowed only when the field accepts negative
    //    values (no `min` attribute, or `min` below zero);
    //  - deletion, selection, caret moves and keyboard shortcuts are never
    //    inspected (only "insert*" input types are), and <input type="tel">
    //    (phone fields) is out of scope.
    // The server stays the only judge of the submitted value. Listeners are
    // delegated in capture phase so fields added later are covered too.
    function _numberGuardAccepts(input, text) {
        const allowsNegative = '' === input.min || parseFloat(input.min) < 0;
        return (allowsNegative ? /^-?[\d.,\s]*$/ : /^[\d.,\s]*$/).test(text);
    }

    function _isNumberInput(el) {
        return el instanceof HTMLInputElement && 'number' === el.type;
    }

    document.addEventListener('beforeinput', function (e) {
        if (!_isNumberInput(e.target)) return;
        if (!e.inputType || 0 !== e.inputType.indexOf('insert')) return;
        const text = null !== e.data && undefined !== e.data
            ? e.data
            : (e.dataTransfer ? e.dataTransfer.getData('text/plain') : null);
        if (null !== text && !_numberGuardAccepts(e.target, text)) e.preventDefault();
    }, true);

    // paste / drop: same check on the transferred text, for browsers that do
    // not forward it to beforeinput.
    ['paste', 'drop'].forEach(function (type) {
        document.addEventListener(type, function (e) {
            if (!_isNumberInput(e.target)) return;
            const data = e.clipboardData || e.dataTransfer;
            const text = data ? data.getData('text/plain') : '';
            if (!_numberGuardAccepts(e.target, text)) e.preventDefault();
        }, true);
    });

})();
