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
		const isSubpage = document.body.classList.contains('gx-subpage');
		const revealSelector = isSubpage
			? [
				'main section > .container > .gx-sub-kicker',
				'main section > .container > h2',
				'main .gx-about-mag-prose',
				'main .gx-sub-media',
				'main .gx-overlap-card',
				'main .gx-stage-showcase',
				'main .gx-venue-hero-frame',
				'main .gx-venue-dock',
				'main .gx-step-pill',
				'main .gx-timeline-item',
				'main .gx-sub-card',
				'main .forum-card',
				'main .gx-home-day',
				'main .forum-list li',
				'main .gx-closing-panel',
				'main .gtf-form-card',
				'main .gx-contact-form-card',
				'main .gx-reg-card',
				'.genex-footer .row > div',
				'.genex-footer .footer-bottom',
			].join(', ')
			: [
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
			].join(', ');

		const revealTargets = document.querySelectorAll(revealSelector);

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

		revealTargets.forEach((el, idx) => {
			if (el.closest('#overview') || el.closest('#why-attend')) return;
			const rect = el.getBoundingClientRect();
			if (rect.top < window.innerHeight * 0.92) {
				el.classList.add('is-visible');
			} else {
				if (isSubpage && !el.dataset.anim) {
					if (el.matches('.gx-sub-media, .gx-stage-showcase, .gx-venue-hero-frame, .gx-closing-panel')) {
						el.dataset.anim = 'scale-in';
					} else if (el.matches('.gx-sub-kicker, .gx-about-mag-prose')) {
						el.dataset.anim = 'fade-in';
					} else if (el.matches('.gx-timeline-item')) {
						el.dataset.anim = 'slide-left';
					}
				}
				if (isSubpage) {
					el.style.transitionDelay = ((idx % 4) * 0.06).toFixed(2) + 's';
				}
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
				whySection.classList.add('is-visible', 'is-entered');
			} else {
				whySection.classList.add('gx-why-animate');
				const whyObs = new IntersectionObserver(
					(entries) => {
						for (const entry of entries) {
							if (entry.isIntersecting) {
								whySection.classList.add('is-visible');
								setTimeout(() => whySection.classList.add('is-entered'), 1150);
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
	   4b. Smooth Accordion Animation for FAQ (<details>)
	   ---------------------------------------------------------------------- */
	if (!prefersReducedMotion) {
		document.querySelectorAll('.gx-home .forum-faq details').forEach((details) => {
			const summary = details.querySelector('summary');
			if (!summary) return;
			let anim = null;
			let isClosing = false;
			let isExpanding = false;

			summary.addEventListener('click', (e) => {
				e.preventDefault();
				details.style.overflow = 'hidden';

				if (isClosing || !details.open) {
					details.style.height = `${details.offsetHeight}px`;
					details.open = true;
					requestAnimationFrame(() => {
						isExpanding = true;
						const startH = `${details.offsetHeight}px`;
						details.style.height = 'auto';
						const endH = `${details.scrollHeight}px`;
						details.style.height = startH;
						if (anim) anim.cancel();
						anim = details.animate(
							{ height: [startH, endH] },
							{ duration: 380, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
						);
						anim.onfinish = () => {
							details.style.height = '';
							isExpanding = false;
							anim = null;
						};
						anim.oncancel = () => { isExpanding = false; };
					});
				} else if (isExpanding || details.open) {
					isClosing = true;
					const cs = getComputedStyle(details);
					const startH = `${details.offsetHeight}px`;
					const endH = `${summary.offsetHeight + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + 2}px`;
					if (anim) anim.cancel();
					anim = details.animate(
						{ height: [startH, endH] },
						{ duration: 320, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
					);
					anim.onfinish = () => {
						details.open = false;
						details.style.height = '';
						isClosing = false;
						anim = null;
					};
					anim.oncancel = () => { isClosing = false; };
				}
			});
		});
	}

	/* ----------------------------------------------------------------------
	   5. Heading Letter Dodge Animation (All Headings)
	   ---------------------------------------------------------------------- */
	if (!prefersReducedMotion) {
		const headings = document.querySelectorAll('.gx-home h1, .gx-home h2, .gx-subpage h1, .gx-subpage h2');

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

		const subpageHeroH1 = document.querySelector('.gx-subpage .forum-page-hero h1');
		if (subpageHeroH1) {
			const chars = Array.from(subpageHeroH1.querySelectorAll('.gx-char'));
			chars.forEach((span, idx) => span.style.setProperty('--char-index', idx));
			subpageHeroH1.classList.add('is-flipping');
			setTimeout(() => subpageHeroH1.classList.remove('is-flipping'), chars.length * 30 + 700);
		}
	}

	/* ----------------------------------------------------------------------
	   6. Programme at a Glance — Moving DNA Particles Canvas
	   ---------------------------------------------------------------------- */
	const dnaCanvas = document.getElementById('gxDnaParticles');
	if (dnaCanvas && !prefersReducedMotion) {
		const ctx = dnaCanvas.getContext('2d');
		const mainArea = dnaCanvas.closest('main');
		let w = 0;
		let h = 0;
		let dpr = Math.min(window.devicePixelRatio || 1, 2);
		let isRunning = false;
		let animId = null;
		let phase = 0;

		// Drifting nucleotide particles in theme colors (#CC8B65, #965736, #100C0D)
		const palette = [
			'rgba(204, 139, 101, 0.55)',
			'rgba(150, 87, 54, 0.42)',
			'rgba(16, 12, 13, 0.25)',
		];
		const nodes = Array.from({ length: 54 }, (_, i) => ({
			x: Math.random(),
			y: Math.random(),
			vx: (Math.random() - 0.5) * 0.00055,
			vy: (Math.random() - 0.5) * 0.00055,
			r: 2.2 + Math.random() * 2.8,
			color: palette[i % palette.length],
		}));

		function resizeDna() {
			w = Math.max(300, window.innerWidth);
			h = Math.max(300, window.innerHeight);
			dpr = Math.min(window.devicePixelRatio || 1, 2);
			dnaCanvas.width = w * dpr;
			dnaCanvas.height = h * dpr;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		}
		resizeDna();
		window.addEventListener('resize', resizeDna);

		const strands = [
			{ yFactor: 0.2, ampFactor: 0.11, speed: 1, freq: 0.011, alpha: 0.85 },
			{ yFactor: 0.52, ampFactor: 0.14, speed: -0.85, freq: 0.01, alpha: 1 },
			{ yFactor: 0.84, ampFactor: 0.11, speed: 0.75, freq: 0.012, alpha: 0.85 },
		];

		function drawDnaScene() {
			if (!isRunning) return;
			ctx.clearRect(0, 0, w, h);
			phase += 0.014;

			// 1. Multiple drifting DNA double-helix strands covering the full section
			const stepX = 28;
			for (const strand of strands) {
				const baseY = h * strand.yFactor;
				const amp = Math.min(70, h * strand.ampFactor);
				for (let x = 0; x <= w; x += stepX) {
					const angle = x * strand.freq + phase * strand.speed;
					const y1 = baseY + Math.sin(angle) * amp;
					const y2 = baseY + Math.sin(angle + Math.PI) * amp;

					ctx.beginPath();
					ctx.moveTo(x, y1);
					ctx.lineTo(x, y2);
					ctx.strokeStyle = `rgba(150, 87, 54, ${(0.12 * strand.alpha).toFixed(3)})`;
					ctx.lineWidth = 1;
					ctx.stroke();

					ctx.beginPath();
					ctx.arc(x, y1, 2.3, 0, Math.PI * 2);
					ctx.fillStyle = `rgba(204, 139, 101, ${(0.36 * strand.alpha).toFixed(3)})`;
					ctx.fill();

					ctx.beginPath();
					ctx.arc(x, y2, 2.3, 0, Math.PI * 2);
					ctx.fillStyle = `rgba(16, 12, 13, ${(0.18 * strand.alpha).toFixed(3)})`;
					ctx.fill();
				}
			}

			// 2. Floating connected molecular particles
			for (let i = 0; i < nodes.length; i++) {
				const p = nodes[i];
				p.x = (p.x + p.vx + 1) % 1;
				p.y = (p.y + p.vy + 1) % 1;
				const px = p.x * w;
				const py = p.y * h;

				for (let j = i + 1; j < nodes.length; j++) {
					const q = nodes[j];
					const dx = px - q.x * w;
					const dy = py - q.y * h;
					const distSq = dx * dx + dy * dy;
					if (distSq < 15000) {
						const alpha = (1 - Math.sqrt(distSq) / 122) * 0.16;
						ctx.beginPath();
						ctx.moveTo(px, py);
						ctx.lineTo(q.x * w, q.y * h);
						ctx.strokeStyle = `rgba(150, 87, 54, ${alpha.toFixed(3)})`;
						ctx.lineWidth = 0.9;
						ctx.stroke();
					}
				}

				ctx.beginPath();
				ctx.arc(px, py, p.r, 0, Math.PI * 2);
				ctx.fillStyle = p.color;
				ctx.fill();
			}

			animId = requestAnimationFrame(drawDnaScene);
		}

		if (mainArea && 'IntersectionObserver' in window) {
			const dnaObs = new IntersectionObserver(
				(entries) => {
					for (const entry of entries) {
						if (entry.isIntersecting) {
							if (!isRunning) {
								isRunning = true;
								drawDnaScene();
							}
						} else {
							isRunning = false;
							if (animId) cancelAnimationFrame(animId);
						}
					}
				},
				{ threshold: 0.01 }
			);
			dnaObs.observe(mainArea);
		} else {
			isRunning = true;
			drawDnaScene();
		}
	}

	/* ----------------------------------------------------------------------
	   7. Subpage Hero Distinct Particle Engine + Key Topics Filters
	   ---------------------------------------------------------------------- */
	const heroParticleCanvas = document.querySelector('.gx-hero-particles');
	if (heroParticleCanvas && !prefersReducedMotion) {
		const hCtx = heroParticleCanvas.getContext('2d');
		const heroWrap = heroParticleCanvas.closest('.forum-page-hero');
		const style = heroParticleCanvas.dataset.particleStyle || 'network';
		let hw = 0;
		let hh = 0;
		let hdpr = Math.min(window.devicePixelRatio || 1, 2);
		let hRunning = false;
		let hAnim = null;
		let t = 0;

		const pts = Array.from({ length: 38 }, (_, i) => ({
			x: Math.random(),
			y: Math.random(),
			vx: (Math.random() - 0.5) * 0.0007,
			vy: -0.0003 - Math.random() * 0.0006,
			r: 1.5 + Math.random() * 2.5,
			phase: Math.random() * Math.PI * 2,
			hub: i % 5 === 0,
		}));

		function resizeHeroCanvas() {
			if (!heroWrap) return;
			const rect = heroWrap.getBoundingClientRect();
			hw = Math.max(320, rect.width);
			hh = Math.max(240, rect.height);
			hdpr = Math.min(window.devicePixelRatio || 1, 2);
			heroParticleCanvas.width = hw * hdpr;
			heroParticleCanvas.height = hh * hdpr;
			hCtx.setTransform(hdpr, 0, 0, hdpr, 0, 0);
		}
		resizeHeroCanvas();
		window.addEventListener('resize', resizeHeroCanvas);

		function drawHeroParticles() {
			if (!hRunning) return;
			hCtx.clearRect(0, 0, hw, hh);
			t += 0.016;

			if (style === 'orbit') {
				const cx = hw * 0.78;
				const cy = hh * 0.54;
				[90, 150, 215].forEach((rad, idx) => {
					hCtx.save();
					hCtx.translate(cx, cy);
					hCtx.rotate(t * (idx % 2 === 0 ? 0.18 : -0.12) + idx * 0.6);
					hCtx.scale(1, 0.48);
					hCtx.beginPath();
					hCtx.arc(0, 0, rad, 0, Math.PI * 2);
					hCtx.strokeStyle = 'rgba(204, 139, 101, 0.22)';
					hCtx.lineWidth = 1.2;
					hCtx.stroke();
					const nx = Math.cos(t * 0.9 + idx) * rad;
					const ny = Math.sin(t * 0.9 + idx) * rad;
					hCtx.beginPath();
					hCtx.arc(nx, ny, 4.5, 0, Math.PI * 2);
					hCtx.fillStyle = 'rgba(227, 220, 210, 0.7)';
					hCtx.fill();
					hCtx.restore();
				});
			} else if (style === 'hex') {
				const size = 54;
				for (let gx = 0; gx < hw + size; gx += size * 1.5) {
					for (let gy = 0; gy < hh + size; gy += size * 1.732) {
						const offset = Math.round(gx / (size * 1.5)) % 2 === 0 ? 0 : size * 0.866;
						const pulse = 0.08 + 0.12 * Math.sin(t * 1.2 + gx * 0.01 + gy * 0.01);
						hCtx.beginPath();
						for (let s = 0; s < 6; s++) {
							const ang = (Math.PI / 3) * s;
							const px = gx + Math.cos(ang) * 18;
							const py = gy + offset + Math.sin(ang) * 18;
							if (s === 0) hCtx.moveTo(px, py);
							else hCtx.lineTo(px, py);
						}
						hCtx.closePath();
						hCtx.strokeStyle = `rgba(204, 139, 101, ${pulse.toFixed(3)})`;
						hCtx.lineWidth = 1;
						hCtx.stroke();
					}
				}
			} else if (style === 'wave') {
				for (let wIdx = 0; wIdx < 4; wIdx++) {
					hCtx.beginPath();
					for (let x = 0; x <= hw; x += 18) {
						const y = hh * (0.35 + wIdx * 0.14) + Math.sin(x * 0.008 + t * (1 + wIdx * 0.2) + wIdx) * 28;
						if (x === 0) hCtx.moveTo(x, y);
						else hCtx.lineTo(x, y);
					}
					hCtx.strokeStyle = `rgba(204, 139, 101, ${(0.22 - wIdx * 0.035).toFixed(2)})`;
					hCtx.lineWidth = 1.4;
					hCtx.stroke();
				}
			} else if (style === 'spotlight') {
				for (const p of pts) {
					p.y = (p.y + p.vy + 1) % 1;
					p.x = (p.x + Math.sin(t + p.phase) * 0.00025 + 1) % 1;
					const alpha = 0.25 + 0.35 * Math.sin(t * 1.5 + p.phase);
					hCtx.beginPath();
					hCtx.arc(p.x * hw, p.y * hh, p.r * 1.2, 0, Math.PI * 2);
					hCtx.fillStyle = `rgba(204, 139, 101, ${Math.max(0.1, alpha).toFixed(2)})`;
					hCtx.fill();
				}
			} else if (style === 'grid') {
				const gap = 42;
				for (let x = gap / 2; x < hw; x += gap) {
					for (let y = gap / 2; y < hh; y += gap) {
						const wave = Math.sin(x * 0.015 + y * 0.015 - t * 2);
						const rad = wave > 0.65 ? 2.8 : 1.3;
						const al = wave > 0.65 ? 0.55 : 0.16;
						hCtx.beginPath();
						hCtx.arc(x, y, rad, 0, Math.PI * 2);
						hCtx.fillStyle = `rgba(204, 139, 101, ${al})`;
						hCtx.fill();
					}
				}
			} else if (style === 'rings') {
				const cx = hw * 0.78;
				const cy = hh * 0.55;
				for (let i = 0; i < 4; i++) {
					const prog = ((t * 0.28 + i * 0.25) % 1);
					const rad = 20 + prog * 280;
					const al = (1 - prog) * 0.36;
					hCtx.beginPath();
					hCtx.arc(cx, cy, rad, 0, Math.PI * 2);
					hCtx.strokeStyle = `rgba(204, 139, 101, ${al.toFixed(3)})`;
					hCtx.lineWidth = 1.4;
					hCtx.stroke();
				}
			} else if (style === 'arcs') {
				for (let i = 0; i < 5; i++) {
					const sx = hw * (0.55 + i * 0.08);
					const sy = hh * 0.9;
					const ex = hw * (0.15 + i * 0.18);
					const ey = hh * 0.22;
					const cx = (sx + ex) / 2;
					const cy = hh * 0.08 + Math.sin(t + i) * 24;
					hCtx.beginPath();
					hCtx.moveTo(sx, sy);
					hCtx.quadraticCurveTo(cx, cy, ex, ey);
					hCtx.strokeStyle = 'rgba(204, 139, 101, 0.22)';
					hCtx.lineWidth = 1.2;
					hCtx.stroke();
				}
			} else if (style === 'helix') {
				const cx = hw * 0.82;
				for (let y = 20; y < hh - 20; y += 22) {
					const ang = y * 0.03 + t * 1.6;
					const x1 = cx + Math.sin(ang) * 48;
					const x2 = cx + Math.sin(ang + Math.PI) * 48;
					hCtx.beginPath();
					hCtx.moveTo(x1, y);
					hCtx.lineTo(x2, y);
					hCtx.strokeStyle = 'rgba(204, 139, 101, 0.2)';
					hCtx.lineWidth = 1;
					hCtx.stroke();
					hCtx.beginPath();
					hCtx.arc(x1, y, 2.8, 0, Math.PI * 2);
					hCtx.fillStyle = 'rgba(204, 139, 101, 0.65)';
					hCtx.fill();
					hCtx.beginPath();
					hCtx.arc(x2, y, 2.8, 0, Math.PI * 2);
					hCtx.fillStyle = 'rgba(227, 220, 210, 0.45)';
					hCtx.fill();
				}
			} else {
				// network constellation
				for (let i = 0; i < pts.length; i++) {
					const p = pts[i];
					p.x = (p.x + p.vx + 1) % 1;
					p.y = (p.y + p.vy * 0.4 + 1) % 1;
					const px = p.x * hw;
					const py = p.y * hh;
					for (let j = i + 1; j < pts.length; j++) {
						const q = pts[j];
						const dist = Math.hypot(px - q.x * hw, py - q.y * hh);
						if (dist < 130) {
							hCtx.beginPath();
							hCtx.moveTo(px, py);
							hCtx.lineTo(q.x * hw, q.y * hh);
							hCtx.strokeStyle = `rgba(204, 139, 101, ${((1 - dist / 130) * 0.25).toFixed(3)})`;
							hCtx.lineWidth = 1;
							hCtx.stroke();
						}
					}
					hCtx.beginPath();
					hCtx.arc(px, py, p.r, 0, Math.PI * 2);
					hCtx.fillStyle = 'rgba(227, 220, 210, 0.55)';
					hCtx.fill();
				}
			}

			hAnim = requestAnimationFrame(drawHeroParticles);
		}

		if (heroWrap && 'IntersectionObserver' in window) {
			const hObs = new IntersectionObserver(
				(entries) => {
					for (const entry of entries) {
						if (entry.isIntersecting) {
							if (!hRunning) {
								hRunning = true;
								drawHeroParticles();
							}
						} else {
							hRunning = false;
							if (hAnim) cancelAnimationFrame(hAnim);
						}
					}
				},
				{ threshold: 0.01 }
			);
			hObs.observe(heroWrap);
		} else {
			hRunning = true;
			drawHeroParticles();
		}
	}

	/* Key Topics Interactive Track Filter */
	const topicFilterBtns = document.querySelectorAll('.gx-filter-pill[data-filter]');
	if (topicFilterBtns.length) {
		const topicCards = document.querySelectorAll('.gx-topics-masonry .gx-sub-card');
		topicFilterBtns.forEach((btn) => {
			btn.addEventListener('click', () => {
				const filter = btn.dataset.filter;
				topicFilterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
				topicCards.forEach((card) => {
					const match = filter === 'all' || card.dataset.category === filter;
					card.classList.toggle('is-hidden', !match);
					if (match) card.classList.add('is-visible');
				});
			});
		});
	}

	/* ----------------------------------------------------------------------
	   8. Thick 3D-Depth Moving DNA Double Helix (Footer, Overview & Why Attend)
	   ---------------------------------------------------------------------- */
	function mountThickDnaCanvas(hostEl, className, palette) {
		if (!hostEl || prefersReducedMotion) return;
		const fCanvas = document.createElement('canvas');
		fCanvas.className = className;
		fCanvas.setAttribute('aria-hidden', 'true');
		hostEl.prepend(fCanvas);

		const fCtx = fCanvas.getContext('2d');
		let fw = 0;
		let fh = 0;
		let fdpr = Math.min(window.devicePixelRatio || 1, 2);
		let fRunning = false;
		let fAnim = null;
		let fPhase = palette.phaseOffset || 0;

		function resizeDnaHost() {
			const rect = hostEl.getBoundingClientRect();
			fw = Math.max(320, rect.width);
			fh = Math.max(180, rect.height);
			fdpr = Math.min(window.devicePixelRatio || 1, 2);
			fCanvas.width = fw * fdpr;
			fCanvas.height = fh * fdpr;
			fCtx.setTransform(fdpr, 0, 0, fdpr, 0, 0);
		}
		resizeDnaHost();
		window.addEventListener('resize', resizeDnaHost);

		function drawHelix() {
			if (!fRunning) return;
			fCtx.clearRect(0, 0, fw, fh);
			fPhase += 0.016;

			const ratios = Array.isArray(palette.yRatios) ? palette.yRatios : [palette.yRatio || 0.5];
			const amp = Math.min(palette.maxAmp || 68, fh * 0.22);
			const freq = 0.0082;
			const segStep = 6;
			const rungStep = 26;

			function drawStrandRibbon(centerY, phaseShift, rgb, alphaBase, alphaRange) {
				for (let x = 0; x < fw; x += segStep) {
					const a1 = x * freq + fPhase + phaseShift;
					const a2 = (x + segStep) * freq + fPhase + phaseShift;
					const y1 = centerY + Math.sin(a1) * amp;
					const y2 = centerY + Math.sin(a2) * amp;
					const norm = (Math.cos(a1) + 1) * 0.5;
					const lw = 0.9 + norm * 3.1;
					const alpha = alphaBase + norm * alphaRange;

					fCtx.beginPath();
					fCtx.moveTo(x, y1);
					fCtx.lineTo(x + segStep, y2);
					fCtx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
					fCtx.lineWidth = lw;
					fCtx.lineCap = 'round';
					fCtx.stroke();
				}
			}

			ratios.forEach((ratio, idx) => {
				const centerY = fh * ratio;
				const shift = idx * 1.3;

				for (let x = 0; x <= fw; x += rungStep) {
					const angle = x * freq + fPhase + shift;
					const y1 = centerY + Math.sin(angle) * amp;
					const y2 = centerY + Math.sin(angle + Math.PI) * amp;
					fCtx.beginPath();
					fCtx.moveTo(x, y1);
					fCtx.lineTo(x, y2);
					fCtx.strokeStyle = palette.rung;
					fCtx.lineWidth = 1.25;
					fCtx.stroke();
				}

				drawStrandRibbon(centerY, shift, palette.strandA, palette.aBase, palette.aRange);
				drawStrandRibbon(centerY, shift + Math.PI, palette.strandB, palette.bBase, palette.bRange);

				for (let x = 0; x <= fw; x += rungStep) {
					const a = x * freq + fPhase + shift;
					const y1 = centerY + Math.sin(a) * amp;
					const y2 = centerY + Math.sin(a + Math.PI) * amp;
					const d1 = (Math.cos(a) + 1) * 0.5;
					const d2 = (Math.cos(a + Math.PI) + 1) * 0.5;

					fCtx.beginPath();
					fCtx.arc(x, y1, 1.8 + d1 * 3.4, 0, Math.PI * 2);
					fCtx.fillStyle = `rgba(${palette.strandA}, ${(palette.aBase + 0.06 + d1 * (palette.aRange + 0.08)).toFixed(3)})`;
					fCtx.fill();

					fCtx.beginPath();
					fCtx.arc(x, y2, 1.8 + d2 * 3.4, 0, Math.PI * 2);
					fCtx.fillStyle = `rgba(${palette.strandB}, ${(palette.bBase + 0.04 + d2 * (palette.bRange + 0.06)).toFixed(3)})`;
					fCtx.fill();
				}
			});

			fAnim = requestAnimationFrame(drawHelix);
		}

		if ('IntersectionObserver' in window) {
			const obs = new IntersectionObserver(
				(entries) => {
					for (const entry of entries) {
						if (entry.isIntersecting) {
							if (!fRunning) {
								fRunning = true;
								drawHelix();
							}
						} else {
							fRunning = false;
							if (fAnim) cancelAnimationFrame(fAnim);
						}
					}
				},
				{ threshold: 0.01 }
			);
			obs.observe(hostEl);
		} else {
			fRunning = true;
			drawHelix();
		}
	}

	mountThickDnaCanvas(document.querySelector('footer.genex-footer'), 'gx-footer-dna', {
		strandA: '204, 139, 101',
		strandB: '227, 220, 210',
		rung: 'rgba(204, 139, 101, 0.16)',
		aBase: 0.1,
		aRange: 0.34,
		bBase: 0.08,
		bRange: 0.28,
		yRatio: 0.48,
		maxAmp: 64,
	});

	mountThickDnaCanvas(document.querySelector('#why-attend .gx-why-banner'), 'gx-why-dna', {
		strandA: '204, 139, 101',
		strandB: '227, 220, 210',
		rung: 'rgba(204, 139, 101, 0.16)',
		aBase: 0.1,
		aRange: 0.34,
		bBase: 0.08,
		bRange: 0.28,
		yRatio: 0.52,
		maxAmp: 58,
		phaseOffset: 2.2,
	});
})();
