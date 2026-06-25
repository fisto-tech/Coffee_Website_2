/**
 * interactive.js — Obsidian Coffee
 * Section A: Particle Morph  — 6,000 particles, mouse vortex, shape morphing
 * Section B: Roast Chamber   — draggable drum, 400 instanced beans, heat UI
 */

// Wait for full page load to ensure layout is computed
window.addEventListener('load', () => {

    /* ============================================================
       SECTION A — PARTICLE MORPH
       • 6,000 particles in THREE.Points with PointsMaterial
       • Three shape targets: Sphere, Torus, Galaxy spiral
       • Spring-physics interpolation between shapes
       • Mouse cursor creates a gravity vortex in real time
       • Colors shift per-shape (copper / ice-blue / warm-white)
    ============================================================ */
    (function initParticleMorph() {
        const section    = document.getElementById('particle-morph');
        const container  = document.getElementById('morph-canvas-container');
        if (!section || !container) return;

        /* --- Canvas creation --- */
        const canvas = document.getElementById('morph-canvas');
        if (!canvas) return;
        canvas.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;';
        container.appendChild(canvas);

        const W = () => section.offsetWidth  || window.innerWidth;
        const H = () => section.offsetHeight || window.innerHeight;

        /* --- Renderer --- */
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(W(), H());
        renderer.setClearColor(0x020202, 1);

        const scene  = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(60, W() / H(), 0.1, 300);
        camera.position.set(0, 0, 20);

        /* --- Shape target generators --- */
        const N = 6000;

        const makeSphere = (r = 7) => {
            const p = new Float32Array(N * 3);
            for (let i = 0; i < N; i++) {
                const theta = Math.random() * Math.PI * 2;
                const phi   = Math.acos(2 * Math.random() - 1);
                p[i*3]   = r * Math.sin(phi) * Math.cos(theta);
                p[i*3+1] = r * Math.sin(phi) * Math.sin(theta);
                p[i*3+2] = r * Math.cos(phi);
            }
            return p;
        };

        const makeTorus = (R = 6, r = 2.5) => {
            const p = new Float32Array(N * 3);
            for (let i = 0; i < N; i++) {
                const u = Math.random() * Math.PI * 2;
                const v = Math.random() * Math.PI * 2;
                p[i*3]   = (R + r * Math.cos(v)) * Math.cos(u);
                p[i*3+1] = (R + r * Math.cos(v)) * Math.sin(u);
                p[i*3+2] = r * Math.sin(v);
            }
            return p;
        };

        const makeGalaxy = () => {
            const p = new Float32Array(N * 3);
            const arms = 3;
            for (let i = 0; i < N; i++) {
                const t   = Math.pow(Math.random(), 0.5);
                const arm = Math.floor(Math.random() * arms);
                const ang = (arm / arms) * Math.PI * 2 + t * Math.PI * 3.5;
                const r   = t * 10;
                const spread = r * 0.4;
                p[i*3]   = r * Math.cos(ang) + (Math.random() - 0.5) * spread;
                p[i*3+1] = (Math.random() - 0.5) * spread * 0.5;
                p[i*3+2] = r * Math.sin(ang) + (Math.random() - 0.5) * spread;
            }
            return p;
        };

        const shapes      = [makeSphere(), makeTorus(), makeGalaxy()];
        const shapeColors = [
            new THREE.Color(0xd9774e),  // copper
            new THREE.Color(0x55aaff),  // ice blue
            new THREE.Color(0xfff0cc),  // warm white/gold
        ];

        /* --- BufferGeometry + PointsMaterial --- */
        const positions = new Float32Array(shapes[0]); // live positions
        const colors    = new Float32Array(N * 3);
        const velocity  = new Float32Array(N * 3);

        // Init colors to copper
        for (let i = 0; i < N; i++) {
            colors[i*3]   = shapeColors[0].r + (Math.random() - 0.5) * 0.12;
            colors[i*3+1] = shapeColors[0].g + (Math.random() - 0.5) * 0.06;
            colors[i*3+2] = shapeColors[0].b + (Math.random() - 0.5) * 0.04;
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('color',    new THREE.BufferAttribute(colors, 3));

        // PointsMaterial — NO shader code, definitely works
        const mat = new THREE.PointsMaterial({
            size:         0.12,
            vertexColors: true,
            blending:     THREE.AdditiveBlending,
            transparent:  true,
            opacity:      0.88,
            depthWrite:   false,
            sizeAttenuation: true,
        });

        const points = new THREE.Points(geo, mat);
        scene.add(points);

        /* --- Morphing state --- */
        let targetIdx    = 0;
        let target       = shapes[0];
        let startPos     = new Float32Array(positions);
        let morphT       = 1; // starts complete (no morph in progress)
        let targetColor  = shapeColors[0].clone();
        let startColor   = shapeColors[0].clone();

        const startMorph = (idx) => {
            targetIdx   = idx;
            target      = shapes[idx];
            startPos    = new Float32Array(positions); // snapshot current
            startColor  = targetColor.clone();
            targetColor = shapeColors[idx].clone();
            morphT      = 0;
            // Update button UI
            document.querySelectorAll('.morph-shape-btn').forEach((b, i) => {
                if (i === idx) {
                    b.style.borderColor = 'rgba(217,119,78,0.6)';
                    b.style.color = '#d9774e';
                    b.style.background = 'rgba(217,119,78,0.08)';
                } else {
                    b.style.borderColor = 'rgba(255,255,255,0.2)';
                    b.style.color = '#808080';
                    b.style.background = 'transparent';
                }
            });
        };

        // Button listeners
        document.querySelectorAll('.morph-shape-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                startMorph(parseInt(btn.getAttribute('data-shape')));
            });
        });

        /* --- Mouse interaction --- */
        let mouseX = 9999, mouseY = 9999; // world units, off-screen initially
        let isDragging = false;
        let dragSign   = 1; // +1 = attract, -1 = repel

        const unprojectMouse = (ex, ey) => {
            const r    = canvas.getBoundingClientRect();
            const ndcX = ((ex - r.left) / r.width)  * 2 - 1;
            const ndcY =-((ey - r.top)  / r.height) * 2 + 1;
            // Unproject to z=0 plane
            const vec = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(camera);
            const dir = vec.sub(camera.position).normalize();
            const t   = -camera.position.z / dir.z;
            const wp  = camera.position.clone().addScaledVector(dir, t);
            mouseX = wp.x;
            mouseY = wp.y;
        };

        section.addEventListener('mousemove', e => unprojectMouse(e.clientX, e.clientY));
        section.addEventListener('mouseleave', () => { mouseX = 9999; mouseY = 9999; });
        section.addEventListener('mousedown',  e => { isDragging = true;  dragSign = e.button === 2 ? -1 : 1; });
        window.addEventListener('mouseup',     () => { isDragging = false; });
        section.addEventListener('contextmenu', e => e.preventDefault());

        /* --- Auto-cycle shapes --- */
        let autoTimer = 0;
        setInterval(() => {
            const r = section.getBoundingClientRect();
            if (r.top < window.innerHeight && r.bottom > 0) {
                autoTimer++;
                if (autoTimer >= 8) { autoTimer = 0; startMorph((targetIdx + 1) % 3); }
            }
        }, 1000);

        /* --- GSAP entrance animation --- */
        if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
            ScrollTrigger.create({
                trigger: '#particle-morph',
                start: 'top 65%',
                onEnter: () => {
                    gsap.fromTo('.morph-label',
                        { y: 30, opacity: 0 },
                        { y: 0, opacity: 1, stagger: 0.12, duration: 1.1, ease: 'power3.out' }
                    );
                }
            });
        }

        /* --- Animation loop --- */
        const clock   = new THREE.Clock();
        const SPRING  = 0.055;
        const DAMP    = 0.84;
        const REACH   = 6.0;    // mouse influence radius (world units)
        const FORCE   = 1.6;

        const posAttr = geo.attributes.position;
        const colAttr = geo.attributes.color;

        const animate = () => {
            requestAnimationFrame(animate);
            const elapsed = clock.getElapsedTime();

            // Advance morph
            if (morphT < 1) morphT = Math.min(morphT + 0.008, 1);
            const eased = morphT < 0.5
                ? 4 * morphT * morphT * morphT
                : 1 - Math.pow(-2 * morphT + 2, 3) / 2; // ease-in-out cubic

            // Per-particle color lerp
            const cr = startColor.r + (targetColor.r - startColor.r) * eased;
            const cg = startColor.g + (targetColor.g - startColor.g) * eased;
            const cb = startColor.b + (targetColor.b - startColor.b) * eased;

            for (let i = 0; i < N; i++) {
                const i3 = i * 3;
                const cx = posAttr.array[i3];
                const cy = posAttr.array[i3+1];
                const cz = posAttr.array[i3+2];

                // Spring toward morph target (blending from startPos to target)
                const tx = startPos[i3]   + (target[i3]   - startPos[i3])   * eased;
                const ty = startPos[i3+1] + (target[i3+1] - startPos[i3+1]) * eased;
                const tz = startPos[i3+2] + (target[i3+2] - startPos[i3+2]) * eased;

                velocity[i3]   += (tx - cx) * SPRING;
                velocity[i3+1] += (ty - cy) * SPRING;
                velocity[i3+2] += (tz - cz) * SPRING * 0.06;

                // Mouse influence
                const dx   = cx - mouseX;
                const dy   = cy - mouseY;
                const dist = Math.sqrt(dx*dx + dy*dy) + 0.001;
                if (dist < REACH) {
                    const falloff  = (1 - dist / REACH);
                    const strength = FORCE * falloff * falloff;
                    if (isDragging) {
                        // Attract or repel toward cursor
                        velocity[i3]   -= (dx / dist) * strength * 0.6 * dragSign;
                        velocity[i3+1] -= (dy / dist) * strength * 0.6 * dragSign;
                    } else {
                        // Swirl (perpendicular to cursor direction)
                        velocity[i3]   += (-dy / dist) * strength * 0.4;
                        velocity[i3+1] +=  (dx / dist) * strength * 0.4;
                    }
                }

                // Dampen
                velocity[i3]   *= DAMP;
                velocity[i3+1] *= DAMP;
                velocity[i3+2] *= DAMP;

                // Integrate
                posAttr.array[i3]   = cx + velocity[i3];
                posAttr.array[i3+1] = cy + velocity[i3+1];
                posAttr.array[i3+2] = cz + velocity[i3+2];

                // Color with subtle per-particle shimmer
                const shimmer = Math.sin(elapsed * 1.5 + i * 0.01) * 0.06;
                colAttr.array[i3]   = Math.max(0, Math.min(1, cr + shimmer));
                colAttr.array[i3+1] = Math.max(0, Math.min(1, cg + shimmer * 0.5));
                colAttr.array[i3+2] = Math.max(0, Math.min(1, cb));
            }

            posAttr.needsUpdate = true;
            colAttr.needsUpdate = true;

            // Slow rotation
            points.rotation.y  = elapsed * 0.05;
            points.rotation.x  = Math.sin(elapsed * 0.03) * 0.06;

            // Camera gentle sway
            camera.position.x  = Math.sin(elapsed * 0.08) * 0.6;
            camera.position.y  = Math.cos(elapsed * 0.06) * 0.4;
            camera.lookAt(0, 0, 0);

            renderer.render(scene, camera);
        };
        animate();

        // Resize
        window.addEventListener('resize', () => {
            renderer.setSize(W(), H());
            camera.aspect = W() / H();
            camera.updateProjectionMatrix();
        });
    })();



    /* ============================================================
       SECTION B — ROAST CHAMBER (completely rewritten)
       • Horizontal rotating drum (axis along Z — natural cylinder axis)
       • drumGroup is the rotation target for user drag
       • All geometry explicitly assigned to variables (no .add().rotation bug)
       • Camera positioned to show side view of the horizontal drum
       • 400 instanced beans tumble inside with gravity simulation
       • Glass end caps with physical transmission material
       • Heat particle stream rising from drum
    ============================================================ */
    (function initRoastChamber() {
        const container = document.getElementById('roast-canvas-container');
        if (!container) return;

        const canvas = document.getElementById('roast-canvas');
        if (!canvas) return;

        canvas.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;cursor:default;display:block;';
        container.appendChild(canvas);

        const W = () => container.offsetWidth  || window.innerWidth / 2;
        const H = () => container.offsetHeight || window.innerHeight;

        /* --- Renderer --- */
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(W(), H());
        renderer.setClearColor(0x060301, 1);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type    = THREE.PCFSoftShadowMap;

        const scene = new THREE.Scene();
        scene.fog   = new THREE.FogExp2(0x060301, 0.035);

        /* --- Camera ---
           The drum lies horizontally with its LONG AXIS along Z.
           We view it from the right and slightly above, so we can see:
           - The circular end cap (front-right)
           - The full length of the cylindrical body
        */
        const camera = new THREE.PerspectiveCamera(42, W() / H(), 0.1, 200);
        camera.position.set(9, 5, 14); // Moved back to reduce model size view
        camera.lookAt(0, 0, 0);

        /* --- Lighting --- */
        // Soft ambient
        scene.add(new THREE.AmbientLight(0x100503, 3));

        // Main warm spotlight from top-right
        const mainLight = new THREE.SpotLight(0xff8040, 18, 90, Math.PI / 5, 0.35);
        mainLight.position.set(8, 14, 4);
        mainLight.castShadow = true;
        mainLight.shadow.mapSize.set(1024, 1024);
        scene.add(mainLight);

        // Cool blue rim from left
        const rimLight = new THREE.PointLight(0x203570, 5, 50);
        rimLight.position.set(-12, 2, -4);
        scene.add(rimLight);

        // Warm interior glow (updated by temperature)
        const heatLight = new THREE.PointLight(0xff4400, 0, 14);
        heatLight.position.set(0, 0, 0);
        scene.add(heatLight);

        /* ----------------------------------------------------------------
           DRUM GEOMETRY
           Strategy: CylinderGeometry has its axis along Y by default.
           We want the drum axis along Z (depth), so we DON'T rotate the
           cylinder — we just position the camera to view it from the side.

           Actually for best control: we'll keep Y as the cylinder axis.
           The drumGroup will be rotated -PI/2 around X at start so the
           cylinder lies HORIZONTALLY with axis along Z.
           Then user drag rotates drumGroup.z (spinning the drum).
        ---------------------------------------------------------------- */
        const drumGroup = new THREE.Group();
        // Tilt the whole group so the cylinder (Y axis) lies along Z
        // rotation.x = -PI/2 maps Y → Z (horizontal, going into screen)
        drumGroup.rotation.x = -Math.PI / 2;
        scene.add(drumGroup);

        const mixerGroup = new THREE.Group();
        drumGroup.add(mixerGroup);

        const DRUM_R = 2.5;   // drum radius
        const DRUM_L = 5.2;   // drum length

        // --- 1. Glass Drum (Replaces inner and outer solid shells) ---
        // Open-ended cylinder (transparent) so beans are visible
        const glassDrumGeo = new THREE.CylinderGeometry(DRUM_R, DRUM_R, DRUM_L, 56, 1, true);
        const glassDrumMat = new THREE.MeshPhysicalMaterial({
            color: 0xffeedd,
            metalness: 0.1,
            roughness: 0.05,
            transparent: true,
            opacity: 0.25,
            transmission: 0.9,     // Makes it look like actual glass
            ior: 1.5,              // Index of refraction for glass
            side: THREE.DoubleSide,
            clearcoat: 1.0,
            depthWrite: false
        });
        const glassDrumMesh = new THREE.Mesh(glassDrumGeo, glassDrumMat);
        glassDrumMesh.receiveShadow = true;
        drumGroup.add(glassDrumMesh);

        // --- 2. Metal Slats (Cage outside the glass) ---
        const slatCount = 16;
        const slatGeo = new THREE.BoxGeometry(0.3, DRUM_L + 0.05, 0.12);
        const slatMat = new THREE.MeshPhysicalMaterial({
            color: 0x111111,
            metalness: 0.95,
            roughness: 0.2,
            clearcoat: 0.8
        });
        for (let i = 0; i < slatCount; i++) {
            const angle = (i / slatCount) * Math.PI * 2;
            const slat = new THREE.Mesh(slatGeo, slatMat);
            slat.position.x = Math.cos(angle) * (DRUM_R + 0.06); // Just outside the glass
            slat.position.z = Math.sin(angle) * (DRUM_R + 0.06);
            slat.rotation.y = -angle; // Face outward
            slat.castShadow = true;
            slat.receiveShadow = true;
            drumGroup.add(slat);
        }

        // --- 3. Copper structural ribs wrapping circumference ---
        const ribMat = new THREE.MeshPhysicalMaterial({
            color: 0xc86030, metalness: 0.98, roughness: 0.04,
            clearcoat: 1.0, clearcoatRoughness: 0.02,
        });
        const ribPositions = [-2.2, -1.1, 0.0, 1.1, 2.2];
        ribPositions.forEach(yPos => {
            const ribGeo  = new THREE.TorusGeometry(DRUM_R + 0.15, 0.09, 8, 56);
            const ribMesh = new THREE.Mesh(ribGeo, ribMat);
            ribMesh.position.y = yPos;
            ribMesh.rotation.x = Math.PI / 2; // Torus axis Z -> Y to wrap cylinder
            drumGroup.add(ribMesh);
        });

        // --- Glass end caps ---
        const capGeo = new THREE.CircleGeometry(DRUM_R, 48);
        const capFront = new THREE.Mesh(capGeo, glassDrumMat);
        capFront.position.y =  DRUM_L / 2 + 0.02;
        capFront.rotation.x = -Math.PI / 2;  // face +Y
        drumGroup.add(capFront);

        const capBack = new THREE.Mesh(capGeo.clone(), glassDrumMat);
        capBack.position.y = -DRUM_L / 2 - 0.02;
        capBack.rotation.x = Math.PI / 2;   // face -Y
        drumGroup.add(capBack);

        // --- 4. Glowing Internal Heating Element & Mixer ---
        const axleGeo  = new THREE.CylinderGeometry(0.3, 0.3, DRUM_L + 2.0, 16);
        const axleMat  = new THREE.MeshStandardMaterial({ 
            color: 0xff3300, 
            emissive: 0xff2200, 
            emissiveIntensity: 3.0,
            metalness: 0.2, 
            roughness: 0.8 
        });
        const axleMesh = new THREE.Mesh(axleGeo, axleMat);
        mixerGroup.add(axleMesh);

        // Heater protective rings and Mixing Paddles
        const heaterRingGeo = new THREE.TorusGeometry(0.5, 0.04, 8, 24);
        const heaterRingMat = new THREE.MeshPhysicalMaterial({ color: 0x111111, metalness: 0.9, roughness: 0.3 });
        const paddleGeo = new THREE.BoxGeometry(1.6, 0.1, 0.4);
        for (let i = 0; i < 14; i++) {
            const yPos = -DRUM_L/2 + 0.2 + (i/13) * (DRUM_L - 0.4);
            const ring = new THREE.Mesh(heaterRingGeo, heaterRingMat);
            ring.position.y = yPos;
            ring.rotation.x = Math.PI / 2;
            mixerGroup.add(ring);

            // Add paddles on alternating rings to agitate beans
            if (i % 2 === 0) {
                const paddle = new THREE.Mesh(paddleGeo, heaterRingMat);
                paddle.position.y = yPos;
                paddle.rotation.y = (i * Math.PI) / 4;
                mixerGroup.add(paddle);
            }
        }

        // --- Metal end rings (cap borders) ---
        const endRingGeo = new THREE.TorusGeometry(DRUM_R + 0.01, 0.15, 8, 56);
        const endRingMat = new THREE.MeshPhysicalMaterial({ color: 0x1a0904, metalness: 0.98, roughness: 0.05, clearcoat: 1.0 });
        [DRUM_L / 2, -DRUM_L / 2].forEach(yPos => {
            const ring = new THREE.Mesh(endRingGeo, endRingMat);
            ring.position.y = yPos;
            drumGroup.add(ring);
        });

        /* --- Instanced Coffee Beans (400) inside drum ---
           In drumGroup's local space: drum axis = Y, beans distributed along Y.
           Bean position in XZ plane at each Y slice, radius from Y-axis.
           Gravity in world space = -Y_world.
           In drumGroup's local space (rotated -PI/2 around X):
             world -Y → local -Z (beans fall "backward" in local space)
           For simplicity: beans cluster at low Y-values (bottom of drum view)
           and tumble in XZ plane as spinRoll increases.
        */
        const BEAN_COUNT = 400;
        const beanGeo = new THREE.SphereGeometry(0.19, 8, 6);
        beanGeo.applyMatrix4(new THREE.Matrix4().makeScale(0.9, 0.55, 1.3));

        const beanMat = new THREE.MeshPhysicalMaterial({
            color: 0x0d0500, metalness: 0.08, roughness: 0.76,
            clearcoat: 0.4, clearcoatRoughness: 0.5,
        });
        const beans = new THREE.InstancedMesh(beanGeo, beanMat, BEAN_COUNT);
        beans.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        drumGroup.add(beans);

        const beanData = Array.from({ length: BEAN_COUNT }, () => ({
            yPos:    (Math.random() - 0.5) * DRUM_L * 0.84,  // position along drum axis
            angle:   Math.random() * Math.PI * 2,              // angle in XZ plane
            r:       0.8 + Math.random() * 1.5,               // radius from axis
            phase:   Math.random() * Math.PI * 2,
            rotA:    Math.random() * Math.PI * 2,              // bean self-rotation
            rotB:    Math.random() * Math.PI * 2,
            scale:   0.7 + Math.random() * 0.55,
            speed:   0.4 + Math.random() * 1.0,
        }));

        /* --- Upgraded Support stand (outside drumGroup, in world space) ---
           The drum group is tilted -PI/2 around X, so the drum appears
           as a horizontal cylinder in world view. The stand supports it.
        */
        const standMat = new THREE.MeshPhysicalMaterial({ color: 0x151515, metalness: 0.9, roughness: 0.4 });
        const copperMat = new THREE.MeshPhysicalMaterial({ color: 0xc86030, metalness: 0.9, roughness: 0.2 });

        // Heavy support pillars at the ends
        [-2.6, 2.6].forEach(zPos => {
            // Main vertical pillar
            const pillarGeo = new THREE.CylinderGeometry(0.3, 0.5, 4.5, 16);
            const pillar    = new THREE.Mesh(pillarGeo, standMat);
            pillar.position.set(0, -DRUM_R - 1.0, zPos);
            pillar.castShadow = true;
            pillar.receiveShadow = true;
            scene.add(pillar);

            // Copper accent ring on pillar
            const ringGeo = new THREE.TorusGeometry(0.42, 0.08, 8, 24);
            const ring = new THREE.Mesh(ringGeo, copperMat);
            ring.position.set(0, -DRUM_R + 0.5, zPos);
            ring.rotation.x = Math.PI / 2;
            scene.add(ring);
            
            // Side bracing for A-frame look
            const braceGeo = new THREE.CylinderGeometry(0.15, 0.15, 3.2, 8);
            const brace1 = new THREE.Mesh(braceGeo, standMat);
            brace1.position.set(-1.0, -DRUM_R - 1.6, zPos);
            brace1.rotation.z = -Math.PI / 6;
            scene.add(brace1);
            
            const brace2 = new THREE.Mesh(braceGeo, standMat);
            brace2.position.set(1.0, -DRUM_R - 1.6, zPos);
            brace2.rotation.z = Math.PI / 6;
            scene.add(brace2);
        });

        // Heavy base plate
        const baseGeo = new THREE.BoxGeometry(3.5, 0.4, 6.5);
        const baseMesh = new THREE.Mesh(baseGeo, standMat);
        baseMesh.position.set(0, -DRUM_R - 3.2, 0);
        baseMesh.receiveShadow = true;
        scene.add(baseMesh);

        /* --- Heat/smoke particle stream --- */
        const SMOKE_N = 280;
        const smokeGeo    = new THREE.BufferGeometry();
        const smokePosArr = new Float32Array(SMOKE_N * 3);
        const smokeData   = Array.from({ length: SMOKE_N }, () => ({
            x: (Math.random() - 0.5) * 1.8,
            z: (Math.random() - 0.5) * DRUM_L * 0.8,
            vy: 0.015 + Math.random() * 0.03,
            phase: Math.random() * Math.PI * 2,
            life: Math.random(),
        }));
        for (let i = 0; i < SMOKE_N; i++) {
            smokePosArr[i*3]   = smokeData[i].x;
            smokePosArr[i*3+1] = DRUM_R + 0.3;
            smokePosArr[i*3+2] = smokeData[i].z;
        }
        smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePosArr, 3));
        const smokeMat = new THREE.PointsMaterial({
            color: 0xff6020, size: 0.11,
            transparent: true, opacity: 0.18,
            blending: THREE.AdditiveBlending, depthWrite: false,
        });
        const smokePoints = new THREE.Points(smokeGeo, smokeMat);
        scene.add(smokePoints); // In world space so smoke rises correctly

        /* --- Glow halo (copper ring around widest rib) --- */
        const haloGeo  = new THREE.TorusGeometry(DRUM_R + 0.22, 0.05, 8, 64);
        const haloMat  = new THREE.MeshBasicMaterial({ color: 0xd9774e, transparent: true, opacity: 0.0 });
        const haloMesh = new THREE.Mesh(haloGeo, haloMat);
        // In drumGroup space, no extra rotation needed (torus already wraps Y)
        drumGroup.add(haloMesh);

        /* --- Auto-rotation setup ---
           Removed drag interaction to automatically mix beans.
        */
        const autoRollSpeed = 0.015;

        /* --- Temperature UI --- */
        let temperature = 72;
        let totalSpin   = 0;
        const tempDisplay = document.getElementById('roast-temp-display');
        const tempBar     = document.getElementById('roast-temp-bar');
        const stages = {
            drying:   document.getElementById('stage-drying'),
            maillard: document.getElementById('stage-maillard'),
            dark:     document.getElementById('stage-dark'),
        };

        const activateStage = (el, on) => {
            if (!el) return;
            const dot = el.querySelector('div');
            const lbl = el.querySelector('span');
            el.style.borderColor = on ? 'rgba(217,119,78,0.6)' : 'rgba(255,255,255,0.1)';
            if (dot) dot.style.backgroundColor = on ? '#d9774e' : 'rgba(255,255,255,0.25)';
            if (lbl) lbl.style.color            = on ? '#d9774e' : '#707070';
        };

        const updateTempUI = (T) => {
            const pct  = Math.min((T - 72) / (415 - 72) * 100, 100);
            const norm = pct / 100;
            if (tempDisplay) tempDisplay.textContent = Math.round(T) + '°F';
            if (tempBar)     tempBar.style.width     = pct + '%';
            activateStage(stages.drying,   T > 150);
            activateStage(stages.maillard, T > 270);
            activateStage(stages.dark,     T > 370);

            // Dynamic Bean Roasting with Per-Bean Imperfection
            beanMat.color.setHex(0xffffff); // White base color so instance colors work correctly
            
            const tempColor = new THREE.Color();
            for (let i = 0; i < BEAN_COUNT; i++) {
                // Add a phase offset so some beans roast slightly faster/slower
                let localNorm = Math.min(Math.max(norm + (beanData[i].phase / (Math.PI * 2) - 0.5) * 0.2, 0), 1);
                
                let r, g, b;
                if (localNorm < 0.5) {
                    const n2 = localNorm * 2.0;
                    r = 0.55 + n2 * (0.59 - 0.55);
                    g = 0.61 + n2 * (0.43 - 0.61);
                    b = 0.47 + n2 * (0.20 - 0.47);
                } else {
                    const n2 = (localNorm - 0.5) * 2.0;
                    r = 0.59 - n2 * (0.59 - 0.14);
                    g = 0.43 - n2 * (0.43 - 0.08);
                    b = 0.20 - n2 * (0.20 - 0.04);
                }
                tempColor.setRGB(r, g, b);
                beans.setColorAt(i, tempColor);
            }
            if (beans.instanceColor) beans.instanceColor.needsUpdate = true;
            
            // As beans roast, they release oils (decrease roughness, increase clearcoat)
            beanMat.roughness = 0.76 - (norm * 0.35); 
            beanMat.clearcoat = 0.4 + (norm * 0.5);
            
            beanMat.emissive.setRGB(norm * 0.1, norm * 0.01, 0);
            beanMat.needsUpdate = true;

            // Interior heat glow
            if (typeof axleMat !== 'undefined') {
                axleMat.emissiveIntensity = 1.0 + norm * 8.0;
                axleMat.emissive.setRGB(1.0, 0.2 + norm * 0.3, norm * 0.1);
            }
            heatLight.intensity = 4 + norm * 24;
            heatLight.color.setRGB(1.0, 0.28 + norm * 0.3, norm * 0.1);

            // Halo ring glow
            haloMat.opacity     = norm * 0.8;
            haloMat.color.setRGB(1.0, 0.47 + norm * 0.2, norm * 0.19);

            // Smoke heat color
            smokeMat.opacity    = 0.06 + norm * 0.4;
            smokeMat.color.setRGB(1, 0.38 + norm * 0.4, norm * 0.2);
        };

        /* --- GSAP entrance animations --- */
        if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
            ScrollTrigger.create({
                trigger: '#roast-chamber',
                start:   'top 65%',
                onEnter: () => {
                    gsap.fromTo('.roast-label',
                        { x: -40, opacity: 0 },
                        { x: 0,  opacity: 1, stagger: 0.1, duration: 1.0, ease: 'power3.out' }
                    );
                    // Heat up the drum over 7 seconds (disabled in favor of auto-spin heat up)
                    // const obj = { T: 72 };
                    // gsap.to(obj, {
                    //     T: 415, duration: 7, ease: 'power2.inOut',
                    //     onUpdate: () => updateTempUI(obj.T)
                    // });
                }
            });
        }

        /* --- Animation loop --- */
        const clock  = new THREE.Clock();
        const dummy  = new THREE.Object3D();
        let   spinRoll = 0;  // cumulative drum roll angle (for bean gravity)

        const animate = () => {
            requestAnimationFrame(animate);
            const elapsed = clock.getElapsedTime();

            // Auto roll 
            const totalRoll = autoRollSpeed;
            // drumGroup.rotation.z -= totalRoll;  // Drum rotation disabled; inside still mixes
            spinRoll += Math.abs(totalRoll);

            // Rotate mixer inside drum
            if (typeof mixerGroup !== 'undefined') {
                mixerGroup.rotation.y += totalRoll * 1.5 + 0.02; // Spin faster to mix beans
            }

            // Temperature from accumulated spin
            totalSpin += Math.abs(totalRoll);
            const tgt  = 72 + Math.min(totalSpin / 60, 1) * (415 - 72);
            temperature += (tgt - temperature) * 0.005;
            updateTempUI(temperature);

            /* --- Beans tumble inside drum ---
               In drumGroup local space: drum axis = Y, beans move in XZ plane.
               As drumGroup.rotation.z increases (drum rolling), gravity direction
               in local XZ plane rotates: beans should fall toward local -Z when z-rot is 0.
               The "bottom" direction in local space = -Z (world -Y maps to local -Z
               when drumGroup.rotation.x = -PI/2).
            */
            for (let i = 0; i < BEAN_COUNT; i++) {
                const d = beanData[i];
                // Target angle: bottom of drum in local XZ (-PI/2) minus drum rotation
                // Use a wider phase multiplier so beans fill the bottom 160 degrees and don't clump
                const gravTarget = -Math.PI / 2 - drumGroup.rotation.z + (d.phase - Math.PI) * 0.45;
                
                let angleDiff = (gravTarget - d.angle) % (Math.PI * 2);
                if (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
                if (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
                
                // Add some organic tumble speed based on how fast the drum is rolling
                d.angle += angleDiff * 0.035 + totalRoll * d.speed * 0.3;

                const radOsc = Math.sin(elapsed * d.speed + d.phase) * 0.22;
                const r      = Math.min(d.r + radOsc, DRUM_R * 0.84);
                const bx     = r * Math.cos(d.angle);
                const bz     = r * Math.sin(d.angle);

                dummy.position.set(bx, d.yPos, bz);  // (x, y-along-drum, z)
                dummy.rotation.set(
                    d.rotA + elapsed * d.speed * 0.3,
                    elapsed * d.speed * 0.4,
                    d.rotB + spinRoll * d.speed
                );
                dummy.scale.setScalar(d.scale);
                dummy.updateMatrix();
                beans.setMatrixAt(i, dummy.matrix);
            }
            beans.instanceMatrix.needsUpdate = true;

            /* --- Smoke / heat particles rising in world space --- */
            const smkPosAttr = smokeGeo.attributes.position;
            for (let i = 0; i < SMOKE_N; i++) {
                const sd = smokeData[i];
                sd.life += sd.vy;
                if (sd.life >= 1) {
                    sd.life = 0;
                    sd.x    = (Math.random() - 0.5) * 1.8;
                    sd.z    = (Math.random() - 0.5) * DRUM_L * 0.75;
                }
                const sway = Math.sin(elapsed * 1.4 + sd.phase) * 0.15;
                smkPosAttr.array[i*3]   = sd.x + sway;
                smkPosAttr.array[i*3+1] = DRUM_R + 0.3 + sd.life * 5.5;
                smkPosAttr.array[i*3+2] = sd.z;
            }
            smkPosAttr.needsUpdate = true;

            // Orbit main light for dramatic sweep
            mainLight.position.x = 8  + Math.sin(elapsed * 0.25) * 3;
            mainLight.position.z = 4  + Math.cos(elapsed * 0.25) * 3;

            // Camera gentle float (small, non-jarring)
            camera.position.x = 9   + Math.sin(elapsed * 0.15) * 0.5;
            camera.position.y = 5   + Math.cos(elapsed * 0.12) * 0.4;
            camera.lookAt(0, 0.3, 0);

            renderer.render(scene, camera);
        };
        animate();

        /* --- Resize --- */
        window.addEventListener('resize', () => {
            renderer.setSize(W(), H());
            camera.aspect = W() / H();
            camera.updateProjectionMatrix();
        });
    })();

}); // end window.load
