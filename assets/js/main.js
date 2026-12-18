/* ==========================================================================
   GeneX & CellX Global Innovation Forum 2027 — Lightweight Interaction Layer
   Native 60fps scroll (no scroll hijacking, no continuous canvas loop)
   ========================================================================== */

(function () {
	'use strict';

	const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	/* ----------------------------------------------------------------------
	   0. Rapid Image Reveal + Logo Cut-Out Preloader
	   ---------------------------------------------------------------------- */
	const preloader = document.getElementById('gxPreloader');
	if (preloader) {
		if (prefersReducedMotion) {
			preloader.classList.add('is-done');
		} else {
			const frames = Array.from(preloader.querySelectorAll('#gxPreloaderFrames img'));
			let frameIndex = 0;
			let frameTimer = null;

			if (frames.length > 1) {
				frameTimer = setInterval(() => {
					frames[frameIndex].classList.remove('is-active');
					frameIndex = (frameIndex + 1) % frames.length;
					frames[frameIndex].classList.add('is-active');
				}, 210);
			}

			const minDuration = 1250;
			const startTime = performance.now();
			let dismissed = false;

			function dismissPreloader() {
				if (dismissed) return;
				dismissed = true;
				const elapsed = performance.now() - startTime;
				const remaining = Math.max(0, minDuration - elapsed);
				setTimeout(() => {
					if (frameTimer) clearInterval(frameTimer);
					preloader.classList.add('is-done');
				}, remaining);
			}

			if (document.readyState === 'complete') {
				dismissPreloader();
			} else {
				window.addEventListener('load', dismissPreloader, { once: true });
				setTimeout(dismissPreloader, 2400);
			}
		}
	}

	/* ----------------------------------------------------------------------
	   1. Passive Scroll Progress Bar (GPU transform) & Navbar Shadow
	   ---------------------------------------------------------------------- */
	const navbar = document.querySelector('.forum-navbar');
	const heroSection = document.querySelector('#home.gx-home-hero');
	const progressBar = document.querySelector('.gx-scroll-progress');
	let ticking = false;

	function updateScrollUI() {
		ticking = false;
		const scrollY = window.scrollY || window.pageYOffset;
		if (navbar) {
			navbar.classList.toggle('is-scrolled', scrollY > 24);
		}
		if (progressBar) {
			const docHeight = document.documentElement.scrollHeight - window.innerHeight;
			const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0;
			progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
		}
	}

	window.addEventListener(
		'scroll',
		function () {
			if (!ticking) {
				ticking = true;
				requestAnimationFrame(updateScrollUI);
			}
		},
		{ passive: true }
	);
	updateScrollUI();

	/* ----------------------------------------------------------------------
	   2. Hero Background Carousel (Swiper Fade)
	   ---------------------------------------------------------------------- */
	const heroSliderEl = document.querySelector('#forum-highlights');
	let heroSwiper = null;
	if (heroSliderEl && typeof window.Swiper === 'function') {
		heroSwiper = new window.Swiper(heroSliderEl, {
			effect: 'fade',
			fadeEffect: { crossFade: true },
			loop: true,
			speed: 1050,
			autoplay: prefersReducedMotion
				? false
				: {
						delay: 5500,
						disableOnInteraction: false,
				  },
			pagination: {
				el: '.gx-hero-pagination',
				clickable: true,
				renderBullet: function (index, className) {
					const num = String(index + 1).padStart(2, '0');
					return `<span class="${className}">${num}</span>`;
				},
			},
			navigation: {
				nextEl: '.gx-hero-next',
				prevEl: '.gx-hero-prev',
			},
		});
	}

	/* ----------------------------------------------------------------------
	   3. Lightweight IntersectionObserver Scroll Reveals (Zero Scroll Lag)
	   ---------------------------------------------------------------------- */
	if (!prefersReducedMotion && 'IntersectionObserver' in window) {
		const revealTargets = document.querySelectorAll(
			[
				'.gx-home .forum-section .gx-section-kicker',
				'.gx-home .forum-section h2',
				'.gx-home .forum-section .forum-prose',
				'.gx-home .forum-section .forum-actions',
				'.gx-home .forum-list li',
				'.gx-home .gx-home-day',
				'.gx-home .gx-visual-frame',
				'.gx-home .forum-faq details',
				'.gx-home .gx-closing-panel',
				'.gx-home .genex-footer .row > div',
				'.gx-home .genex-footer .footer-bottom',
			].join(', ')
		);

		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						entry.target.classList.add('is-visible');
						observer.unobserve(entry.target);
					}
				}
			},
			{ threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
		);

		revealTargets.forEach((el) => {
			if (el.closest('#overview') || el.closest('#why-attend')) return;
			const rect = el.getBoundingClientRect();
			if (rect.top < window.innerHeight * 0.92) {
				el.classList.add('is-visible');
			} else {
				el.classList.add('gx-reveal');
				observer.observe(el);
			}
		});

		const aboutSection = document.querySelector('#overview.gx-home-overview');
		if (aboutSection) {
			const rect = aboutSection.getBoundingClientRect();
			if (rect.top < window.innerHeight * 0.92) {
				aboutSection.classList.add('is-visible');
			} else {
				aboutSection.classList.add('gx-about-animate');
				observer.observe(aboutSection);
			}
		}
	}
	/* ----------------------------------------------------------------------
	   4. Why Attend? Interactive Pillar Showcase
	   ---------------------------------------------------------------------- */
	const whySection = document.querySelector('#why-attend.gx-why-showcase');
	if (whySection) {
		if (!prefersReducedMotion && 'IntersectionObserver' in window) {
			const rect = whySection.getBoundingClientRect();
			if (rect.top < window.innerHeight * 0.92) {
				whySection.classList.add('is-visible');
			} else {
				whySection.classList.add('gx-why-animate');
				const whyObs = new IntersectionObserver(
					(entries) => {
						for (const entry of entries) {
							if (entry.isIntersecting) {
								whySection.classList.add('is-visible');
								whyObs.unobserve(whySection);
							}
						}
					},
					{ threshold: 0.1 }
				);
				whyObs.observe(whySection);
			}
		}
		const mainImg = whySection.querySelector('#gxWhyMainImg');
		const stage = whySection.querySelector('.gx-why-stage');
		const counterEl = whySection.querySelector('#gxWhyCounter');
		const titleEl = whySection.querySelector('#gxWhyCaptionTitle');
		const items = Array.from(whySection.querySelectorAll('.gx-why-item'));
		const thumbs = Array.from(whySection.querySelectorAll('.gx-why-thumb'));

		let switchTimer = null;
		let activeIndex = 0;

		function activatePillar(index) {
			if (index === activeIndex && items[index]?.classList.contains('is-active')) return;
			const item = items[index];
			if (!item) return;
			activeIndex = index;

			items.forEach((btn, i) => btn.classList.toggle('is-active', i === index));
			thumbs.forEach((btn, i) => {
				const active = i === index;
				btn.classList.toggle('is-active', active);
				btn.setAttribute('aria-selected', active ? 'true' : 'false');
			});

			const nextSrc = item.dataset.img;
			const nextAlt = item.dataset.alt || '';
			if (counterEl && item.dataset.num) counterEl.textContent = item.dataset.num;
			if (titleEl && item.dataset.title) titleEl.textContent = item.dataset.title;

			if (mainImg && nextSrc && mainImg.getAttribute('src') !== nextSrc) {
				clearTimeout(switchTimer);
				if (stage) stage.classList.add('is-switching');
				switchTimer = setTimeout(() => {
					mainImg.src = nextSrc;
					mainImg.alt = nextAlt;
					requestAnimationFrame(() => {
						if (stage) stage.classList.remove('is-switching');
					});
				}, 160);
			}
		}

		items.forEach((item, index) => {
			item.addEventListener('click', () => activatePillar(index));
			item.addEventListener('mouseenter', () => activatePillar(index));
		});

		thumbs.forEach((thumb, index) => {
			thumb.addEventListener('click', () => activatePillar(index));
		});
	}

	/* ----------------------------------------------------------------------
	   5. Heading Letter Dodge Animation (All Headings)
	   ---------------------------------------------------------------------- */
	if (!prefersReducedMotion) {
		const headings = document.querySelectorAll('.gx-home h1, .gx-home h2');

		function splitNodeIntoChars(node) {
			if (node.nodeType === Node.TEXT_NODE) {
				const text = node.textContent;
				if (!text || !text.trim()) return;
				const frag = document.createDocumentFragment();
				const tokens = text.split(/(\s+)/);
				for (const token of tokens) {
					if (!token) continue;
					if (/^\s+$/.test(token)) {
						frag.appendChild(document.createTextNode(token));
					} else {
						const wordSpan = document.createElement('span');
						wordSpan.className = 'gx-word';
						wordSpan.setAttribute('aria-hidden', 'true');
						for (const ch of token) {
							const charSpan = document.createElement('span');
							charSpan.className = 'gx-char';
							charSpan.textContent = ch;
							charSpan.dataset.char = ch;
							wordSpan.appendChild(charSpan);
						}
						frag.appendChild(wordSpan);
					}
				}
				node.parentNode.replaceChild(frag, node);
			} else if (node.nodeType === Node.ELEMENT_NODE && node.tagName !== 'BR') {
				Array.from(node.childNodes).forEach(splitNodeIntoChars);
			}
		}

		headings.forEach((heading) => {
			const fullText = heading.textContent.replace(/\s+/g, ' ').trim();
			if (fullText && !heading.getAttribute('aria-label')) {
				heading.setAttribute('aria-label', fullText);
			}
			Array.from(heading.childNodes).forEach(splitNodeIntoChars);

			const chars = Array.from(heading.querySelectorAll('.gx-char'));
			if (!chars.length) return;

			let rafId = null;
			let lastEvent = null;

			function updateDodge() {
				rafId = null;
				if (!lastEvent) return;
				const mx = lastEvent.clientX;
				const my = lastEvent.clientY;
				const radius = 85;

				for (const ch of chars) {
					const rect = ch.getBoundingClientRect();
					const cx = rect.left + rect.width / 2;
					const cy = rect.top + rect.height / 2;
					const dx = cx - mx;
					const dy = cy - my;
					const dist = Math.hypot(dx, dy);

					if (dist < radius && dist > 0.1) {
						const force = (1 - dist / radius) * 14;
						const nx = (dx / dist) * force;
						const ny = (dy / dist) * force - force * 0.45;
						const rot = (dx / radius) * 10;
						ch.style.setProperty('--dx', nx.toFixed(1) + 'px');
						ch.style.setProperty('--dy', ny.toFixed(1) + 'px');
						ch.style.setProperty('--dr', rot.toFixed(1) + 'deg');
						ch.classList.add('is-dodged');
					} else if (ch.classList.contains('is-dodged')) {
						ch.classList.remove('is-dodged');
					}
				}
			}

			heading.addEventListener('pointermove', (e) => {
				lastEvent = e;
				if (!rafId) {
					rafId = requestAnimationFrame(updateDodge);
				}
			});

			heading.addEventListener('pointerleave', () => {
				lastEvent = null;
				if (rafId) {
					cancelAnimationFrame(rafId);
					rafId = null;
				}
				for (const ch of chars) {
					ch.classList.remove('is-dodged');
				}
			});
		});

		/* Hero Display Heading 3D Flip Letter Animation */
		function triggerHeroFlip(slideEl) {
			if (!slideEl) return;
			const displays = slideEl.querySelectorAll('.gx-hero-display');
			displays.forEach((el) => {
				if (!el.querySelector('.gx-char')) {
					Array.from(el.childNodes).forEach(splitNodeIntoChars);
				}
				const chars = Array.from(el.querySelectorAll('.gx-char'));
				if (!chars.length) return;

				chars.forEach((span, idx) => {
					span.style.setProperty('--char-index', idx);
				});

				el.classList.remove('is-flipping');
				void el.offsetWidth;
				el.classList.add('is-flipping');

				const totalDuration = chars.length * 32 + 700;
				clearTimeout(el._flipTimer);
				el._flipTimer = setTimeout(() => {
					el.classList.remove('is-flipping');
				}, totalDuration);
			});
		}

		if (heroSliderEl) {
			const activeSlide =
				heroSliderEl.querySelector('.swiper-slide-active') ||
				heroSliderEl.querySelector('.swiper-slide');
			setTimeout(() => triggerHeroFlip(activeSlide), 1300);
			if (heroSwiper) {
				heroSwiper.on('slideChangeTransitionStart', () => {
					const current = heroSliderEl.querySelector('.swiper-slide-active');
					triggerHeroFlip(current);
				});
			}
		}
	}
})();
