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

        // Group for scroll animation
        const sceneGroup = new THREE.Group();
        scene.add(sceneGroup);

        // 1. Dynamic Liquid Espresso Core
        const coreGeo = new THREE.SphereGeometry(2.2, 64, 64);
        
        // Store original positions for morphing
        const posAttribute = coreGeo.attributes.position;
        const originalPositions = [];
        for (let i = 0; i < posAttribute.count; i++) {
            originalPositions.push(new THREE.Vector3(posAttribute.getX(i), posAttribute.getY(i), posAttribute.getZ(i)));
        }
        
        const coreMat = new THREE.MeshPhysicalMaterial({
            color: 0x050100, // Deepest espresso black/brown
            metalness: 0.7,
            roughness: 0.1,
            clearcoat: 1.0,
            clearcoatRoughness: 0.05,
            emissive: 0x1a0500, // Inner red/brown heat
            emissiveIntensity: 0.6
        });
        
        const coreMesh = new THREE.Mesh(coreGeo, coreMat);
        sceneGroup.add(coreMesh);

        // 2. Wireframe Energy Cage (Thermal Pressure)
        const wireGeo = new THREE.IcosahedronGeometry(2.5, 2);
        const wireMat = new THREE.MeshBasicMaterial({
            color: 0xd9774e,
            wireframe: true,
            transparent: true,
            opacity: 0.15,
            blending: THREE.AdditiveBlending
        });
        const wireMesh = new THREE.Mesh(wireGeo, wireMat);
        coreMesh.add(wireMesh); // Attach to core so they move together

        // 3. Swirling Crema/Grounds Accretion Disk (Particles)
        const diskGeo = new THREE.BufferGeometry();
        const diskCount = 4000;
        const diskPos = new Float32Array(diskCount * 3);
        const diskColor = new Float32Array(diskCount * 3);

        const colorCopper = new THREE.Color(0xd9774e);
        const colorDark = new THREE.Color(0x2a1005);

        for(let i = 0; i < diskCount; i++) {
            // Swirling disk distribution
            const radius = 3.5 + Math.random() * 5.5; // spread from r=3.5 to r=9
            const theta = Math.random() * Math.PI * 2;
            const y = (Math.random() - 0.5) * (1.5 - (radius - 3.5) * 0.15); // thicker in middle, tapers off
            
            diskPos[i*3] = radius * Math.cos(theta);
            diskPos[i*3+1] = y;
            diskPos[i*3+2] = radius * Math.sin(theta);
            
            // Color interpolation based on distance & random factor
            const mixRatio = Math.random() * 0.8 + 0.2;
            const c = colorCopper.clone().lerp(colorDark, mixRatio);
            diskColor[i*3] = c.r;
            diskColor[i*3+1] = c.g;
            diskColor[i*3+2] = c.b;
        }
        
        diskGeo.setAttribute('position', new THREE.BufferAttribute(diskPos, 3));
        diskGeo.setAttribute('color', new THREE.BufferAttribute(diskColor, 3));

        const diskMat = new THREE.PointsMaterial({
            size: 0.04,
            vertexColors: true,
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending
        });
        const diskParticles = new THREE.Points(diskGeo, diskMat);
        diskParticles.rotation.x = Math.PI * 0.15; // tilt the disk slightly
        sceneGroup.add(diskParticles);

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

            // 1. Dynamic Vertex Morphing for Liquid Core
            const positions = coreGeo.attributes.position;
            for (let i = 0; i < positions.count; i++) {
                const orig = originalPositions[i];
                // Smooth noise-like displacement using combined sine waves
                const noise = Math.sin(orig.x * 1.5 + time * 1.5) * 
                              Math.cos(orig.y * 1.5 + time * 1.2) * 
                              Math.sin(orig.z * 1.5 + time * 1.8);
                
                // Displace outward along the normal (which is proportional to orig position for a sphere)
                const displacement = 1 + noise * 0.1; // 10% vertex displacement
                
                positions.setXYZ(i, orig.x * displacement, orig.y * displacement, orig.z * displacement);
            }
            positions.needsUpdate = true;
            coreGeo.computeVertexNormals(); // Recompute for proper lighting reflections

            // Rotate core
            coreMesh.rotation.y = time * 0.15;
            coreMesh.rotation.z = time * 0.05;

            // Wireframe pulse
            const pulse = 1 + Math.sin(time * 2.5) * 0.03;
            wireMesh.scale.set(pulse, pulse, pulse);
            wireMesh.rotation.y = -time * 0.2; // Counter-rotate

            // Rotate accretion disk
            diskParticles.rotation.y = time * 0.1;

            // Parallax with mouse
            camera.position.x += (mouseTargetX * 1 - camera.position.x) * 0.02;
            camera.position.y += (mouseTargetY * 1 - camera.position.y) * 0.02;
            camera.lookAt(scene.position);

            // Ambient particles slow rotation
            particles.rotation.y = time * 0.02;
            particles.rotation.x = time * 0.01;

            renderer.render(scene, camera);
            requestAnimationFrame(animate);
        }
        animate();

        // Scroll trigger to move and fade mesh
        const isMobile = window.innerWidth < 768;
        gsap.to(sceneGroup.position, {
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
    
    // Initial Load Timeline for Navbar
    const navTl = gsap.timeline({ defaults: { ease: "power4.out" }, delay: 1.5 });
    navTl.to(".nav-logo", { opacity: 1, duration: 1 })
         .to(".nav-link", { opacity: 1, stagger: 0.1, duration: 0.8 }, "-=0.6");

    // Hero Text Scroll Animation
    // We wrap this in a setTimeout so it initializes after the preloader finishes
    setTimeout(() => {
        const heroTl = gsap.timeline({ 
            defaults: { ease: "power4.out" },
            scrollTrigger: {
                trigger: "#main-content > section:first-of-type",
                start: "top 80%",
                end: "top -20%", // Reverses when scrolled down 20% of viewport
                toggleActions: "play reverse play reverse"
            }
        });
        
        heroTl.fromTo(".hero-eyebrow", { y: -50, opacity: 0 }, { opacity: 1, y: 0, duration: 0.8 })
              .fromTo(".hero-word", 
                  { clipPath: "polygon(0 100%, 100% 100%, 100% 100%, 0 100%)", y: 50 }, 
                  { clipPath: "polygon(0 0%, 100% 0%, 100% 100%, 0 100%)", y: 0, stagger: 0.2, duration: 1.2 }, "-=0.4"
              )
              .fromTo(".hero-sub", { x: 50, opacity: 0 }, { opacity: 1, x: 0, duration: 0.8 }, "-=0.8")
              .fromTo(".hero-cta", { y: 50, opacity: 0 }, { opacity: 1, y: 0, duration: 0.8 }, "-=0.6");
              
        ScrollTrigger.refresh();
    }, 1500);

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

    // Global Text Animations
    gsap.utils.toArray('.anim-down').forEach(el => {
        gsap.fromTo(el, 
            { y: -60, opacity: 0 }, 
            { y: 0, opacity: 1, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 85%", toggleActions: "play reverse play reverse" } }
        );
    });

    gsap.utils.toArray('.anim-left').forEach(el => {
        gsap.fromTo(el, 
            { x: 60, opacity: 0 }, 
            { x: 0, opacity: 1, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 85%", toggleActions: "play reverse play reverse" } }
        );
    });

    gsap.utils.toArray('.anim-right').forEach(el => {
        gsap.fromTo(el, 
            { x: -60, opacity: 0 }, 
            { x: 0, opacity: 1, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 85%", toggleActions: "play reverse play reverse" } }
        );
    });

    gsap.utils.toArray('.anim-up').forEach(el => {
        gsap.fromTo(el, 
            { y: 60, opacity: 0 }, 
            { y: 0, opacity: 1, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 85%", toggleActions: "play reverse play reverse" } }
        );
    });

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
    const collectionTl = gsap.timeline({
        scrollTrigger: { 
            trigger: "#collection", 
            start: "top 60%", 
            toggleActions: "play reverse play reverse" 
        }
    });

    collectionTl.to(".collection-card", {
        y: 0, opacity: 1, stagger: 0.2, duration: 0.8, ease: "power3.out"
    })
    .fromTo(".collection-card h3", 
        { y: -30, opacity: 0 }, 
        { y: 0, opacity: 1, stagger: 0.2, duration: 0.6, ease: "power3.out" }, 
        "-=0.8"
    )
    .fromTo(".collection-card p", 
        { x: 40, opacity: 0 }, 
        { x: 0, opacity: 1, stagger: 0.1, duration: 0.6, ease: "power3.out" }, 
        "-=0.8"
    );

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
                toggleActions: "play reverse play reverse"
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
