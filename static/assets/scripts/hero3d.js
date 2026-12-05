/* 3D hero: a profilkép porrá/hommokká bontva (image-to-particles), v3.
 *
 * - Kétfelhős felépítés: a "tinta" (sötét körvonalak) nagyobb, közelebbi
 *   pontokból áll, a világos háttér finomabb por.
 * - Cover-méretezés: a kép kitölti a bal felet, mint az eredeti <img>.
 * - Egérhatás 1:1 a képernyővel; rugós visszaállás.
 * - Scroll-reakció: a tartalmi panel görgetésére a kép finoman szétszálld
 *   és a kamera hátrazoomol.
 * - Váltógomb: eredeti rajz <-> 3D (visszakapcsoláskor újraösszeáll).
 * Fallback: prefers-reduced-motion / nincs WebGL / képhiba – az eredeti <img>. */

(function () {
  var canvas = document.getElementById('hero-canvas');
  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function showFallback() {
    document.body.classList.add('no-canvas');
    var tb = document.getElementById('view-toggle');
    if (tb) tb.style.display = 'none';
  }

  if (!canvas || prefersReducedMotion) {
    showFallback();
    return;
  }

  // Asztalon az oldal betöltődése után indul (idle); mobilon (kis képernyő,
  // erős CPU-throttle) csak az első érintés/görgetésre – addig a statikus
  // kép, így a főszöveg festése nem várakozik a részecske-fizikára.
  var isMobile = Math.min(window.innerWidth, window.innerHeight) < 720;
  var started = false;
  function start() {
    if (started) return;
    started = true;
    init().catch(function (err) {
      showFallback();
      if (window.console) console.error('hero3d:', err);
    });
  }
  if (isMobile) {
    ['pointerdown', 'touchstart'].forEach(function (ev) {
      window.addEventListener(ev, start, { once: true, passive: true });
    });
    // a scroll nem buborékol: capture-fázisban figyelünk
    window.addEventListener('scroll', start, { once: true, passive: true, capture: true });
  } else if (document.readyState === 'complete') {
    (window.requestIdleCallback || function (cb) { setTimeout(cb, 50); })(start);
  } else {
    window.addEventListener('load', function () {
      (window.requestIdleCallback || function (cb) { setTimeout(cb, 50); })(start);
    }, { once: true });
  }

  async function init() {
    var THREE = await import('/assets/scripts/vendor/three.module.min.js');

    // ---- Kép betöltése és mintavételezés ----
    var img = new Image();
    img.src = '/assets/images/main.webp';
    await img.decode();

    var isSmall = Math.min(window.innerWidth, window.innerHeight) < 720;
    // Eredeti sűrűség: a nagy felbontás adja az arcot kirajzoló pontosságot
    var SAMPLE_W = isSmall ? 100 : 180;
    var GAP = isSmall ? 3 : 2;
    var scale = SAMPLE_W / img.naturalWidth;
    var SAMPLE_H = Math.round(img.naturalHeight * scale);

    var off = document.createElement('canvas');
    off.width = SAMPLE_W;
    off.height = SAMPLE_H;
    var ctx = off.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, SAMPLE_W, SAMPLE_H);
    var data = ctx.getImageData(0, 0, SAMPLE_W, SAMPLE_H).data;

    var INK_MAX_LUM = 0.72;

    var ink = { homes: [], colors: [], delays: [], jitter: [] };
    var fill = { homes: [], colors: [], delays: [], jitter: [] };

    for (var y = 0; y < SAMPLE_H; y += GAP) {
      for (var x = 0; x < SAMPLE_W; x += GAP) {
        var i = (y * SAMPLE_W + x) * 4;
        var a = data[i + 3] / 255;
        if (a < 0.4) continue;
        var u = x / SAMPLE_W;
        var v = y / SAMPLE_H;
        var r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
        var lum = 0.299 * r + 0.587 * g + 0.114 * b;
        var bucket = lum < INK_MAX_LUM ? ink : fill;
        bucket.homes.push(u, 1 - v, 0);
        bucket.colors.push(r, g, b);
        bucket.delays.push(Math.random() * 0.5);
        bucket.jitter.push(Math.random() * Math.PI * 2);
      }
    }

    // ---- Renderer / jelenet / kamera ----
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
    } catch (e) {
      throw new Error('WebGL unavailable');
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    var scene = new THREE.Scene();
    var CAM_Z = 100;
    var camera = new THREE.PerspectiveCamera(50, 1, 1, 400);
    camera.position.z = CAM_Z;

    var spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = spriteCanvas.height = 32;
    var sctx = spriteCanvas.getContext('2d');
    var grad = sctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.9)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 32, 32);
    var sprite = new THREE.CanvasTexture(spriteCanvas);

    var viewH, viewW, imgW, imgH, originX, originY, basePointSize, cloudCenter;

    function makeCloud(bucket, sizeMul) {
      var count = bucket.delays.length;
      var pos = new Float32Array(count * 3);
      var homes = new Float32Array(count * 3);
      var disp = new Float32Array(count * 3);
      var scatter = new Float32Array(count * 3);
      var vel = new Float32Array(count * 3);

      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(bucket.colors), 3));

      var mat = new THREE.PointsMaterial({
        size: 1,
        map: sprite,
        vertexColors: true,
        transparent: true,
        alphaTest: 0.22,
        depthWrite: false,
        sizeAttenuation: true,
      });

      var pts = new THREE.Points(geo, mat);
      pts.userData = {
        bucket: bucket, homes: homes, disp: disp, scatter: scatter, vel: vel,
        delays: bucket.delays, jitter: bucket.jitter, count: count, sizeMul: sizeMul,
      };
      scene.add(pts);
      return pts;
    }

    function layoutCloud(pts) {
      var ud = pts.userData;
      var bucket = ud.bucket;
      var cx = originX + imgW / 2;
      var cy = originY + imgH / 2;
      for (var i = 0; i < ud.count; i++) {
        var i3 = i * 3;
        var hx = originX + bucket.homes[i3] * imgW;
        var hy = originY + bucket.homes[i3 + 1] * imgH;
        var lum = 0.299 * bucket.colors[i3] + 0.587 * bucket.colors[i3 + 1] + 0.114 * bucket.colors[i3 + 2];
        var hz = (0.75 - lum) * 16 + (Math.random() - 0.5) * 1.6;
        if (lum < INK_MAX_LUM) hz -= 3;
        ud.homes[i3] = hx; ud.homes[i3 + 1] = hy; ud.homes[i3 + 2] = hz;

        // Scroll-szétszóródás iránya: a kép középpontjától kifelé
        var dx = hx - cx, dy = hy - cy;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        var mag = 8 + Math.random() * 16;
        ud.disp[i3] = (dx / len) * mag;
        ud.disp[i3 + 1] = (dy / len) * mag;
        ud.disp[i3 + 2] = 4 + Math.random() * 14;

        ud.scatter[i3] = hx + (Math.random() - 0.5) * viewW * 1.2;
        ud.scatter[i3 + 1] = hy + (Math.random() - 0.5) * viewH * 1.6 + viewH * 0.4;
        ud.scatter[i3 + 2] = hz + 60 + Math.random() * 80;
        ud.vel[i3] = ud.vel[i3 + 1] = ud.vel[i3 + 2] = 0;
      }
      pts.material.size = basePointSize * ud.sizeMul;
    }

    var ambientCloud;

    function buildAmbient() {
      var N = 140;
      var pos = new Float32Array(N * 3);
      var seeds = new Float32Array(N * 2);
      var cols = new Float32Array(N * 3);
      var teal = [0.47, 0.86, 0.91], white = [0.99, 0.99, 0.98];
      for (var i = 0; i < N; i++) {
        var i3 = i * 3, i2 = i * 2;
        pos[i3] = (Math.random() - 0.5) * 200;
        pos[i3 + 1] = (Math.random() - 0.5) * 110;
        pos[i3 + 2] = -30 + Math.random() * 55;
        seeds[i2] = Math.random() * Math.PI * 2;
        seeds[i2 + 1] = 0.3 + Math.random() * 0.9;
        var c = Math.random() < 0.35 ? teal : white;
        cols[i3] = c[0]; cols[i3 + 1] = c[1]; cols[i3 + 2] = c[2];
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      var mat = new THREE.PointsMaterial({
        size: 0.9, map: sprite, vertexColors: true, transparent: true,
        opacity: 0, alphaTest: 0.2, depthWrite: false, sizeAttenuation: true,
      });
      ambientCloud = new THREE.Points(geo, mat);
      ambientCloud.userData = { seeds: seeds, count: N };
      scene.add(ambientCloud);
    }

    var inkCloud, fillCloud;

    function layout() {
      var w = canvas.clientWidth || window.innerWidth;
      var h = canvas.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      viewH = 2 * Math.tan((camera.fov * Math.PI) / 360) * CAM_Z;
      viewW = viewH * camera.aspect;

      // Cover-méretezés: a kép töltse ki a teljes képpanelt széltől szélig
      // (a canvas már eleve a bal 50%-on van) – a korábbi viewW * 0.5 a
      // panel felét üresen hagyta, ez volt a kihasználatlan kék terület
      var targetW = viewW;
      var targetH = viewH;
      var scalePx = Math.max(targetW / SAMPLE_W, targetH / SAMPLE_H);
      imgW = SAMPLE_W * scalePx;
      imgH = SAMPLE_H * scalePx;
      originX = -viewW / 2 - (imgW - targetW) / 2;
      originY = -targetH / 2 - (imgH - targetH) / 2;
      cloudCenter = new THREE.Vector3(0, 0, 0);

      basePointSize = scalePx * GAP * 1.1;

      if (!inkCloud) {
        inkCloud = makeCloud(ink, 1.5);
        fillCloud = makeCloud(fill, 0.7);
        buildAmbient();
      }
      layoutCloud(inkCloud);
      layoutCloud(fillCloud);
    }

    layout();
    window.addEventListener('resize', layout, { passive: true });

    var photoImg = document.querySelector('.sp-landing .image img');
    var photoBox = document.querySelector('.sp-landing .image');
    if (photoImg) photoImg.style.visibility = 'hidden';
    if (photoBox) {
      photoBox.style.backgroundColor = '#4d6a9e';
      photoBox.style.backgroundImage = 'none';
    }

    // ---- 3D / rajz váltógomb ----
    var toggleBtn = document.getElementById('view-toggle');
    var particlesOn = true;
    if (toggleBtn) {
      var labelSpan = toggleBtn.querySelector('.view-toggle__label');
      var labelDrawing = labelSpan ? labelSpan.textContent : 'Drawing';
      toggleBtn.addEventListener('click', function () {
        particlesOn = !particlesOn;
        if (particlesOn) {
          document.body.classList.remove('no-canvas');
          if (photoImg) photoImg.style.visibility = 'hidden';
          [inkCloud, fillCloud].forEach(function (pts) {
            var ud = pts.userData;
            var arr = pts.geometry.attributes.position.array;
            for (var i = 0; i < ud.count * 3; i++) { arr[i] = ud.scatter[i]; ud.vel[i] = 0; }
            pts.geometry.attributes.position.needsUpdate = true;
          });
          introStart = performance.now();
          running = true;
          if (!loopActive) { loopActive = true; requestAnimationFrame(tick); }
          toggleBtn.setAttribute('aria-pressed', 'true');
          if (labelSpan) labelSpan.textContent = labelDrawing;
        } else {
          running = false;
          document.body.classList.add('no-canvas');
          if (photoImg) photoImg.style.visibility = 'visible';
          toggleBtn.setAttribute('aria-pressed', 'false');
          if (labelSpan) labelSpan.textContent = '3D';
        }
      });
    }

    // ---- Egér ----
    // Két dolog külön kezelve:
    // - KAMERA-parallax: az egész ablakra vetítve (finom mozgás bárhol is jár az egér)
    // - TASZÍTÓ-kör: csak akkor aktív, amíg az egér a KÉPPANELEN van; a pozíció
    //   a canvas-hoz képest 1:1 (kilépéskor a kör azonnal „kialszik", nem marad
    //   a portré fölött lebegve)
    var mouse = new THREE.Vector2(0, 0);
    var target = new THREE.Vector2(0, 0);
    var repel = new THREE.Vector2(0, 0);
    var repelOn = false;
    var lastInteract = performance.now();
    window.addEventListener('pointermove', function (e) {
      target.x = (e.clientX / window.innerWidth) * 2 - 1;
      target.y = -((e.clientY / window.innerHeight) * 2 - 1);
      var rect = canvas.getBoundingClientRect();
      var inside = e.clientX >= rect.left && e.clientX <= rect.right &&
                   e.clientY >= rect.top && e.clientY <= rect.bottom;
      repelOn = inside;
      if (inside) {
        repel.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        repel.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      }
      lastInteract = performance.now();
    }, { passive: true });

    // (A scroll-reakció kikerült: a portré a helyén marad, a szöveg
    // görgetése nem befolyásolja.)

    var running = true;
    var loopActive = false;
    document.addEventListener('visibilitychange', function () {
      running = !document.hidden && particlesOn;
      if (running && !loopActive) { loopActive = true; requestAnimationFrame(tick); }
    });

    // Interakció nélkül lassabban megy a loop (a részecskék így is élnek:
    // hullámzás + ambient mozgás), de a CPU-igény és a TBT a töredékére esik.
    // Egér- és scroll-aktivitáskor azonnal visszaáll a teljes 60 fps.
    function wake() {
      lastInteract = performance.now();
      if (!loopActive && running) { loopActive = true; requestAnimationFrame(tick); }
    }
    var IDLE_MS = 1500;
    var frameNo = 0;

    var t = 0;
    var introStart = performance.now();
    var INTRO_MS = 1700;

    function animateCloud(pts, p, introDone) {
      var ud = pts.userData;
      var arr = pts.geometry.attributes.position.array;
      var K = 0.045, DAMP = 0.86, FORCE = 2.6;
      // Taszító-kör középpontja: csak képpanel feletti egérnél él;
      // kívül láthatatlan pozícióba kerül, így a kikapcsolás azonnali
      var mx = (repelOn ? repel.x : 1e6) * (viewW / 2);
      var my = (repelOn ? repel.y : 1e6) * (viewH / 2);
      var R = imgW * 0.08;
      var R2 = R * R;

      for (var i = 0; i < ud.count; i++) {
        var i3 = i * 3;
        var hx = ud.homes[i3];
        var hy = ud.homes[i3 + 1];
        var hz = ud.homes[i3 + 2];

        if (!introDone) {
          var lp = Math.max(0, Math.min(1, p * 1.6 - ud.delays[i]));
          lp = 1 - Math.pow(1 - lp, 3);
          arr[i3] = ud.scatter[i3] + (hx - ud.scatter[i3]) * lp;
          arr[i3 + 1] = ud.scatter[i3 + 1] + (hy - ud.scatter[i3 + 1]) * lp;
          arr[i3 + 2] = ud.scatter[i3 + 2] + (hz - ud.scatter[i3 + 2]) * lp;
          continue;
        }

        var wave = Math.sin(t * 1.2 + ud.jitter[i]) * 0.3;
        ud.vel[i3] += (hx - arr[i3]) * K;
        ud.vel[i3 + 1] += (hy - arr[i3 + 1]) * K;
        ud.vel[i3 + 2] += (hz + wave - arr[i3 + 2]) * K;

        var dx = arr[i3] - mx;
        var dy = arr[i3 + 1] - my;
        var d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > 0.0001) {
          var d = Math.sqrt(d2);
          var f = ((R - d) / R) * FORCE;
          ud.vel[i3] += (dx / d) * f;
          ud.vel[i3 + 1] += (dy / d) * f;
          ud.vel[i3 + 2] += f * 0.6;
        }

        ud.vel[i3] *= DAMP; ud.vel[i3 + 1] *= DAMP; ud.vel[i3 + 2] *= DAMP;
        arr[i3] += ud.vel[i3]; arr[i3 + 1] += ud.vel[i3 + 1]; arr[i3 + 2] += ud.vel[i3 + 2];
      }
      pts.geometry.attributes.position.needsUpdate = true;
    }

    function animateAmbient(p) {
      var ud = ambientCloud.userData;
      var arr = ambientCloud.geometry.attributes.position.array;
      ambientCloud.material.opacity = p * 0.22;
      for (var i = 0; i < ud.count; i++) {
        var i3 = i * 3, i2 = i * 2;
        arr[i3] += Math.sin(t * 0.2 + ud.seeds[i2]) * 0.012 * ud.seeds[i2 + 1];
        arr[i3 + 1] += Math.cos(t * 0.16 + ud.seeds[i2] * 1.7) * 0.01 * ud.seeds[i2 + 1];
      }
      ambientCloud.geometry.attributes.position.needsUpdate = true;
    }

    function tick(now) {
      if (!running) { loopActive = false; return; }

      // Intro alatt minden frame számít; utána interakció nélkül minden
      // második frame-et renderelünk (kb. 30 fps) – a mozgás megmarad.
      var introP = (now - introStart) / INTRO_MS;
      var idle = introP >= 1 && now - lastInteract > IDLE_MS;
      if (idle && (frameNo % 2) !== 0) {
        frameNo++;
        requestAnimationFrame(tick);
        return;
      }
      requestAnimationFrame(tick);

      frameNo++;
      t += 0.016;
      mouse.lerp(target, 0.06);

      var p = Math.min(1, (now - introStart) / INTRO_MS);
      var introDone = p >= 1;

      animateCloud(inkCloud, p, introDone);
      animateCloud(fillCloud, p, introDone);
      animateAmbient(p);

      camera.position.x = mouse.x * 2.4;
      camera.position.y = mouse.y * 1.6;
      camera.position.z = CAM_Z;

      renderer.render(scene, camera);
    }

    loopActive = true;
    requestAnimationFrame(tick);
  }
})();
