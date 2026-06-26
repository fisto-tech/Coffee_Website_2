/**
 * sections.js — Obsidian Coffee
 * Three.js Instanced Mesh Bean Universe + Section Animations
 */

/* ======================================================
   WAIT FOR DOM + LIBRARIES
   ====================================================== */
document.addEventListener('DOMContentLoaded', () => {

    /* ======================================================
       1. THREE.JS INSTANCED MESH BEAN UNIVERSE
       ====================================================== */
    const initBeanUniverse = () => {
        const section = document.getElementById('bean-universe');
        if (!section) return;

        // ---- Canvas Setup ----
        const canvas = document.getElementById('bean-canvas');
        if (!canvas) return;

        // Position the bean canvas to cover the bean-universe section
        const updateCanvasPosition = () => {
            const rect = section.getBoundingClientRect();
            const scrollY = window.pageYOffset || document.documentElement.scrollTop;
            canvas.style.position = 'absolute';
            canvas.style.top = (rect.top + scrollY) + 'px';
            canvas.style.left = '0';
            canvas.style.width = '100vw';
            canvas.style.height = section.offsetHeight + 'px';
            canvas.style.zIndex = '5';
            canvas.style.pointerEvents = 'none';
        };
        updateCanvasPosition();

        // Override: make section relative, canvas inside it
        section.style.position = 'relative';
        canvas.style.position = 'absolute';
        canvas.style.top = '0';
        canvas.style.left = '0';
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.zIndex = '1';
        canvas.style.pointerEvents = 'auto'; // allow mouse interaction on canvas

        // Move canvas inside section
        section.appendChild(canvas);

        // ---- Three.js Scene ----
        const scene = new THREE.Scene();
        scene.background = new THREE.Color('#030303');
        scene.fog = new THREE.FogExp2('#030303', 0.035);

        const W = section.offsetWidth;
        const H = section.offsetHeight;

        const camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 200);
        camera.position.set(0, 0, 28);

        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
        renderer.setSize(W, H);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.shadowMap.enabled = true;

        // ---- Lighting ----
        const ambientLight = new THREE.AmbientLight(0x1a0a04, 2.0);
        scene.add(ambientLight);

        // Copper key light
        const keyLight = new THREE.PointLight(0xd9774e, 8, 60);
        keyLight.position.set(8, 8, 12);
        scene.add(keyLight);

        // Cold fill light
        const fillLight = new THREE.PointLight(0x2a4060, 4, 40);
        fillLight.position.set(-10, -5, 10);
        scene.add(fillLight);

        // Rim light
        const rimLight = new THREE.DirectionalLight(0xf2a679, 1.5);
        rimLight.position.set(0, -10, -5);
        scene.add(rimLight);

        // Mouse-following spotlight
        const mouseSpot = new THREE.PointLight(0xd9774e, 6, 25);
        mouseSpot.position.set(0, 0, 15);
        scene.add(mouseSpot);

        // ---- Instanced Mesh: Coffee Beans ----
        const BEAN_COUNT = 8000;

        // Coffee bean geometry: use a flattened sphere + torus for crease
        const beanGeo = new THREE.SphereGeometry(0.18, 10, 8);
        // Flatten slightly along one axis to look like a bean
        beanGeo.applyMatrix4(new THREE.Matrix4().makeScale(1.0, 0.65, 1.35));

        const beanMat = new THREE.MeshPhysicalMaterial({
            color: 0x1a0a02,
            metalness: 0.15,
            roughness: 0.7,
            clearcoat: 0.6,
            clearcoatRoughness: 0.3,
            emissive: 0x0a0300,
            emissiveIntensity: 0.3
        });

        const instancedBeans = new THREE.InstancedMesh(beanGeo, beanMat, BEAN_COUNT);
        instancedBeans.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        scene.add(instancedBeans);

        // Crease line geometry (torus on each bean, also instanced)
        const creaseGeo = new THREE.TorusGeometry(0.1, 0.015, 6, 16);
        creaseGeo.applyMatrix4(new THREE.Matrix4().makeScale(1.0, 0.3, 1.0));

        const creaseMat = new THREE.MeshPhysicalMaterial({
            color: 0x0d0500,
            metalness: 0.1,
            roughness: 0.9,
        });

        const instancedCrease = new THREE.InstancedMesh(creaseGeo, creaseMat, BEAN_COUNT);
        instancedCrease.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        scene.add(instancedCrease);

        // ---- Initial bean data ----
        const beanData = [];
        const dummy = new THREE.Object3D();
        const dummy2 = new THREE.Object3D();

        // Spawn in layered spherical formation
        for (let i = 0; i < BEAN_COUNT; i++) {
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            const r = 5 + Math.random() * 18; // spread across depth

            // Galaxy-spiral distribution for more visual interest
            const spiralAngle = Math.random() * Math.PI * 2;
            const spiralR = Math.sqrt(Math.random()) * 22;
            const layer = Math.random();

            let x, y, z;
            if (layer < 0.4) {
                // Flat disk layer
                x = Math.cos(spiralAngle) * spiralR + (Math.random() - 0.5) * 3;
                y = (Math.random() - 0.5) * 4;
                z = Math.sin(spiralAngle) * spiralR * 0.5 - 5;
            } else if (layer < 0.7) {
                // Spherical cluster
                x = Math.sin(phi) * Math.cos(theta) * r;
                y = Math.sin(phi) * Math.sin(theta) * r;
                z = Math.cos(phi) * r - 5;
            } else {
                // Random scatter
                x = (Math.random() - 0.5) * 40;
                y = (Math.random() - 0.5) * 25;
                z = (Math.random() - 0.5) * 20 - 5;
            }

            const rotX = Math.random() * Math.PI * 2;
            const rotY = Math.random() * Math.PI * 2;
            const rotZ = Math.random() * Math.PI * 2;
            const speed = 0.15 + Math.random() * 0.45;
            const phase = Math.random() * Math.PI * 2;
            const scale = 0.6 + Math.random() * 0.8;

            beanData.push({ x, y, z, rotX, rotY, rotZ, speed, phase, scale, ox: x, oy: y, oz: z });

            dummy.position.set(x, y, z);
            dummy.rotation.set(rotX, rotY, rotZ);
            dummy.scale.setScalar(scale);
            dummy.updateMatrix();
            instancedBeans.setMatrixAt(i, dummy.matrix);

            // Crease follows bean
            dummy2.position.set(x, y, z);
            dummy2.rotation.set(rotX + Math.PI / 2, rotY, rotZ);
            dummy2.scale.setScalar(scale);
            dummy2.updateMatrix();
            instancedCrease.setMatrixAt(i, dummy2.matrix);
        }
        instancedBeans.instanceMatrix.needsUpdate = true;
        instancedCrease.instanceMatrix.needsUpdate = true;

        // ---- Background star particles (instanced) ----
        const STAR_COUNT = 1500;
        const starGeo = new THREE.SphereGeometry(0.025, 4, 4);
        const starMat = new THREE.MeshBasicMaterial({
            color: 0xd9774e,
            transparent: true,
            opacity: 0.25
        });
        const stars = new THREE.InstancedMesh(starGeo, starMat, STAR_COUNT);
        const dummyStar = new THREE.Object3D();
        const starPositions = [];
        for (let i = 0; i < STAR_COUNT; i++) {
            const sx = (Math.random() - 0.5) * 80;
            const sy = (Math.random() - 0.5) * 50;
            const sz = (Math.random() - 0.5) * 30 - 10;
            starPositions.push({ x: sx, y: sy, z: sz, phase: Math.random() * Math.PI * 2 });
            dummyStar.position.set(sx, sy, sz);
            dummyStar.updateMatrix();
            stars.setMatrixAt(i, dummyStar.matrix);
        }
        stars.instanceMatrix.needsUpdate = true;
        scene.add(stars);

        // ---- Mouse interactivity ----
        let mouseNDCX = 0;
        let mouseNDCY = 0;
        let targetMouseX = 0;
        let targetMouseY = 0;

        canvas.addEventListener('mousemove', (e) => {
            const rect = canvas.getBoundingClientRect();
            mouseNDCX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            mouseNDCY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        });

        canvas.addEventListener('mouseleave', () => {
            mouseNDCX = 0;
            mouseNDCY = 0;
        });

        // ---- Animation Loop ----
        const clock = new THREE.Clock();

        const animate = () => {
            requestAnimationFrame(animate);
            const elapsed = clock.getElapsedTime();

            // Smooth mouse follow
            targetMouseX += (mouseNDCX - targetMouseX) * 0.04;
            targetMouseY += (mouseNDCY - targetMouseY) * 0.04;

            // Camera gentle drift + mouse parallax
            camera.position.x = targetMouseX * 4;
            camera.position.y = targetMouseY * 2.5;
            camera.lookAt(0, 0, 0);

            // Mouse spotlight follows cursor in 3D
            mouseSpot.position.x = targetMouseX * 12;
            mouseSpot.position.y = targetMouseY * 8;
            mouseSpot.position.z = 14;

            // Animate each bean instance
            for (let i = 0; i < BEAN_COUNT; i++) {
                const d = beanData[i];

                // Wave / breathe motion
                const waveY = Math.sin(elapsed * d.speed + d.phase) * 0.8;
                const waveX = Math.cos(elapsed * d.speed * 0.7 + d.phase + 1.2) * 0.5;

                // Gentle rotation
                const rX = d.rotX + elapsed * d.speed * 0.3;
                const rY = d.rotY + elapsed * d.speed * 0.5;
                const rZ = d.rotZ + elapsed * d.speed * 0.2;

                // Mouse repulsion: beans near mouse flee
                const mx = targetMouseX * 22;
                const my = targetMouseY * 14;
                const dx = d.ox - mx;
                const dy = d.oy - my;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const repulse = Math.max(0, 1 - dist / 8) * 3;
                const nx = d.ox + waveX + (dx / (dist + 0.01)) * repulse;
                const ny = d.oy + waveY + (dy / (dist + 0.01)) * repulse;

                dummy.position.set(nx, ny, d.oz);
                dummy.rotation.set(rX, rY, rZ);
                dummy.scale.setScalar(d.scale);
                dummy.updateMatrix();
                instancedBeans.setMatrixAt(i, dummy.matrix);

                dummy2.position.set(nx, ny, d.oz);
                dummy2.rotation.set(rX + Math.PI / 2, rY, rZ);
                dummy2.scale.setScalar(d.scale);
                dummy2.updateMatrix();
                instancedCrease.setMatrixAt(i, dummy2.matrix);
            }
            instancedBeans.instanceMatrix.needsUpdate = true;
            instancedCrease.instanceMatrix.needsUpdate = true;

            // Animate stars: twinkle
            for (let i = 0; i < STAR_COUNT; i++) {
                const sp = starPositions[i];
                const alpha = 0.1 + Math.abs(Math.sin(elapsed * 0.8 + sp.phase)) * 0.4;
                dummyStar.position.set(sp.x, sp.y, sp.z);
                dummyStar.scale.setScalar(0.8 + Math.sin(elapsed + sp.phase) * 0.3);
                dummyStar.updateMatrix();
                stars.setMatrixAt(i, dummyStar.matrix);
            }
            stars.instanceMatrix.needsUpdate = true;

            // Rotate key light in orbit for dramatic lighting sweep
            keyLight.position.x = Math.sin(elapsed * 0.25) * 12;
            keyLight.position.y = Math.cos(elapsed * 0.2) * 8;
            keyLight.position.z = 12 + Math.sin(elapsed * 0.15) * 3;

            renderer.render(scene, camera);
        };
        animate();

        // Resize handling
        const onResize = () => {
            const newW = section.offsetWidth;
            const newH = section.offsetHeight;
            camera.aspect = newW / newH;
            camera.updateProjectionMatrix();
            renderer.setSize(newW, newH);
        };
        window.addEventListener('resize', onResize);
    };

    initBeanUniverse();


    /* ======================================================
       2. ANIMATED STAT COUNTERS
       ====================================================== */
    const initStatCounters = () => {
        const counters = document.querySelectorAll('.stat-counter');
        if (!counters.length) return;

        const animateCounter = (el) => {
            const target = parseInt(el.getAttribute('data-target'));
            const suffix = el.getAttribute('data-suffix') || '';
            const duration = 2000;
            const startTime = performance.now();

            const update = (currentTime) => {
                const elapsed = currentTime - startTime;
                const progress = Math.min(elapsed / duration, 1);
                // Ease out cubic
                const eased = 1 - Math.pow(1 - progress, 3);
                const current = Math.round(eased * target);
                el.textContent = current + suffix;
                if (progress < 1) {
                    requestAnimationFrame(update);
                }
            };
            requestAnimationFrame(update);
        };

        // Use IntersectionObserver to trigger when visible
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    animateCounter(entry.target);
                } else {
                    // Reset to 0 when out of view so it counts up again next time
                    entry.target.textContent = "0" + (entry.target.getAttribute('data-suffix') || '');
                }
            });
        }, { threshold: 0.1 });

        counters.forEach(c => observer.observe(c));
    };

    initStatCounters();


    /* ======================================================
       3. STATS SECTION ENTRANCE ANIMATIONS
       ====================================================== */
    const initStatsAnimations = () => {
        const statItems = document.querySelectorAll('.stat-item');
        if (!statItems.length || typeof gsap === 'undefined') return;

        gsap.fromTo(statItems,
            { y: 50, opacity: 0 },
            {
                y: 0,
                opacity: 1,
                stagger: 0.15,
                duration: 1.2,
                ease: 'power3.out',
                scrollTrigger: {
                    trigger: '#stats',
                    start: 'top 65%'
                }
            }
        );
    };
    initStatsAnimations();


    /* ======================================================
       4. BEAN UNIVERSE HEADLINE ANIMATIONS
       ====================================================== */
    const initBeanHeadlines = () => {
        const headlines = document.querySelectorAll('.bean-headline');
        if (!headlines.length || typeof gsap === 'undefined') return;

        headlines.forEach((el) => {
            const delay = parseFloat(el.getAttribute('data-delay') || 0);
            gsap.fromTo(el,
                { y: 30, opacity: 0 },
                {
                    y: 0,
                    opacity: 1,
                    duration: 1.2,
                    delay: delay,
                    ease: 'power3.out',
                    scrollTrigger: {
                        trigger: '#bean-universe',
                        start: 'top 70%'
                    }
                }
            );
        });
    };
    initBeanHeadlines();


    /* ======================================================
       5. TESTIMONIAL CARDS — 3D TILT + ENTRANCE ANIMATIONS
       ====================================================== */
    const initTestimonialCards = () => {
        const cards = document.querySelectorAll('.testimonial-card');
        if (!cards.length) return;

        // 3D Tilt effect on mousemove
        cards.forEach(card => {
            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const cx = rect.width / 2;
                const cy = rect.height / 2;
                const rotX = ((y - cy) / cy) * -6;
                const rotY = ((x - cx) / cx) * 6;

                card.style.transform = `perspective(1200px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(8px)`;
                card.style.transition = 'transform 0.1s ease-out';
            });

            card.addEventListener('mouseleave', () => {
                card.style.transform = 'perspective(1200px) rotateX(0deg) rotateY(0deg) translateZ(0px)';
                card.style.transition = 'transform 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
            });
        });

        // Entrance animation
        if (typeof gsap !== 'undefined') {
            gsap.fromTo(cards,
                { y: 60, opacity: 0 },
                {
                    y: 0,
                    opacity: 1,
                    stagger: 0.1,
                    duration: 1.0,
                    ease: 'power3.out',
                    scrollTrigger: {
                        trigger: '#customers',
                        start: 'top 65%'
                    }
                }
            );

            // Header entrance
            gsap.fromTo('#customers .max-w-\\[1600px\\] > div:first-child',
                { x: -50, opacity: 0 },
                {
                    x: 0,
                    opacity: 1,
                    duration: 1.2,
                    ease: 'power3.out',
                    scrollTrigger: {
                        trigger: '#customers',
                        start: 'top 70%'
                    }
                }
            );
        }
    };
    initTestimonialCards();


    /* ======================================================
       6. CUSTOMER AVATAR PULSE RING EFFECT
       ====================================================== */
    const initAvatarEffects = () => {
        const avatars = document.querySelectorAll('.customer-avatar');
        avatars.forEach((avatar, i) => {
            // Create pulse ring
            const ring = document.createElement('div');
            ring.style.cssText = `
                position: absolute;
                inset: -3px;
                border-radius: 50%;
                border: 1px solid rgba(217, 119, 78, 0.4);
                opacity: 0;
                transform: scale(1);
                pointer-events: none;
            `;
            avatar.style.position = 'relative';
            avatar.appendChild(ring);

            // Pulse animation
            const pulseRing = () => {
                ring.style.transition = 'none';
                ring.style.opacity = '0.8';
                ring.style.transform = 'scale(1)';
                
                requestAnimationFrame(() => {
                    ring.style.transition = 'opacity 1s ease-out, transform 1s ease-out';
                    ring.style.opacity = '0';
                    ring.style.transform = 'scale(1.8)';
                });
            };

            // Stagger the pulses
            setInterval(() => {
                pulseRing();
            }, 2500 + i * 400);
        });
    };
    initAvatarEffects();


    /* ======================================================
       7. FLOATING PARTICLE BACKGROUND FOR STATS SECTION
       ====================================================== */
    const initStatParticles = () => {
        const section = document.getElementById('stats');
        if (!section) return;

        const canvas = document.createElement('canvas');
        canvas.style.cssText = `
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 0;
            opacity: 0.4;
        `;
        section.style.position = 'relative';
        section.insertBefore(canvas, section.firstChild);

        const ctx = canvas.getContext('2d');
        const resize = () => {
            canvas.width = section.offsetWidth;
            canvas.height = section.offsetHeight;
        };
        resize();
        window.addEventListener('resize', resize);

        // Simple 2D particle system for stats section
        const particles = Array.from({ length: 60 }, () => ({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            r: 0.5 + Math.random() * 1.5,
            vx: (Math.random() - 0.5) * 0.3,
            vy: (Math.random() - 0.5) * 0.3,
            alpha: 0.1 + Math.random() * 0.3,
            pulsePhase: Math.random() * Math.PI * 2
        }));

        let animFrame;
        let t = 0;

        const drawParticles = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            t += 0.01;

            particles.forEach(p => {
                p.x += p.vx;
                p.y += p.vy;
                if (p.x < 0) p.x = canvas.width;
                if (p.x > canvas.width) p.x = 0;
                if (p.y < 0) p.y = canvas.height;
                if (p.y > canvas.height) p.y = 0;

                const pulse = p.alpha + Math.sin(t + p.pulsePhase) * 0.1;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(217, 119, 78, ${pulse})`;
                ctx.fill();
            });

            // Draw subtle connection lines
            for (let i = 0; i < particles.length; i++) {
                for (let j = i + 1; j < particles.length; j++) {
                    const dx = particles[i].x - particles[j].x;
                    const dy = particles[i].y - particles[j].y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < 120) {
                        ctx.beginPath();
                        ctx.moveTo(particles[i].x, particles[i].y);
                        ctx.lineTo(particles[j].x, particles[j].y);
                        ctx.strokeStyle = `rgba(217, 119, 78, ${0.05 * (1 - dist / 120)})`;
                        ctx.lineWidth = 0.5;
                        ctx.stroke();
                    }
                }
            }

            animFrame = requestAnimationFrame(drawParticles);
        };

        // Only run when section is visible
        const obs = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    drawParticles();
                } else {
                    cancelAnimationFrame(animFrame);
                }
            });
        }, { threshold: 0.1 });
        obs.observe(section);
    };

    initStatParticles();


    /* ======================================================
       8. TRUST BAR ENTRANCE ANIMATION
       ====================================================== */
    const initTrustBar = () => {
        if (typeof gsap === 'undefined') return;

        gsap.fromTo('.testimonial-card',
            {},
            {
                scrollTrigger: {
                    trigger: '#customers',
                    start: 'bottom 80%',
                    onEnter: () => {
                        document.querySelectorAll('.flex.-space-x-3 > div').forEach((el, i) => {
                            setTimeout(() => {
                                el.style.transform = 'translateY(-4px)';
                                el.style.transition = 'transform 0.3s ease';
                                setTimeout(() => {
                                    el.style.transform = 'translateY(0)';
                                }, 300);
                            }, i * 80);
                        });
                    }
                }
            }
        );
    };
    initTrustBar();

});
