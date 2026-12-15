// effects.js — the juice: gold ring markers that pop onto both panels when
// a difference is found, sparkle bursts, fading red crosses for wrong
// guesses, floating score text, and the pulsing glow a hint leaves behind.
// All state is in canvas coordinates; main.js feeds it events and time.

export class Effects {
  constructor() {
    this.particles = [];
    this.floaters = [];
    this.crosses = [];   // {x, y, born}
    this.rings = [];     // {x, y, born} pop-in animation for fresh markers
    this.hintGlow = null; // {x, y, born} in panel-local coords
  }

  burst(x, y, accent) {
    const cols = ['#ffd166', '#fff3c9', accent, '#ffffff'];
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + Math.random() * 0.4;
      const sp = 60 + Math.random() * 190;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 46,
        life: 0, span: 0.55 + Math.random() * 0.5,
        r: 2 + Math.random() * 3.4, col: cols[i % cols.length],
      });
    }
  }

  ringPop(x, y, now) { this.rings.push({ x, y, born: now }); }
  cross(x, y, now) { this.crosses.push({ x, y, born: now }); }
  float(x, y, text, col = '#ffd166') {
    this.floaters.push({ x, y, text, col, life: 0 });
  }
  hint(x, y, now) { this.hintGlow = { x, y, born: now }; }

  update(dt) {
    for (const p of this.particles) {
      p.life += dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += 300 * dt; p.vx *= (1 - 1.6 * dt);
    }
    this.particles = this.particles.filter(p => p.life < p.span);
    for (const f of this.floaters) { f.life += dt; f.y -= 44 * dt; }
    this.floaters = this.floaters.filter(f => f.life < 1.25);
  }

  // A found-difference marker: double gold ring, white keyline, tick badge.
  // `pop` runs 0..1 as a fresh marker springs in, then settles at 1.
  marker(c, x, y, pop, now) {
    const ease = pop >= 1 ? 1 : 1 - Math.pow(1 - pop, 3);
    const overshoot = pop < 1 ? Math.sin(pop * Math.PI) * 0.16 : 0;
    const r = 30 * (0.4 + 0.6 * ease + overshoot);
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 7; c.shadowOffsetY = 2;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
    c.strokeStyle = '#ffd166'; c.lineWidth = 5; c.stroke();
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.beginPath(); c.arc(x, y, r + 4.5, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(255,255,255,0.92)'; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.arc(x, y, r - 4.5, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(90,55,0,0.55)'; c.lineWidth = 1.6; c.stroke();
    // tick badge at the ring's shoulder
    const bx = x + r * 0.72, by = y - r * 0.72;
    c.beginPath(); c.arc(bx, by, 11, 0, Math.PI * 2);
    c.fillStyle = '#ffd166'; c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.stroke();
    c.beginPath();
    c.moveTo(bx - 5.5, by + 0.5); c.lineTo(bx - 1.5, by + 4.5); c.lineTo(bx + 6, by - 4.5);
    c.strokeStyle = '#5c3d00'; c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
    // gentle breathing halo so found spots stay findable at a glance
    const halo = 0.10 + 0.05 * Math.sin(now * 2.4 + x * 0.05);
    c.beginPath(); c.arc(x, y, r + 10, 0, Math.PI * 2);
    c.strokeStyle = `rgba(255,209,102,${halo})`; c.lineWidth = 3; c.stroke();
    c.restore();
  }

  draw(c, now) {
    // hint glow is drawn by main.js inside each panel (it needs panel origin)
    for (const x of this.crosses) {
      const age = now - x.born;
      if (age > 0.85) continue;
      const a = 1 - age / 0.85, s = 15 + age * 10;
      c.save(); c.globalAlpha = a;
      c.strokeStyle = '#ff4b5c'; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x.x - s, x.y - s); c.lineTo(x.x + s, x.y + s);
      c.moveTo(x.x + s, x.y - s); c.lineTo(x.x - s, x.y + s);
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x.x - s, x.y - s); c.lineTo(x.x + s, x.y + s);
      c.moveTo(x.x + s, x.y - s); c.lineTo(x.x - s, x.y + s);
      c.stroke();
      c.restore();
    }
    this.crosses = this.crosses.filter(x => now - x.born <= 0.85);
    for (const p of this.particles) {
      c.globalAlpha = Math.max(0, 1 - p.life / p.span);
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      c.fillStyle = p.col; c.fill();
    }
    c.globalAlpha = 1;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const f of this.floaters) {
      const a = f.life < 0.15 ? f.life / 0.15 : 1 - Math.max(0, (f.life - 0.7) / 0.55);
      c.globalAlpha = Math.max(0, Math.min(1, a));
      c.font = '800 27px "Avenir Next", "Segoe UI", system-ui, sans-serif';
      c.lineWidth = 5; c.strokeStyle = 'rgba(20,12,40,0.75)';
      c.strokeText(f.text, f.x, f.y);
      c.fillStyle = f.col; c.fillText(f.text, f.x, f.y);
    }
    c.globalAlpha = 1;
  }

  // Pulsing quadrant glow for a hint, drawn at a panel origin.
  drawHint(c, originX, originY, now) {
    if (!this.hintGlow) return;
    const age = now - this.hintGlow.born;
    if (age > 3) { this.hintGlow = null; return; }
    const fade = age < 0.3 ? age / 0.3 : 1 - Math.max(0, (age - 2.3) / 0.7);
    const pulse = 78 + Math.sin(now * 6) * 12;
    const x = originX + this.hintGlow.x, y = originY + this.hintGlow.y;
    const g = c.createRadialGradient(x, y, 6, x, y, pulse);
    g.addColorStop(0, `rgba(255,240,180,${0.34 * fade})`);
    g.addColorStop(0.7, `rgba(255,209,102,${0.16 * fade})`);
    g.addColorStop(1, 'rgba(255,209,102,0)');
    c.fillStyle = g;
    c.fillRect(x - pulse, y - pulse, pulse * 2, pulse * 2);
    c.beginPath(); c.arc(x, y, pulse * 0.82, 0, Math.PI * 2);
    c.setLineDash([9, 8]); c.lineDashOffset = -now * 34;
    c.strokeStyle = `rgba(255,230,160,${0.75 * fade})`; c.lineWidth = 3; c.stroke();
    c.setLineDash([]);
  }
}
