(() => {
	'use strict';

	const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

	function addSectionBackgrounds() {
		const sections = document.querySelectorAll(
			[
				'section',
				'.gx-home-hero',
				'header.about-hero',
				'header.topics-hero',
				'header.gx-hero',
				'header.gx-reg-hero',
				'.genex-venue-hero',
				'.genex-weather-section',
				'.gx-registration-main',
				'.genex-footer',
			].join(', ')
		);

		const observer =
			'IntersectionObserver' in window && !reducedMotion.matches
				? new IntersectionObserver(entries => {
						entries.forEach(({ target, isIntersecting }) => {
							if (!isIntersecting) return;
							target.classList.add('gx-surface-entered');
							observer.unobserve(target);
						});
					})
				: null;

		sections.forEach((section, index) => {
			section.dataset.gxSurface = index % 2 === 0 ? 'rings' : 'grid';
			const background = document.createElement('div');
			background.className = 'gx-section-atmosphere';
			background.setAttribute('aria-hidden', 'true');
			section.prepend(background);
			observer?.observe(section);
		});
	}

	function initContentMotion() {
		const { gsap, ScrollTrigger } = window;
		if (!gsap || !ScrollTrigger) return;
		gsap.registerPlugin(ScrollTrigger);

		const profiles = [
			[{ opacity: 0, scale: .975, y: 16 }, .82,
				'header:not(.gx-home-hero) > .container, .genex-venue-hero-content, .gx-sponsor-hero .gx-hero-content, .gx-reserve-content, .gx-cta, .gx-map-card'],
			[{ opacity: 0, x: -12 }, .72,
				'.gx-contact-info, .gtf-topics-card, .genex-chair-card, .gx-home-chair-card'],
			[{ opacity: 0, x: 12 }, .76,
				'.gx-visual, .genex-venue-gallery, .gx-contact-form-card, .gtf-form-card, .gx-reg-card'],
			[{ opacity: 0, rotationX: 8, transformPerspective: 900, y: 18 }, .72,
				'.gx-home-link, .gx-home-day, .topic-card, .event-info-card, .gx-benefit-card, .gx-package-card, .gx-opportunity-card, .impact-section .row > div'],
			[{ opacity: 0 }, .64,
				'.gx-overview, .gx-session, .gx-comparison-wrap, .gtf-guidelines-card, .gtf-resources-card, .genex-weather-section, .genex-venue-content'],
			[{ opacity: 0, y: 18 }, .7,
				'.gx-home-intro, .gx-home-themes, .gx-home-plan, .section-title, .gx-heading, .genex-chair-heading, .gx-contact-heading, .gx-section-heading, .gx-day-heading, .genex-footer > .container > .row > div'],
		];
		const targets = new Map();
		for (const [from, duration, selector] of profiles) {
			for (const element of document.querySelectorAll(selector)) {
				if (!targets.has(element)) targets.set(element, { from, duration });
			}
		}
		for (const section of document.querySelectorAll('section[data-gx-surface]')) {
			const heading = section.querySelector('h2, h3');
			if (heading && !targets.has(heading)) {
				targets.set(heading, { from: { opacity: 0, y: 18 }, duration: .7 });
			}
		}

		const sections = [...targets].filter(([element]) => {
			if (!element.getClientRects().length) return false;
			for (let parent = element.parentElement; parent; parent = parent.parentElement) {
				if (targets.has(parent)) return false;
			}
			return true;
		}).sort(([left], [right]) =>
			left.compareDocumentPosition(right) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
		);

		const hero = [...document.querySelectorAll('.gx-home-copy > *')];
		const revealed = new WeakSet();
		const groups = new Map();
		const animationProps = 'transform,opacity,transformOrigin';
		let context;
		let tweens = new WeakMap();
		let heroPlayed = false;
		let refreshFrame = 0;

		function startMotion() {
			if (context || reducedMotion.matches) return;
			context = gsap.context(() => {
				if (!heroPlayed && hero.length && window.scrollY < 60) {
					heroPlayed = true;
					const intro = gsap.fromTo(hero, { opacity: 0, y: 17 }, {
						opacity: 1, y: 0, duration: .7, stagger: .075,
						ease: 'power3.out', clearProps: animationProps,
					});
					hero.forEach(element => {
						element.dataset.gxReveal = 'intro';
						tweens.set(element, intro);
					});
				}

				groups.clear();
				for (const [element, { from, duration }] of sections) {
					if (revealed.has(element) || element.getBoundingClientRect().bottom <= 0) continue;
					element.dataset.gxReveal = 'scroll';
					const group = element.closest('.gx-home-links, .gx-home-days, .row, .gx-timeline, [data-gx-surface]') || element.parentElement;
					const index = groups.get(group) || 0;
					groups.set(group, index + 1);
					const tween = gsap.fromTo(element, from, {
						opacity: 1, x: 0, y: 0, scale: 1, rotationX: 0, duration,
						delay: (index % 4) * .065,
						overwrite: 'auto', ease: 'power3.out', clearProps: animationProps,
						onComplete: () => revealed.add(element),
						scrollTrigger: { trigger: element, start: 'top 95%', once: true },
					});
					tweens.set(element, tween);
				}
			});
			ScrollTrigger.refresh();
		}

		function stopMotion() {
			if (!context) return;
			for (const [element] of sections) {
				if (element.getBoundingClientRect().top < innerHeight) revealed.add(element);
			}
			context.revert();
			context = undefined;
			tweens = new WeakMap();
		}

		function queueRefresh() {
			if (!context || refreshFrame) return;
			refreshFrame = requestAnimationFrame(() => {
				refreshFrame = 0;
				if (context) ScrollTrigger.refresh();
			});
		}

		document.addEventListener('focusin', ({ target }) => {
			const region = target.closest('[data-gx-reveal]');
			if (region) tweens.get(region)?.progress(1);
		});
		window.addEventListener('genex:motion', ({ detail }) => {
			if (detail.enabled) startMotion();
			else stopMotion();
		});
		document.fonts?.ready.then(queueRefresh);
		if ('ResizeObserver' in window) new ResizeObserver(queueRefresh).observe(document.body);
	}

	(() => {
		const showcase = document.querySelector('.gx-showcase');
		const container = showcase?.querySelector('.gx-showcase-slider');
		if (!container || !window.Swiper || container.swiper) return;

		const controls = showcase.querySelector('.gx-showcase-controls');
		const playButton = showcase.querySelector('.gx-showcase-play');
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

		function syncPlayback(swiper) {
			const playing = swiper.autoplay.running;
			if (playButton) {
				playButton.dataset.playing = String(playing);
				playButton.setAttribute(
					'aria-label',
					playing ? 'Pause background slideshow' : 'Play background slideshow'
				);
			}
			swiper.wrapperEl.setAttribute('aria-live', playing ? 'off' : 'polite');
		}

		function syncSlides(swiper) {
			swiper.slides.forEach((slide, index) => {
				slide.setAttribute('aria-hidden', String(index !== swiper.activeIndex));
			});
		}

		const swiper = new window.Swiper(container, {
			effect: 'creative',
			creativeEffect: {
				limitProgress: 2,
				prev: {
					shadow: true,
					translate: ['-25%', 0, -400],
					scale: 0.85,
					opacity: 0,
				},
				next: {
					translate: ['60%', '12%', 0],
					rotate: [0, 0, 8],
					scale: 1.15,
					opacity: 0,
				},
			},
			speed: reducedMotion.matches ? 0 : 1100,
			followFinger: !reducedMotion.matches,
			rewind: true,
			grabCursor: true,
			autoplay: {
				enabled: !reducedMotion.matches,
				delay: 7200,
				disableOnInteraction: true,
			},
			navigation: {
				prevEl: showcase.querySelector('.gx-showcase-prev'),
				nextEl: showcase.querySelector('.gx-showcase-next'),
			},
			pagination: {
				el: showcase.querySelector('.gx-showcase-pagination'),
				clickable: true,
				renderBullet(index, className) {
					return `<button type="button" class="${className}" aria-label="Show slide ${index + 1}"></button>`;
				},
			},
			a11y: {
				scrollOnFocus: false,
				slideLabelMessage: 'Slide {{index}} of {{slidesLength}}',
				itemRoleDescriptionMessage: 'slide',
			},
			on: {
				init: syncSlides,
				slideChange: syncSlides,
				autoplayStart: syncPlayback,
				autoplayStop: syncPlayback,
			},
		});

		if (controls) controls.hidden = false;
		if (playButton) playButton.hidden = reducedMotion.matches;
		syncPlayback(swiper);
		let resumeAutoplay = false;
		let carouselVisible = true;
		let siteMotionPaused = false;
		function updateCarouselMotion() {
			const paused = siteMotionPaused || reducedMotion.matches;
			swiper.params.speed = paused ? 0 : 1100;
			swiper.params.followFinger = !paused;
			if (playButton) playButton.hidden = paused;
			if (paused) swiper.autoplay.stop();
		}
		window.addEventListener('genex:motion', ({ detail }) => {
			if (!detail.enabled) resumeAutoplay = swiper.autoplay.running;
			siteMotionPaused = !detail.enabled;
			updateCarouselMotion();
			if (detail.enabled && resumeAutoplay && carouselVisible && !reducedMotion.matches) {
				swiper.autoplay.start();
			}
		});

		playButton?.addEventListener('click', () => {
			if (swiper.autoplay.running) swiper.autoplay.stop();
			else swiper.autoplay.start();
		});

		controls?.addEventListener('keydown', event => {
			if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

			event.preventDefault();
			if (event.key === 'ArrowLeft') swiper.slidePrev();
			else swiper.slideNext();
		});

		showcase.addEventListener('focusin', event => {
			if (!playButton?.contains(event.target)) swiper.autoplay.stop();
		});

		reducedMotion.addEventListener('change', updateCarouselMotion);

		if ('IntersectionObserver' in window) {
			new IntersectionObserver(([entry]) => {
				carouselVisible = entry.isIntersecting;
				if (!entry.isIntersecting) swiper.autoplay.stop();
			}).observe(showcase);
		}
	})();

	addSectionBackgrounds();
	initContentMotion();
})();
