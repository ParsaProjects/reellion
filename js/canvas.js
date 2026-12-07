(function () {
  "use strict";

  window.Krillion = window.Krillion || {};

  const REEL_MARKERS = [
    { footage: 250, label: "OPENING LOGOS — 250 ft" },
    { footage: 500, label: "ACT I · PREVIEWS — 500 ft" },
    { footage: 800, label: "THE POPCORN IS GONE — 800 ft" },
    { footage: 1000, label: "REEL 1 COMPLETE — 1,000 ft" },
    { footage: 1350, label: "CULT FOLLOWING TERRITORY — 1,350 ft" },
    { footage: 1500, label: "INCITING INCIDENT — 1,500 ft" },
    { footage: 2000, label: "MIDNIGHT SCREENING — 2,000 ft" },
    { footage: 2500, label: "INTERMISSION — 2,500 ft" },
    { footage: 3200, label: "PLOT TWIST REEL — 3,200 ft" },
    { footage: 4000, label: "DIRECTOR'S VAULT — 4,000 ft" },
    { footage: 5200, label: "70mm IMAX PRINT — 5,200 ft" },
    { footage: 6000, label: "THE SECRET ARCHIVE — 6,000 ft" }
  ];

  const DROP_TIERS = [
    { pts: 10, delta: 100, label: "TRAILER · 10", color: "#58b8ff" },
    { pts: 30, delta: 300, label: "MATINEE · 30", color: "#4ef0c8" },
    { pts: 60, delta: 600, label: "INDIE · 60", color: "#ff5c8a" },
    { pts: 85, delta: 850, label: "DIRECTOR'S CUT · 85", color: "#b77cff" },
    { pts: 100, delta: 1000, label: "CULT CLASSIC · 100", color: "#ffd166" }
  ];

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function easeSuspenseDrop(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    // Fast initial plunge across 84% of distance, then suspenseful braking over final 38%
    if (t < 0.62) {
      const u = t / 0.62;
      return 0.84 * (1 - Math.pow(1 - u, 1.45));
    }
    const v = (t - 0.62) / 0.38;
    return 0.84 + 0.16 * (1 - Math.pow(1 - v, 3));
  }

  function lerpRgb(c1, c2, t) {
    const r = Math.round(lerp(c1[0], c2[0], t));
    const g = Math.round(lerp(c1[1], c2[1], t));
    const b = Math.round(lerp(c1[2], c2[2], t));
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  function getReelColors(footage) {
    // 0ft lobby burgundy -> 1000ft Act I warm amber/crimson -> 2600ft midnight cinema -> 4200ft archival noir
    if (footage < 1000) {
      const t = clamp(footage / 1000, 0, 1);
      return {
        top: lerpRgb([38, 11, 24], [28, 12, 28], t),
        bottom: lerpRgb([14, 4, 10], [12, 6, 18], t)
      };
    }
    if (footage < 2800) {
      const t = clamp((footage - 1000) / 1800, 0, 1);
      return {
        top: lerpRgb([28, 12, 28], [13, 14, 30], t),
        bottom: lerpRgb([12, 6, 18], [6, 6, 14], t)
      };
    }
    const t = clamp((footage - 2800) / 2400, 0, 1);
    return {
      top: lerpRgb([13, 14, 30], [7, 5, 9], t),
      bottom: lerpRgb([6, 6, 14], [3, 2, 4], t)
    };
  }

  function drawPixelGrid(ctx, grid, palette, x, y, pixelSize) {
    for (let row = 0; row < grid.length; row++) {
      const line = grid[row];
      for (let col = 0; col < line.length; col++) {
        const ch = line[col];
        if (ch === "." || !palette[ch]) continue;
        ctx.fillStyle = palette[ch];
        ctx.fillRect(
          Math.round(x + col * pixelSize),
          Math.round(y + row * pixelSize),
          Math.ceil(pixelSize),
          Math.ceil(pixelSize)
        );
      }
    }
  }

  function drawSpriteToCanvas(canvasEl, skinId) {
    if (!canvasEl || !window.Krillion.Data) return;
    const ctx = canvasEl.getContext("2d");
    const buddies = window.Krillion.Data.BUDDIES;
    const buddy = buddies.find(function (b) { return b.id === skinId; }) || buddies[0];
    ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
    const size = Math.floor(Math.min(canvasEl.width, canvasEl.height) / buddy.grid.length);
    const offsetX = Math.floor((canvasEl.width - buddy.grid[0].length * size) / 2);
    const offsetY = Math.floor((canvasEl.height - buddy.grid.length * size) / 2);
    drawPixelGrid(ctx, buddy.grid, buddy.palette, offsetX, offsetY, size);
  }

  function drawTierCreatureToCanvas(canvasEl, points) {
    if (!canvasEl || !window.Krillion.Data) return;
    const ctx = canvasEl.getContext("2d");
    const creatures = window.Krillion.Data.TIER_CREATURES;
    const sprite = creatures[points] || creatures[0];
    ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
    const size = Math.floor(Math.min(canvasEl.width, canvasEl.height) / sprite.grid.length);
    const offsetX = Math.floor((canvasEl.width - sprite.grid[0].length * size) / 2);
    const offsetY = Math.floor((canvasEl.height - sprite.grid.length * size) / 2);
    drawPixelGrid(ctx, sprite.grid, sprite.palette, offsetX, offsetY, size);
  }

  function createOceanCanvas(canvasEl) {
    const ctx = canvasEl.getContext("2d");
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let lowPower = false;
    let currentFootage = 0;
    let targetFootage = 0;
    let buddyId = "popcorn";
    let showBuddy = true;
    let motes = [];
    let bursts = [];
    let dropState = null;
    let shakeTime = 0;
    let shakeAmp = 0;
    let flashAlpha = 0;
    let flashColor = "#ffd166";

    function initEntities() {
      const baseCount = width < 640 ? 34 : 64;
      const mCount = lowPower ? Math.min(24, baseCount) : baseCount;
      motes = [];
      for (let i = 0; i < mCount; i++) {
        motes.push({
          x: Math.random(),
          y: Math.random(),
          r: Math.random() < 0.72 ? 2 : 3,
          speedY: 0.012 + Math.random() * 0.025,
          phase: Math.random() * Math.PI * 2,
          gold: Math.random() < 0.35
        });
      }
    }

    function resize() {
      const prevMobile = width < 640;
      width = window.innerWidth;
      height = window.innerHeight;
      const isMobile = width < 640;
      const maxDpr = isMobile ? 1.5 : 2;
      dpr = lowPower ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr);
      canvasEl.width = Math.floor(width * dpr);
      canvasEl.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (prevMobile !== isMobile) {
        initEntities();
      }
    }

    function spawnBurst(color, originX, originY, customCount) {
      const baseCount = typeof customCount === "number" ? customCount : 24;
      const count = lowPower ? Math.min(10, baseCount) : baseCount;
      const bx = typeof originX === "number" ? originX : width * 0.15;
      const by = typeof originY === "number" ? originY : height * 0.44;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
        const speed = 40 + Math.random() * 140;
        bursts.push({
          x: bx,
          y: by,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 30,
          life: 1,
          size: 3 + Math.floor(Math.random() * 4),
          color: color || "#ffd166"
        });
      }
    }

    function startAnswerDrop(opts) {
      if (!opts) return;
      const pts = typeof opts.points === "number" ? opts.points : 10;
      const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const durations = { 10: 800, 30: 1350, 60: 2200, 85: 2900, 100: 3500 };
      const durationMs = (lowPower || reduced) ? 450 : (durations[pts] || 1350);
      dropState = {
        label: String(opts.label || ""),
        points: pts,
        tierName: String(opts.tierName || ""),
        tierColor: String(opts.tierColor || "#ffd166"),
        startFootage: clamp(typeof opts.startFootage === "number" ? opts.startFootage : 0, 0, 7000),
        endFootage: clamp(typeof opts.endFootage === "number" ? opts.endFootage : 100, 0, 7000),
        durationMs: durationMs,
        elapsed: 0,
        wake: [],
        onProgress: opts.onProgress || null,
        onComplete: opts.onComplete || null
      };
    }

    function cancelAnswerDrop() {
      dropState = null;
    }

    function drawTheaterAuditorium(footage, timeSec) {
      // Visibility fades out as you roll deep into the film reel
      const theaterVis = clamp(1 - footage / 220, 0, 1);
      if (theaterVis <= 0.01) return;

      ctx.save();
      ctx.globalAlpha = theaterVis;

      // Silver Screen glow behind hero
      const screenW = Math.min(width * 0.76, 860);
      const screenH = Math.min(height * 0.56, 460);
      const screenX = (width - screenW) / 2;
      const screenY = height * 0.14;

      ctx.fillStyle = "rgba(255, 240, 210, 0.07)";
      ctx.fillRect(Math.round(screenX), Math.round(screenY), Math.round(screenW), Math.round(screenH));
      ctx.strokeStyle = "rgba(255, 209, 102, 0.25)";
      ctx.lineWidth = 2;
      ctx.strokeRect(Math.round(screenX), Math.round(screenY), Math.round(screenW), Math.round(screenH));

      // Diagonal flickering projector beam from top-center
      if (!lowPower) {
        const flicker = 0.07 + Math.sin(timeSec * 14) * 0.012 + Math.cos(timeSec * 23) * 0.008;
        ctx.fillStyle = "rgba(255, 232, 175, " + flicker.toFixed(3) + ")";
        ctx.beginPath();
        ctx.moveTo(width * 0.5 - 18, 0);
        ctx.lineTo(width * 0.5 + 18, 0);
        ctx.lineTo(screenX + screenW, screenY + screenH);
        ctx.lineTo(screenX, screenY + screenH);
        ctx.closePath();
        ctx.fill();
      }

      // Pleated Crimson Velvet Curtains (left and right)
      const curtainW = Math.max(44, Math.min(130, width * 0.14)) * (1 - clamp(footage / 180, 0, 0.6));
      const stripeW = 14;
      for (let x = 0; x < curtainW; x += stripeW) {
        const shade = (Math.floor(x / stripeW) % 2 === 0) ? "#5a0d22" : "#3a0715";
        ctx.fillStyle = shade;
        ctx.fillRect(Math.round(x), 0, stripeW, height);
        ctx.fillRect(Math.round(width - x - stripeW), 0, stripeW, height);
      }
      // Curtain gold trim
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(Math.round(curtainW - 3), 0, 3, height);
      ctx.fillRect(Math.round(width - curtainW), 0, 3, height);

      // Top Vintage Marquee Valance with chasing golden pixel bulbs
      ctx.fillStyle = "#2b0612";
      ctx.fillRect(0, 0, width, 16);
      const step = 22;
      const activePhase = Math.floor(timeSec * 4) % 3;
      for (let bx = 10; bx < width - 10; bx += step) {
        const idx = Math.floor(bx / step) % 3;
        ctx.fillStyle = idx === activePhase ? "#ffd166" : "rgba(255, 209, 102, 0.3)";
        ctx.fillRect(bx, 5, 6, 6);
      }

      // Bottom foreground rows of red velvet theater seats
      const seatOffsetY = clamp(footage * 0.85, 0, 220);
      const seatBaseY = height - 54 + seatOffsetY;
      const seatW = 34;
      const gap = 8;
      // Back row
      ctx.fillStyle = "#2b0713";
      for (let sx = -10; sx < width + seatW; sx += seatW + gap) {
        ctx.fillRect(sx, Math.round(seatBaseY - 14), seatW, 28);
        ctx.fillRect(sx + 4, Math.round(seatBaseY - 20), seatW - 8, 8);
      }
      // Front row
      ctx.fillStyle = "#480b1f";
      for (let sx = 8; sx < width + seatW; sx += seatW + gap) {
        ctx.fillRect(sx, Math.round(seatBaseY + 6), seatW, 48);
        ctx.fillRect(sx + 4, Math.round(seatBaseY), seatW - 8, 8);
      }

      ctx.restore();
    }

    function drawFilmReelTracks(footage, timeSec) {
      const reelVis = clamp(footage / 120, 0.18, 1);
      const stripW = width < 640 ? 28 : 48;
      const holeW = width < 640 ? 12 : 20;
      const holeH = 16;
      const pitch = 34;
      const scroll = (footage * 0.65) % pitch;

      ctx.save();
      ctx.globalAlpha = reelVis;

      // Dark 35mm celluloid side rails
      ctx.fillStyle = "#080306";
      ctx.fillRect(0, 0, stripW, height);
      ctx.fillRect(width - stripW, 0, stripW, height);

      // Gold celluloid edge line
      ctx.fillStyle = "rgba(255, 209, 102, 0.25)";
      ctx.fillRect(stripW - 2, 0, 2, height);
      ctx.fillRect(width - stripW, 0, 2, height);

      // Scrolling rectangular sprocket holes
      ctx.fillStyle = "rgba(255, 226, 165, 0.34)";
      const holeOffsetX = Math.floor((stripW - holeW) / 2);
      for (let y = -pitch; y < height + pitch; y += pitch) {
        const hy = Math.round(y - scroll);
        ctx.fillRect(holeOffsetX, hy, holeW, holeH);
        ctx.fillRect(width - stripW + holeOffsetX, hy, holeW, holeH);
      }

      // Horizontal 35mm film frame divider bars
      if (footage > 60) {
        const framePitch = 240;
        const frameScroll = (footage * 0.65) % framePitch;
        ctx.fillStyle = "rgba(255, 209, 102, 0.11)";
        for (let fy = -framePitch; fy < height + framePitch; fy += framePitch) {
          const lineY = Math.round(fy - frameScroll);
          ctx.fillRect(stripW, lineY, width - stripW * 2, 2);
        }
      }

      // Subtle vertical film scratch shimmer
      if (!lowPower && footage > 150 && Math.sin(timeSec * 9) > 0.7) {
        const sx = stripW + ((Math.floor(timeSec * 17) * 97) % Math.max(40, width - stripW * 2));
        ctx.fillStyle = "rgba(255, 240, 200, 0.08)";
        ctx.fillRect(sx, 0, 1, height);
      }

      ctx.restore();
    }

    let lastTs = 0;
    function frame(ts) {
      if (document.hidden) {
        lastTs = ts;
        requestAnimationFrame(frame);
        return;
      }
      const dt = Math.min((ts - lastTs) / 1000 || 0.016, 0.05);
      lastTs = ts;
      const timeSec = ts / 1000;

      // Smooth reel footage camera (or driven by active answer drop)
      const prevFrameFootage = currentFootage;
      let dropEased = 0;
      let dropDoneCb = null;
      let dropBurstColor = null;
      let dropPts = 0;
      if (dropState) {
        dropState.elapsed += dt * 1000;
        const rawT = clamp(dropState.elapsed / dropState.durationMs, 0, 1);
        dropEased = easeSuspenseDrop(rawT);
        currentFootage = lerp(dropState.startFootage, dropState.endFootage, dropEased);
        targetFootage = dropState.endFootage;
        if (typeof dropState.onProgress === "function") {
          dropState.onProgress(currentFootage, rawT);
        }
        if (rawT >= 1) {
          dropDoneCb = dropState.onComplete;
          dropBurstColor = dropState.tierColor;
          dropPts = dropState.points;
        }
      } else {
        currentFootage += (targetFootage - currentFootage) * Math.min(1, dt * 4.5);
        if (Math.abs(targetFootage - currentFootage) < 0.3) currentFootage = targetFootage;
      }
      const frameVel = Math.max(0, (currentFootage - prevFrameFootage) / Math.max(dt, 0.008));

      if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
      if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.6);

      ctx.save();
      if (shakeTime > 0 && !lowPower) {
        const curAmp = shakeAmp * (shakeTime / 0.28);
        ctx.translate((Math.random() - 0.5) * curAmp * 2, (Math.random() - 0.5) * curAmp * 2);
      }

      // Background auditorium / reel gradient
      const colors = getReelColors(currentFootage);
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, colors.top);
      bgGrad.addColorStop(1, colors.bottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Soft warm projector cone during reel playback
      if (currentFootage >= 60 && !lowPower) {
        const coneAlpha = clamp(0.06 - currentFootage / 80000, 0.02, 0.06);
        ctx.fillStyle = "rgba(255, 215, 140, " + coneAlpha.toFixed(3) + ")";
        ctx.beginPath();
        ctx.moveTo(width * 0.5 - 30, 0);
        ctx.lineTo(width * 0.5 + 30, 0);
        ctx.lineTo(width * 0.85, height);
        ctx.lineTo(width * 0.15, height);
        ctx.closePath();
        ctx.fill();
      }

      // 35mm Film Reel Sprocket Tracks
      drawFilmReelTracks(currentFootage, timeSec);

      // Theater curtains, marquee, screen, and seats at 0 ft
      drawTheaterAuditorium(currentFootage, timeSec);

      // Floating projector dust motes & golden reel embers
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.y = (m.y - m.speedY * dt + 1) % 1;
        const mx = m.x * width + Math.sin(timeSec * 1.2 + m.phase) * 8;
        const my = m.y * height;
        if (m.gold) {
          ctx.fillStyle = "rgba(255, 209, 102, 0.42)";
        } else {
          ctx.fillStyle = "rgba(255, 240, 220, 0.2)";
        }
        ctx.fillRect(Math.round(mx), Math.round(my), m.r, m.r);
      }

      // Film reel milestone markers
      ctx.font = "11px 'Space Mono', monospace";
      ctx.textAlign = "left";
      const labelLeft = width < 640 ? 36 : 64;
      for (let k = 0; k < REEL_MARKERS.length; k++) {
        const marker = REEL_MARKERS[k];
        const my = height * 0.5 + (marker.footage - currentFootage) * 0.42;
        if (my > 60 && my < height - 40) {
          ctx.fillStyle = "rgba(255, 209, 102, 0.38)";
          ctx.fillText(marker.label, labelLeft, Math.round(my));
        }
      }

      // Equipped Theater Mascot sprite bobbing smoothly (or riding beside descending pill)
      if (!dropState && showBuddy && window.Krillion.Data) {
        const buddies = window.Krillion.Data.BUDDIES;
        const buddy = buddies.find(function (b) { return b.id === buddyId; }) || buddies[0];
        const pxSize = width < 640 ? 3 : 4;
        const bx = width < 640 ? width * 0.12 : width * 0.14;
        const baseY = currentFootage < 40 ? height * 0.64 : height * 0.44;
        const by = baseY + Math.sin(timeSec * 2.6) * 6;

        if (!lowPower) {
          ctx.fillStyle = "rgba(255, 209, 102, 0.14)";
          ctx.beginPath();
          ctx.arc(bx + pxSize * 5, by + pxSize * 5, pxSize * 8, 0, Math.PI * 2);
          ctx.fill();
        }
        drawPixelGrid(ctx, buddy.grid, buddy.palette, bx, by, pxSize);
      }

      // Krillion-style Answer-Drop Descent Sequence
      if (dropState) {
        const stripW = width < 640 ? 28 : 48;
        const trackLeft = stripW + 10;
        const trackRight = width - stripW - 10;
        const gainedFt = currentFootage - dropState.startFootage;

        // Vertical speed streaks during rapid descent
        if (!lowPower && frameVel > 55) {
          const streakAlpha = clamp((frameVel - 55) / 480, 0.06, 0.36);
          const streakCount = dropState.points >= 60 ? 14 : 7;
          ctx.save();
          ctx.strokeStyle = dropState.tierColor;
          ctx.globalAlpha = streakAlpha;
          ctx.lineWidth = 1.5;
          for (let si = 0; si < streakCount; si++) {
            const frac = (si + 0.5) / streakCount;
            const sx = trackLeft + 18 + frac * (trackRight - trackLeft - 36);
            const syOffset = ((timeSec * (420 + si * 37) + currentFootage * 1.3) % height);
            const sy = height - syOffset;
            const len = 18 + clamp(frameVel * 0.08, 0, 44);
            ctx.beginPath();
            ctx.moveTo(Math.round(sx), Math.round(sy));
            ctx.lineTo(Math.round(sx), Math.round(sy + len));
            ctx.stroke();
          }
          ctx.restore();
        }

        // Horizontal dashed tier threshold lines descending past center
        ctx.save();
        ctx.font = "bold 11px 'Space Mono', monospace";
        ctx.textAlign = "right";
        for (let ti = 0; ti < DROP_TIERS.length; ti++) {
          const dtier = DROP_TIERS[ti];
          if (dtier.pts > dropState.points) continue;
          const lineFt = dropState.startFootage + dtier.delta;
          const ly = height * 0.5 + (lineFt - currentFootage) * 0.55;
          if (ly > 64 && ly < height - 48) {
            const isTarget = dtier.pts === dropState.points;
            const passed = currentFootage >= lineFt - 6;
            ctx.globalAlpha = isTarget ? 0.92 : (passed ? 0.65 : 0.42);
            ctx.strokeStyle = dtier.color;
            ctx.lineWidth = isTarget ? 2 : 1.5;
            ctx.setLineDash([8, 6]);
            ctx.beginPath();
            ctx.moveTo(trackLeft, Math.round(ly));
            ctx.lineTo(trackRight, Math.round(ly));
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = dtier.color;
            ctx.fillText(dtier.label, trackRight - 6, Math.round(ly) - 6);
          }
        }
        ctx.restore();

        // Pill position & glowing cinema wake
        const pillX = width * 0.5;
        const pillY = lerp(height * 0.34, height * 0.5, dropEased);
        const rawTitle = dropState.label.toUpperCase();
        const clipped = rawTitle.length > 34 ? rawTitle.slice(0, 33) + "…" : rawTitle;
        const pillText = '"' + clipped + '" ▼';

        ctx.save();
        ctx.font = width < 640 ? "bold 13px 'Space Mono', monospace" : "bold 16px 'Space Mono', monospace";
        const textW = ctx.measureText(pillText).width;
        const pillW = Math.min(width - stripW * 2 - 24, Math.max(180, textW + 36));
        const pillH = width < 640 ? 44 : 50;

        // Vertical luminous wake behind descending pill
        const wakeH = 95 + dropEased * 45;
        const wakeGrad = ctx.createLinearGradient(pillX, pillY - wakeH, pillX, pillY);
        wakeGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
        wakeGrad.addColorStop(1, dropState.tierColor);
        ctx.globalAlpha = 0.24;
        ctx.fillStyle = wakeGrad;
        ctx.fillRect(Math.round(pillX - 6), Math.round(pillY - wakeH), 12, Math.round(wakeH));
        ctx.globalAlpha = 1;

        if (!lowPower) {
          dropState.wake.push({
            x: pillX + (Math.random() - 0.5) * (pillW * 0.65),
            y: pillY - pillH * 0.35,
            vy: -(45 + Math.random() * 55),
            life: 1,
            size: Math.random() < 0.5 ? 2 : 3
          });
          if (dropState.wake.length > 26) dropState.wake.shift();
        }
        for (let wi = dropState.wake.length - 1; wi >= 0; wi--) {
          const wp = dropState.wake[wi];
          wp.y += wp.vy * dt;
          wp.life -= dt * 1.9;
          if (wp.life <= 0) {
            dropState.wake.splice(wi, 1);
            continue;
          }
          ctx.globalAlpha = clamp(wp.life * 0.75, 0, 1);
          ctx.fillStyle = dropState.tierColor;
          ctx.fillRect(Math.round(wp.x), Math.round(wp.y), wp.size, wp.size);
        }
        ctx.globalAlpha = 1;

        // Draw tilted/level cinema pill
        ctx.translate(pillX, pillY);
        if (dropState.points <= 10) {
          ctx.rotate(-0.08 * (1 - dropEased * 0.4));
        }
        ctx.shadowColor = dropState.tierColor;
        ctx.shadowBlur = 18;
        ctx.fillStyle = "rgba(18, 6, 16, 0.94)";
        ctx.fillRect(-pillW / 2, -pillH / 2, pillW, pillH);
        ctx.shadowBlur = 0;

        // Subtle scanlines inside pill
        ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
        for (let sy = -pillH / 2 + 4; sy < pillH / 2; sy += 6) {
          ctx.fillRect(-pillW / 2 + 2, sy, pillW - 4, 2);
        }

        ctx.strokeStyle = dropState.tierColor;
        ctx.lineWidth = 2;
        ctx.strokeRect(-pillW / 2, -pillH / 2, pillW, pillH);

        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(pillText, 0, 0);

        // Live footage delta caption below pill
        ctx.font = "bold 11px 'Space Mono', monospace";
        ctx.fillStyle = dropState.tierColor;
        ctx.fillText("+" + Math.max(0, Math.round(gainedFt)).toLocaleString() + " ft", 0, pillH / 2 + 16);
        ctx.restore();

        // Equipped buddy riding beside the falling pill
        if (showBuddy && window.Krillion.Data) {
          const buddies = window.Krillion.Data.BUDDIES;
          const buddy = buddies.find(function (b) { return b.id === buddyId; }) || buddies[0];
          const pxSize = width < 640 ? 3 : 4;
          const spriteSize = buddy.grid.length * pxSize;
          const bx = Math.min(width - stripW - spriteSize - 6, pillX + pillW / 2 + 12);
          const by = pillY - spriteSize / 2 + Math.sin(timeSec * 9) * 3;
          if (!lowPower) {
            ctx.fillStyle = "rgba(255, 209, 102, 0.16)";
            ctx.beginPath();
            ctx.arc(bx + spriteSize * 0.5, by + spriteSize * 0.5, pxSize * 7.5, 0, Math.PI * 2);
            ctx.fill();
          }
          drawPixelGrid(ctx, buddy.grid, buddy.palette, bx, by, pxSize);
        }

        if (dropDoneCb) {
          dropState = null;
          if (dropPts >= 85 && !lowPower) {
            shakeTime = 0.28;
            shakeAmp = dropPts >= 100 ? 7 : 4.5;
            flashAlpha = dropPts >= 100 ? 0.32 : 0.18;
            flashColor = dropBurstColor;
          }
          spawnBurst(dropBurstColor, width * 0.5, height * 0.5, dropPts >= 85 ? 40 : 24);
          dropDoneCb();
        }
      }

      // Burst particles
      for (let b = bursts.length - 1; b >= 0; b--) {
        const sp = bursts[b];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 90 * dt;
        sp.life -= dt * 1.3;
        if (sp.life <= 0) {
          bursts.splice(b, 1);
          continue;
        }
        ctx.globalAlpha = clamp(sp.life, 0, 1);
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
        ctx.globalAlpha = 1;
      }

      ctx.restore();

      if (flashAlpha > 0.005 && !lowPower) {
        ctx.save();
        ctx.globalAlpha = flashAlpha;
        ctx.fillStyle = flashColor || "#ffd166";
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      requestAnimationFrame(frame);
    }

    let resizeTimer = null;
    initEntities();
    resize();
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 60);
    });
    requestAnimationFrame(frame);

    return {
      setTargetDepth: function (d) {
        targetFootage = clamp(d, 0, 7000);
      },
      snapDepth: function (d) {
        currentFootage = targetFootage = clamp(d, 0, 7000);
      },
      setBuddy: function (id) {
        buddyId = id || "popcorn";
      },
      setLowPower: function (val) {
        lowPower = Boolean(val);
        initEntities();
        resize();
      },
      spawnBurst: spawnBurst,
      startAnswerDrop: startAnswerDrop,
      cancelAnswerDrop: cancelAnswerDrop
    };
  }

  window.Krillion.OceanCanvas = {
    create: createOceanCanvas,
    drawSpriteToCanvas: drawSpriteToCanvas,
    drawTierCreatureToCanvas: drawTierCreatureToCanvas
  };
})();
