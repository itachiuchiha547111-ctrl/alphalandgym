// Open status, India time. Mon-Sat 05:30-22:30, Sun 07:00-13:00. Holidays unknown.
function isOpen(day, min) {
  return day === 'Sun' ? min >= 420 && min < 780 : min >= 330 && min < 1350;
}
(function () {
  if (typeof document === 'undefined') return;
  var $ = function (s) { return document.querySelector(s); };
  function status() {
    try {
      var p = {};
      new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
        .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
      $('#status').textContent = isOpen(p.weekday, (p.hour % 24) * 60 + +p.minute) ? 'Open now' : 'Closed now';
      $('#status').hidden = false;
    } catch (e) {}
  }
  status(); setInterval(status, 30000);

  if (!window.gsap || !window.ScrollTrigger || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  var root = document.documentElement;
  root.classList.add('motion');

  var plate = null;
  try { if (window.THREE) plate = makePlate($('canvas')); } catch (e) { root.classList.remove('three'); }

  // 1. hero
  var hero = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=90%', pin: true, scrub: 0.4, invalidateOnRefresh: true } });
  hero.to('.bg', { scale: 1.35, ease: 'none' }, 0);
  gsap.utils.toArray('h1 span').forEach(function (line, i) {
    hero.to(line, { x: function () { return (line.parentNode.clientWidth - line.offsetWidth) * i / 2; }, y: (i - 1) * 36, ease: 'none' }, 0);
  });

  // 2. plate
  if (plate) {
    var state = { p: 0 };
    gsap.to(state, { p: 1, ease: 'none', onUpdate: function () { plate.draw(state.p); },
      scrollTrigger: { trigger: '.plate', start: 'top top', end: '+=130%', pin: true, scrub: 0.4 } });
    addEventListener('resize', function () { plate.size(); plate.draw(state.p); });
  }

  // 3. hours
  gsap.utils.toArray('.time').forEach(function (el) {
    gsap.from(el, { x: function () { return (el.classList.contains('l') ? -1 : 1) * innerWidth; }, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 60%', scrub: 0.4, invalidateOnRefresh: true } });
  });

  // 4. photo strip
  var track = $('.track'), strip = $('.strip');
  gsap.to(track, { x: function () { return strip.clientWidth - track.scrollWidth; }, ease: 'none',
    scrollTrigger: { trigger: strip, start: 'top top', end: '+=170%', pin: true, scrub: 0.4, invalidateOnRefresh: true } });
  addEventListener('load', function () { ScrollTrigger.refresh(); });

  function makePlate(canvas) {
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    root.classList.add('three');
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    var scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    var light = new THREE.DirectionalLight(0xffffff, 1.8);
    light.position.set(-5, 2, 2.5);
    scene.add(light, new THREE.AmbientLight(0xffffff, 0.14));

    // cross-section [radius, depth]: hole, hub, sunken face, raised rim
    var half = [[0.34, 0.38], [0.66, 0.38], [0.73, 0.22], [1.63, 0.22], [1.7, 0.46], [1.93, 0.46], [2, 0.4]];
    var pts = half.map(function (a) { return new THREE.Vector2(a[0], -a[1]); })
      .concat(half.slice().reverse().map(function (a) { return new THREE.Vector2(a[0], a[1]); }));
    pts.push(pts[0].clone());
    var disc = new THREE.Mesh(new THREE.LatheGeometry(pts, 72),
      new THREE.MeshStandardMaterial({ color: 0x777c84, metalness: 0.4, roughness: 0.42, flatShading: true, side: THREE.DoubleSide }));
    disc.rotation.x = Math.PI / 2;

    var art = document.createElement('canvas');
    art.width = art.height = 1024;
    var tex = new THREE.CanvasTexture(art);
    function letter() {
      var c = art.getContext('2d'), word = 'ALPHALAND';
      c.clearRect(0, 0, 1024, 1024);
      c.font = '800 118px Archivo, Arial, sans-serif';
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      [1, -1].forEach(function (top) {
        var r = 366, a = -top * c.measureText(word).width / r / 2;
        for (var i = 0; i < word.length; i++) {
          var step = top * c.measureText(word[i]).width / r;
          c.save(); c.translate(512, 512); c.rotate(a + step / 2);
          c.fillText(word[i], 0, -top * r); c.restore();
          a += step;
        }
      });
      tex.needsUpdate = true;
    }
    letter();
    var face = new THREE.Mesh(new THREE.PlaneGeometry(3.26, 3.26),
      new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5 }));
    face.position.z = 0.23;

    var spin = new THREE.Group(), turn = new THREE.Group();
    spin.add(disc, face); turn.add(spin); scene.add(turn);
    var last = 0;
    function size() {
      var w = canvas.clientWidth, h = canvas.clientHeight, t = Math.tan(Math.PI / 12);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = Math.max(2.35 / (t * camera.aspect), 2.7 / t);
      camera.updateProjectionMatrix();
    }
    function draw(p) {
      last = p;
      var e = 1 - Math.pow(1 - Math.min(1, p / 0.85), 2);
      turn.position.x = -7 * (1 - e);
      turn.rotation.y = 1.15 * (1 - e);
      spin.rotation.z = -turn.position.x / 2;
      renderer.render(scene, camera);
    }
    size(); draw(0);
    if (document.fonts) document.fonts.load('800 118px Archivo').then(function () { letter(); draw(last); });
    canvas.addEventListener('webglcontextlost', function () { root.classList.remove('three'); ScrollTrigger.refresh(); });
    return { size: size, draw: draw };
  }
})();
