/**
 * Moves a background: draws one fragment shader on one canvas.
 *
 *   play(document.querySelector('.moving'), `void main() { gl_FragColor = vec4(...); }`, { still: 8, panel: element });
 *
 * The shader gets, in pixels of the canvas and with y upwards:
 *   vec2 size       the canvas; the pixel is gl_FragCoord.xy
 *   float t         seconds
 *   vec4 panel      center and half size of the element "panel", for glass behind real text
 *   float corner    its corner radius
 *
 * "still" is the moment that is shown when nothing may move. Choose one that looks finished.
 * The CSS background below the canvas is what people see without WebGL, so it needs the same mood.
 * It stands still with reduced motion and on a slow device, and pauses when nobody sees it.
 */
export function play(canvas, picture, { still = 8, speed = 1, panel } = {}) {
  let gl, at, time = still, last = 0, frame = 0;
  const costs = [];
  let seen = false, slow = false, held = false;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  function start() {
    gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return canvas.remove();
    gl.getExtension('OES_standard_derivatives'); // for fwidth
    const program = gl.createProgram();
    for (const [type, code] of [
      [gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }'],
      [gl.FRAGMENT_SHADER, `#extension GL_OES_standard_derivatives : enable\nprecision highp float; uniform vec2 size; uniform float t; uniform vec4 panel; uniform float corner;\n${picture}`],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(`The shader has a mistake: ${gl.getShaderInfoLog(shader)}`);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl = undefined;
      return canvas.remove();
    }
    gl.useProgram(program);
    // One triangle that is larger than the canvas
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    at = Object.fromEntries(['size', 't', 'panel', 'corner'].map((name) => [name, gl.getUniformLocation(program, name)]));
    const sizes = new ResizeObserver(fit);
    sizes.observe(canvas);
    if (panel) sizes.observe(panel);
  }

  function fit() {
    const { clientWidth: w, clientHeight: h } = canvas;
    // One pixel for each CSS pixel, and at most two million: more costs a lot and shows little.
    const scale = Math.min(1, Math.sqrt(2e6 / (w * h || 1))) / (held ? 3 : 1);
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    draw();
  }

  function draw() {
    gl.uniform2f(at.size, canvas.width, canvas.height);
    gl.uniform1f(at.t, time);
    if (panel) {
      const all = canvas.getBoundingClientRect(), box = panel.getBoundingClientRect(), scale = canvas.width / (all.width || 1);
      gl.uniform4f(at.panel, (box.left + box.width / 2 - all.left) * scale, (all.bottom - box.top - box.height / 2) * scale, (box.width / 2) * scale, (box.height / 2) * scale);
      gl.uniform1f(at.corner, (parseFloat(getComputedStyle(panel).borderTopLeftRadius) || 0) * scale);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function step(now) {
    frame = requestAnimationFrame(step);
    const gap = now - last;
    if (gap < 30) return; // 30 pictures in a second are enough for slow light
    last = now;
    time += Math.min(gap, 100) / 1000 * speed;
    draw();
    if (costs.length < 12) measure();
  }

  /** How long the graphics card needs for one picture. The middle one of the first twelve decides. */
  function measure() {
    const start = performance.now();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); // waits until the picture is done
    costs.push(performance.now() - start);
    if (costs.length < 12 || costs.sort((a, b) => a - b)[6] < 25) return;
    slow = true;
    time = still;
    go();
  }

  function go() {
    cancelAnimationFrame(frame);
    if (!gl || held || gl.isContextLost()) return;
    if (seen && !slow && !document.hidden && !calm.matches) frame = requestAnimationFrame(step);
    else {
      if (calm.matches) time = still;
      draw();
    }
  }

  // Only from the first time that it is seen: a browser allows few of these at once.
  new IntersectionObserver((entries) => {
    seen = entries.at(-1).isIntersecting;
    if (seen && !gl) start();
    go();
  }).observe(canvas);
  document.addEventListener('visibilitychange', go);
  calm.addEventListener('change', go);
  // The CSS background shows until the browser gives the graphics card back, at the next load.
  canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(frame); canvas.style.visibility = 'hidden'; });
  // "ds-designer check" looks at several moments without waiting for them. A small picture is enough for it.
  canvas.addEventListener('effect-time', (event) => {
    const first = !held;
    held = true;
    cancelAnimationFrame(frame);
    if (!gl || gl.isContextLost()) return;
    time = event.detail;
    if (first) fit();
    else draw();
  });
}
