document.addEventListener("DOMContentLoaded", () => {
    // 0. PRELOADER
    const preloader = document.getElementById('preloader');
    if (preloader) {
        setTimeout(() => {
            preloader.style.opacity = '0';
            setTimeout(() => {
                preloader.style.display = 'none';
            }, 1000);
        }, 1500);
    }

    gsap.registerPlugin(ScrollTrigger);

    /* =========================================================
       1. SMOOTH SCROLL (LENIS)
       ========================================================= */
    const lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        direction: 'vertical',
        gestureDirection: 'vertical',
        smooth: true,
    });

    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);

    /* =========================================================
       2. CUSTOM CURSOR & MAGNETIC EFFECT
       ========================================================= */
    const cursorDot = document.querySelector('.cursor-dot');
    const cursorOutline = document.querySelector('.cursor-outline');
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let dotX = mouseX, dotY = mouseY;
    let outlineX = mouseX, outlineY = mouseY;
    
    document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
    });
    
    gsap.ticker.add(() => {
        // Dot follows instantly
        dotX += (mouseX - dotX) * 0.5;
        dotY += (mouseY - dotY) * 0.5;
        if(cursorDot) {
            cursorDot.style.left = dotX + 'px';
            cursorDot.style.top = dotY + 'px';
        }
        
        // Outline follows with lag
        outlineX += (mouseX - outlineX) * 0.15;
        outlineY += (mouseY - outlineY) * 0.15;
        if(cursorOutline) {
            cursorOutline.style.left = outlineX + 'px';
            cursorOutline.style.top = outlineY + 'px';
        }
    });

    const interactives = document.querySelectorAll('a, button, input, .interactive-el');
    interactives.forEach(el => {
        el.addEventListener('mouseenter', () => {
            if(cursorOutline) cursorOutline.classList.add('hovered');
            if(cursorDot) cursorDot.style.opacity = '0';
        });
        el.addEventListener('mouseleave', () => {
            if(cursorOutline) cursorOutline.classList.remove('hovered');
            if(cursorDot) cursorDot.style.opacity = '1';
        });
    });

    // Magnetic Button Effect
    const magneticBtns = document.querySelectorAll('.magnetic-btn');
    magneticBtns.forEach(btn => {
        btn.addEventListener('mousemove', (e) => {
            const rect = btn.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;
            gsap.to(btn, {
                x: x * 0.4,
                y: y * 0.4,
                duration: 0.3,
                ease: "power2.out"
            });
        });
        btn.addEventListener('mouseleave', () => {
            gsap.to(btn, {
                x: 0,
                y: 0,
                duration: 0.7,
                ease: "elastic.out(1, 0.3)"
            });
        });
    });

    /* =========================================================
       3. THREE.JS ABSTRACT DARK LIQUID SCENE
       ========================================================= */
    const initThreeScene = () => {
        const canvas = document.getElementById('hero-canvas');
        if(!canvas) return;
        const scene = new THREE.Scene();
        // We use a dark background color or transparent
        scene.background = new THREE.Color('#050505');
        // Optional fog to blend edges
        scene.fog = new THREE.FogExp2('#050505', 0.05);

        const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
        camera.position.set(0, 0, 10);

        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        // Lights
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        scene.add(ambientLight);

        // Main copper spot light
        const spotLight = new THREE.SpotLight(0xd9774e, 3);
        spotLight.position.set(5, 5, 5);
        spotLight.angle = Math.PI / 4;
        spotLight.penumbra = 0.8;
        scene.add(spotLight);

        // Cold rim light
        const rimLight = new THREE.PointLight(0x4a6b8c, 2);
        rimLight.position.set(-5, -5, -5);
        scene.add(rimLight);

        // Abstract Liquid Shape (TorusKnot)
        const geometry = new THREE.TorusKnotGeometry(2, 0.6, 200, 64);
        
        const material = new THREE.MeshPhysicalMaterial({
            color: 0x0a0503,
            metalness: 0.9,
            roughness: 0.2,
            clearcoat: 1.0,
            clearcoatRoughness: 0.1,
            emissive: 0x050201
        });

        const liquidMesh = new THREE.Mesh(geometry, material);
        scene.add(liquidMesh);

        // Floating particles
        const partGeo = new THREE.BufferGeometry();
        const partCount = 300;
        const posArr = new Float32Array(partCount * 3);
        for(let i=0; i<partCount; i++) {
            posArr[i*3] = (Math.random() - 0.5) * 20;
            posArr[i*3+1] = (Math.random() - 0.5) * 20;
            posArr[i*3+2] = (Math.random() - 0.5) * 10 - 5;
        }
        partGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
        const partMat = new THREE.PointsMaterial({
            color: 0xd9774e,
            size: 0.05,
            transparent: true,
            opacity: 0.4,
            blending: THREE.AdditiveBlending
        });
        const particles = new THREE.Points(partGeo, partMat);
        scene.add(particles);

        // Animation
        const clock = new THREE.Clock();
        let mouseTargetX = 0;
        let mouseTargetY = 0;

        document.addEventListener('mousemove', (e) => {
            mouseTargetX = (e.clientX / window.innerWidth) * 2 - 1;
            mouseTargetY = -(e.clientY / window.innerHeight) * 2 + 1;
        });

        function animate() {
            const time = clock.getElapsedTime();

            // Rotate main object
            liquidMesh.rotation.y = time * 0.1;
            liquidMesh.rotation.x = time * 0.05;
            liquidMesh.rotation.z = time * 0.08;

            // Morphing effect by scaling sine wave
            const scale = 1 + Math.sin(time * 0.5) * 0.05;
            liquidMesh.scale.set(scale, scale, scale);

            // Parallax with mouse
            camera.position.x += (mouseTargetX * 1 - camera.position.x) * 0.02;
            camera.position.y += (mouseTargetY * 1 - camera.position.y) * 0.02;
            camera.lookAt(scene.position);

            // Rotate particles
            particles.rotation.y = time * 0.02;

            renderer.render(scene, camera);
            requestAnimationFrame(animate);
        }
        animate();

        // Scroll trigger to move and fade mesh
        const isMobile = window.innerWidth < 768;
        gsap.to(liquidMesh.position, {
            y: isMobile ? -5 : -3,
            x: isMobile ? 0 : 5,
            scrollTrigger: {
                trigger: "body",
                start: "top top",
                end: "1500px top",
                scrub: 1
            }
        });

        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });
    };
    initThreeScene();


    /* =========================================================
       4. GSAP ANIMATIONS
       ========================================================= */
    
    // Initial Load Timeline
    // Adjust delay slightly to account for preloader
    const tl = gsap.timeline({ defaults: { ease: "power4.out" }, delay: 1.5 });
    
    tl.to(".nav-logo", { opacity: 1, duration: 1 })
      .to(".nav-link", { opacity: 1, stagger: 0.1, duration: 0.8 }, "-=0.6")
      .to(".hero-eyebrow", { opacity: 1, y: 0, duration: 0.8 }, "-=0.4")
      .fromTo(".hero-word", 
          { clipPath: "polygon(0 100%, 100% 100%, 100% 100%, 0 100%)", y: 50 }, 
          { clipPath: "polygon(0 0%, 100% 0%, 100% 100%, 0 100%)", y: 0, stagger: 0.2, duration: 1.2 }, "-=0.6"
      )
      .to(".hero-sub", { opacity: 1, y: 0, duration: 0.8 }, "-=0.8")
      .to(".hero-cta", { opacity: 1, y: 0, duration: 0.8 }, "-=0.6");

    // Navbar Glass Effect
    window.addEventListener('scroll', () => {
        const nav = document.getElementById('navbar');
        if(!nav) return;
        if (window.scrollY > 50) {
            nav.classList.add('glass-nav');
            nav.classList.replace('py-6', 'py-4');
        } else {
            nav.classList.remove('glass-nav');
            nav.classList.replace('py-4', 'py-6');
        }
    });

    // Marquee
    gsap.to(".marquee-content", {
        xPercent: -33.33,
        ease: "none",
        duration: 15,
        repeat: -1
    });

    // Philosophy Parallax
    gsap.fromTo(".phil-text", 
        { y: 50, opacity: 0 }, 
        { y: 0, opacity: 1, duration: 1, scrollTrigger: { trigger: "#philosophy", start: "top 70%" } }
    );

    // Collection 3D Cards
    // 1. Tilt
    document.querySelectorAll('.card-perspective').forEach(wrapper => {
        const inner = wrapper.querySelector('.card-inner');
        wrapper.addEventListener('mousemove', e => {
            const rect = wrapper.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            const rotateX = ((y - centerY) / centerY) * -10; 
            const rotateY = ((x - centerX) / centerX) * 10;
            gsap.to(inner, { rotateX: rotateX, rotateY: rotateY, duration: 0.3, ease: "power2.out" });
        });
        wrapper.addEventListener('mouseleave', () => {
            gsap.to(inner, { rotateX: 0, rotateY: 0, duration: 0.6, ease: "back.out(1.5)" });
        });
    });

    // 2. Entrance
    gsap.to(".collection-card", {
        y: 0, opacity: 1, stagger: 0.2, duration: 1, ease: "power3.out",
        scrollTrigger: { trigger: "#collection", start: "top 60%" }
    });

    // Timeline Process Animation
    const timelineSteps = document.querySelectorAll('.timeline-step');
    
    gsap.to(".timeline-progress", {
        scaleY: 1,
        ease: "none",
        scrollTrigger: {
            trigger: "#process",
            start: "top 50%",
            end: "bottom 80%",
            scrub: true
        }
    });

    timelineSteps.forEach((step, i) => {
        gsap.from(step, {
            y: 50, opacity: 0, duration: 0.8,
            scrollTrigger: {
                trigger: step,
                start: "top 75%",
            }
        });
    });

    // Mobile Menu Logic
    const menuToggle = document.getElementById('menu-toggle');
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileLinks = document.querySelectorAll('.mobile-link');
    let menuOpen = false;

    const toggleMenu = () => {
        if(!menuOpen) {
            mobileMenu.style.display = 'flex';
            gsap.fromTo(mobileMenu, { opacity: 0, clipPath: "circle(0% at 100% 0)" }, { opacity: 1, clipPath: "circle(150% at 100% 0)", duration: 0.6, ease: "power3.inOut" });
            gsap.fromTo(mobileLinks, { y: 20, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, delay: 0.3, duration: 0.4 });
            menuToggle.innerHTML = '<svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="square" stroke-linejoin="miter" stroke-width="1.5" d="M6 18L18 6M6 6l12 12"></path></svg>';
            menuOpen = true;
            lenis.stop();
        } else {
            gsap.to(mobileMenu, { opacity: 0, clipPath: "circle(0% at 100% 0)", duration: 0.5, ease: "power3.inOut", onComplete: () => { mobileMenu.style.display = 'none'; } });
            menuToggle.innerHTML = '<svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="square" stroke-linejoin="miter" stroke-width="1.5" d="M4 7h16M4 12h16M4 17h16"></path></svg>';
            menuOpen = false;
            lenis.start();
        }
    };

    if(menuToggle) {
        menuToggle.addEventListener('click', toggleMenu);
    }
    mobileLinks.forEach(link => link.addEventListener('click', () => {
        if(menuOpen) toggleMenu();
        const target = document.querySelector(link.getAttribute('href'));
        if(target) lenis.scrollTo(target);
    }));

    document.querySelectorAll('.nav-link[href^="#"]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const target = document.querySelector(link.getAttribute('href'));
            if(target) lenis.scrollTo(target);
        });
    });
});
