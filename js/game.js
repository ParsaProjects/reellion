(function () {
  "use strict";

  window.Krillion = window.Krillion || {};

  const STORAGE_KEY = "krillion_movie_dive_v1";
  const ROUND_SECONDS = 25;
  const TIMER_CIRCUMFERENCE = 2 * Math.PI * 27;

  const DEFAULT_STATE = {
    playerName: "Player 1",
    settings: {
      sound: true,
      corrections: true,
      colorblind: false,
      lowPower: false
    },
    equippedBuddy: "popcorn",
    stats: {
      played: 0,
      streak: 0,
      lastDailyDate: null,
      totalScore: 0,
      bestDepth: 0
    },
    completedDailies: {},
    recentPromptIds: []
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULT_STATE));
      const parsed = JSON.parse(raw);
      return {
        playerName: parsed.playerName || "Player 1",
        settings: Object.assign({}, DEFAULT_STATE.settings, parsed.settings || {}),
        equippedBuddy: (parsed.equippedBuddy && parsed.equippedBuddy !== "krill") ? parsed.equippedBuddy : "popcorn",
        stats: Object.assign({}, DEFAULT_STATE.stats, parsed.stats || {}),
        completedDailies: parsed.completedDailies || {},
        recentPromptIds: Array.isArray(parsed.recentPromptIds) ? parsed.recentPromptIds.slice(-65) : []
      };
    } catch (e) {
      return JSON.parse(JSON.stringify(DEFAULT_STATE));
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore storage quota errors
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    const Data = window.Krillion.Data;
    const Audio = window.Krillion.Audio;
    const OceanCanvas = window.Krillion.OceanCanvas;
    const Online = window.Krillion.Online;

    let state = loadState();
    const ocean = OceanCanvas.create(document.getElementById("ocean-canvas"));

    // Active run state
    let run = null;
    let pendingVsChallenge = null;
    let onlineRoomInviteUrl = "";
    let onlineSelectedPrompts = null;
    let onlineSelectedReelKey = "daily";
    let timerInterval = null;
    let countdownInterval = null;
    let nextDiveInterval = null;
    let roundEndTime = 0;
    let lastTickSec = ROUND_SECONDS;
    let lastAdvanceTs = 0;
    let lastRevealTs = 0;

    // DOM Cache
    const views = {
      landing: document.getElementById("view-landing"),
      countdown: document.getElementById("view-countdown"),
      gameplay: document.getElementById("view-gameplay"),
      summary: document.getElementById("view-summary")
    };

    const hudDepthWrap = document.getElementById("hud-depth-wrap");
    const hudDepth = document.getElementById("hud-depth");
    const hudCenter = document.getElementById("hud-center");
    const hudProgress = document.getElementById("hud-progress");
    const hudPromptLabel = document.getElementById("hud-prompt-label");
    const hudScoreWrap = document.getElementById("hud-score-wrap");
    const hudScore = document.getElementById("hud-score");

    const rulerTicks = document.getElementById("ruler-ticks");
    const rulerThresholds = document.getElementById("ruler-thresholds");
    const rulerYou = document.getElementById("ruler-you");
    const rulerRival = document.getElementById("ruler-rival");
    const rulerRivalTag = document.getElementById("ruler-rival-tag");

    const hudVsPill = document.getElementById("hud-vs-pill");
    const hudVsYou = document.getElementById("hud-vs-you");
    const hudVsRival = document.getElementById("hud-vs-rival");
    const revealVsLine = document.getElementById("reveal-vs-line");
    const vsBanner = document.getElementById("vs-banner");
    const vsBannerText = document.getElementById("vs-banner-text");

    const landingDiveBadge = document.getElementById("landing-dive-badge");
    const landingBuddyPill = document.getElementById("landing-buddy-pill");
    const btnStartDaily = document.getElementById("btn-start-daily");
    const btnStartDailyLabel = document.getElementById("btn-start-daily-label");

    const countdownModeLabel = document.getElementById("countdown-mode-label");
    const countdownNum = document.getElementById("countdown-num");

    const promptCategory = document.getElementById("prompt-category");
    const promptCard = document.querySelector(".prompt-card");
    const timerRingWrap = document.getElementById("timer-ring-wrap");
    const timerRing = document.getElementById("timer-ring");
    const timerText = document.getElementById("timer-text");
    const promptText = document.getElementById("prompt-text");
    const answerForm = document.getElementById("answer-form");
    const inputGroup = document.getElementById("input-group");
    const answerInput = document.getElementById("answer-input");
    const answerFeedback = document.getElementById("answer-feedback");
    const btnAutocorrectPill = document.getElementById("btn-autocorrect-pill");
    const suggestionBar = document.getElementById("suggestion-bar");
    const revealAutocorrectNote = document.getElementById("reveal-autocorrect-note");

    let pendingSuggestions = [];
    let pendingTypedRaw = "";
    let dropRoundToken = 0;
    let isDropping = false;

    const revealPanel = document.getElementById("reveal-panel");
    const revealGemBanner = document.getElementById("reveal-gem-banner");
    const revealCreatureCanvas = document.getElementById("reveal-creature-canvas");
    const revealTierBadge = document.getElementById("reveal-tier-badge");
    const revealAnswerName = document.getElementById("reveal-answer-name");
    const revealPts = document.getElementById("reveal-pts");
    const revealDepth = document.getElementById("reveal-depth");
    const revealPicks = document.getElementById("reveal-picks");
    const revealFact = document.getElementById("reveal-fact");
    const btnNextPrompt = document.getElementById("btn-next-prompt");
    const btnUnlimitedSurface = document.getElementById("btn-unlimited-surface");

    const toastEl = document.getElementById("toast");
    let toastTimer = null;

    function showToast(msg) {
      toastEl.textContent = msg;
      toastEl.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        toastEl.hidden = true;
      }, 2400);
    }

    function applySettings() {
      document.documentElement.setAttribute("data-colorblind", String(state.settings.colorblind));
      document.documentElement.setAttribute("data-low-power", String(state.settings.lowPower));
      ocean.setLowPower(state.settings.lowPower);
      ocean.setBuddy(state.equippedBuddy);
      Audio.setEnabled(state.settings.sound);

      document.getElementById("icon-sound-on").hidden = !state.settings.sound;
      document.getElementById("icon-sound-off").hidden = state.settings.sound;

      document.getElementById("toggle-sound").checked = state.settings.sound;
      document.getElementById("toggle-corrections").checked = state.settings.corrections;
      document.getElementById("toggle-colorblind").checked = state.settings.colorblind;
      document.getElementById("toggle-low-power").checked = state.settings.lowPower;

      btnAutocorrectPill.textContent = "AUTOCORRECT: " + (state.settings.corrections ? "ON" : "OFF");
      btnAutocorrectPill.classList.toggle("is-off", !state.settings.corrections);

      const buddyObj = Data.BUDDIES.find(function (b) { return b.id === state.equippedBuddy; }) || Data.BUDDIES[0];
      landingBuddyPill.textContent = "MASCOT: " + buddyObj.name.toUpperCase();
    }

    function showView(name) {
      document.body.setAttribute("data-view", name);
      if (name !== "gameplay" && name !== "countdown") {
        clearTimers();
      }
      Object.keys(views).forEach(function (k) {
        views[k].hidden = k !== name;
      });

      const inGameplay = name === "gameplay" || name === "countdown";
      hudDepthWrap.hidden = !inGameplay;
      hudCenter.hidden = name !== "gameplay";
      hudScoreWrap.hidden = !inGameplay;
      rulerThresholds.hidden = name !== "gameplay";
      if (name !== "gameplay") {
        rulerRival.hidden = true;
        document.body.classList.remove("keyboard-open");
      }
    }

    function resolveTierColor(tier) {
      if (tier && tier.cssVar && window.getComputedStyle) {
        const val = window.getComputedStyle(document.documentElement).getPropertyValue(tier.cssVar).trim();
        if (val) return val;
      }
      return (tier && tier.color) || "#ffd166";
    }

    function getRivalProgress(completedRounds) {
      if (!run || !run.vs || !run.vs.rival) return { score: 0, depth: 0 };
      const res = run.vs.rival.results || [];
      let score = 0;
      let depth = 0;
      const limit = Math.min(completedRounds, res.length);
      for (let i = 0; i < limit; i++) {
        score += res[i].points || 0;
        depth += res[i].depth || 0;
      }
      return { score: score, depth: depth };
    }

    function updateVsHud(completedRounds) {
      if (!run || !run.vs || !run.vs.rival) {
        hudVsPill.hidden = true;
        rulerRival.hidden = true;
        return;
      }
      const rivalProg = getRivalProgress(completedRounds);
      const myLabel = run.vs.myName || "YOU";
      hudVsPill.hidden = false;
      hudVsYou.textContent = myLabel.toUpperCase() + ": " + run.depth.toLocaleString() + " ft";
      hudVsRival.textContent = run.vs.rival.name.toUpperCase() + ": " + rivalProg.depth.toLocaleString() + " ft";
      rulerRivalTag.textContent = run.vs.rival.name.slice(0, 6).toUpperCase();
      rulerRival.hidden = false;
    }

    function renderRuler(depth, rivalDepth) {
      const base = Math.max(0, Math.floor(depth / 500) * 500);
      rulerTicks.innerHTML = "";
      for (let i = 0; i <= 5; i++) {
        const val = base + i * 100;
        const div = document.createElement("div");
        div.className = "ruler-tick";
        div.textContent = val === 0 ? "0 ft" : val + " ft";
        rulerTicks.appendChild(div);
      }
      const pct = 4 + ((depth - base) / 500) * 86;
      rulerYou.style.top = Math.min(92, Math.max(4, pct)) + "%";
      if (typeof rivalDepth === "number" && !rulerRival.hidden) {
        const rPct = 4 + ((rivalDepth - base) / 500) * 86;
        rulerRival.style.top = Math.min(92, Math.max(4, rPct)) + "%";
      }
    }

    function refreshLanding() {
      const today = Data.getTodayDateStr();
      const diveNum = Data.getDiveNumber(today);
      landingDiveBadge.textContent = "SHOWING #" + diveNum;
      const done = state.completedDailies[today];
      btnStartDailyLabel.textContent = done ? "VIEW TICKET STUB" : "ROLL FILM";
      renderRuler(0);
      ocean.setTargetDepth(0);
    }

    function animateNumber(el, fromVal, toVal, suffix) {
      const start = performance.now();
      const duration = 520;
      function step(now) {
        const t = Math.min(1, (now - start) / duration);
        const val = Math.round(fromVal + (toVal - fromVal) * t);
        el.textContent = val.toLocaleString() + (suffix || "");
        if (t < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    function renderProgressSquares() {
      hudProgress.innerHTML = "";
      if (run.mode === "unlimited") {
        hudPromptLabel.textContent = "UNLIMITED #" + (run.index + 1);
        return;
      }
      const total = run.prompts.length;
      hudPromptLabel.textContent = "PROMPT " + Math.min(run.index + 1, total) + " OF " + total;
      for (let i = 0; i < total; i++) {
        const sq = document.createElement("div");
        sq.className = "progress-sq";
        if (i < run.results.length) {
          sq.classList.add(run.results[i].points > 0 ? "done" : "missed");
        } else if (i === run.index && revealPanel.hidden) {
          sq.classList.add("active");
        }
        hudProgress.appendChild(sq);
      }
    }

    function clearTimers() {
      clearInterval(timerInterval);
      clearInterval(countdownInterval);
      timerInterval = null;
      countdownInterval = null;
      dropRoundToken += 1;
      isDropping = false;
      if (promptCard) promptCard.classList.remove("is-dropping");
      if (ocean && typeof ocean.cancelAnswerDrop === "function") {
        ocean.cancelAnswerDrop();
      }
    }

    function startRun(config) {
      clearTimers();
      run = {
        mode: config.mode, // "daily" | "archive" | "pack" | "unlimited" | "vs"
        title: config.title,
        dateStr: config.dateStr || null,
        diveNumber: config.diveNumber || null,
        packId: config.packId || null,
        prompts: config.prompts.slice(),
        vs: config.vs || null,
        index: 0,
        score: 0,
        depth: 0,
        results: []
      };

      hudScore.textContent = "0";
      hudDepth.textContent = "0 ft";
      ocean.snapDepth(0);
      updateVsHud(0);
      renderRuler(0, 0);

      // Brief countdown before dropping underwater
      showView("countdown");
      countdownModeLabel.textContent = run.title.toUpperCase();
      let count = 3;
      countdownNum.textContent = String(count);
      Audio.playDescend();

      countdownInterval = setInterval(function () {
        count -= 1;
        if (count > 0) {
          countdownNum.textContent = String(count);
          Audio.playTick(false);
        } else {
          clearInterval(countdownInterval);
          countdownInterval = null;
          ocean.setTargetDepth(150);
          showView("gameplay");
          loadPrompt();
        }
      }, 650);
    }

    function recordRecentPrompt(promptId) {
      if (!promptId) return;
      const list = Array.isArray(state.recentPromptIds) ? state.recentPromptIds.filter(function (x) { return x !== promptId; }) : [];
      list.push(promptId);
      state.recentPromptIds = list.slice(-65);
      saveState(state);
    }

    function getNextUnlimitedPrompt() {
      const pool = Data.PROMPTS;
      const usedIds = run.results.map(function (r) { return r.prompt.id; });
      const recentStored = Array.isArray(state.recentPromptIds) ? state.recentPromptIds : [];
      const freshRun = pool.filter(function (p) { return usedIds.indexOf(p.id) === -1; });
      let fresh = freshRun.filter(function (p) { return recentStored.indexOf(p.id) === -1; });
      if (fresh.length === 0) {
        const veryRecent = recentStored.slice(-20);
        fresh = freshRun.filter(function (p) { return veryRecent.indexOf(p.id) === -1; });
      }
      if (fresh.length === 0) {
        fresh = freshRun.length > 0 ? freshRun : pool;
      }

      const recentPrompts = run.results.slice(-3).map(function (r) { return r.prompt; });
      const getFam = typeof Data.getPromptFamily === "function"
        ? Data.getPromptFamily
        : function (p) { return p.category || "genre"; };
      const getDom = typeof Data.getPromptDomain === "function"
        ? Data.getPromptDomain
        : function () { return "movie"; };

      const prevFam = recentPrompts.length > 0 ? getFam(recentPrompts[recentPrompts.length - 1]) : null;
      const cooldownFams = { director: true, person: true, decade: true, franchise: true, "disney-nick": true };
      const recentCooldown = Object.create(null);
      recentPrompts.forEach(function (rp) {
        const rf = getFam(rp);
        if (cooldownFams[rf]) recentCooldown[rf] = true;
      });

      // Enforce ~50/50 Movies vs Non-Movies mix
      let nonMovieTotal = 0;
      let movieTotal = 0;
      run.results.forEach(function (r) {
        if (getDom(r.prompt) === "non-movie") nonMovieTotal += 1;
        else movieTotal += 1;
      });
      let preferDomain = null;
      const lastTwo = run.results.slice(-2);
      if (lastTwo.length === 2 && getDom(lastTwo[0].prompt) === getDom(lastTwo[1].prompt)) {
        preferDomain = getDom(lastTwo[0].prompt) === "non-movie" ? "movie" : "non-movie";
      } else if (run.results.length >= 2 && Math.abs(nonMovieTotal - movieTotal) >= 2) {
        preferDomain = nonMovieTotal < movieTotal ? "non-movie" : "movie";
      }

      let candidates = fresh.filter(function (p) {
        const fam = getFam(p);
        if (prevFam && fam === prevFam) return false;
        if (recentCooldown[fam]) return false;
        if (preferDomain && getDom(p) !== preferDomain) return false;
        return true;
      });
      if (candidates.length === 0) {
        candidates = fresh.filter(function (p) {
          const fam = getFam(p);
          if (prevFam && fam === prevFam) return false;
          if (recentCooldown[fam]) return false;
          return true;
        });
      }
      if (candidates.length === 0 && prevFam) {
        candidates = fresh.filter(function (p) { return getFam(p) !== prevFam; });
      }
      if (candidates.length === 0) {
        candidates = fresh;
      }
      return candidates[Math.floor(Math.random() * candidates.length)];
    }

    function loadPrompt() {
      if (run.mode === "unlimited" && run.index >= run.prompts.length) {
        run.prompts.push(getNextUnlimitedPrompt());
      }
      const prompt = run.prompts[run.index];
      renderProgressSquares();

      promptCategory.textContent = prompt.category.toUpperCase();
      promptText.textContent = prompt.text;
      answerForm.hidden = false;
      revealPanel.hidden = true;
      revealPanel.classList.remove("is-gem");
      revealGemBanner.hidden = true;
      revealVsLine.hidden = true;
      revealAutocorrectNote.hidden = true;
      suggestionBar.innerHTML = "";
      suggestionBar.hidden = true;
      pendingSuggestions = [];
      pendingTypedRaw = "";
      btnNextPrompt.disabled = false;
      answerInput.value = "";
      answerInput.disabled = false;
      answerFeedback.textContent = "";
      inputGroup.classList.remove("shake");

      updateVsHud(run.index);
      const rProg = getRivalProgress(run.index);
      renderRuler(run.depth, rProg.depth);

      timerRingWrap.classList.remove("urgent");
      timerRing.style.strokeDasharray = TIMER_CIRCUMFERENCE.toFixed(2);
      timerRing.style.strokeDashoffset = "0";
      timerText.textContent = String(ROUND_SECONDS);

      setTimeout(function () {
        answerInput.focus();
      }, 30);

      roundEndTime = performance.now() + ROUND_SECONDS * 1000;
      lastTickSec = ROUND_SECONDS;

      clearInterval(timerInterval);
      timerInterval = setInterval(function () {
        const remainingMs = Math.max(0, roundEndTime - performance.now());
        const remainingSec = Math.ceil(remainingMs / 1000);
        const fraction = remainingMs / (ROUND_SECONDS * 1000);
        timerRing.style.strokeDashoffset = String(TIMER_CIRCUMFERENCE * (1 - fraction));
        timerText.textContent = String(remainingSec);

        if (remainingSec <= 6) {
          timerRingWrap.classList.add("urgent");
        }
        if (remainingSec !== lastTickSec && remainingSec > 0 && remainingSec <= 5) {
          Audio.playTick(true);
        }
        lastTickSec = remainingSec;

        if (remainingMs <= 0) {
          clearInterval(timerInterval);
          timerInterval = null;
          handleTimeout();
        }
      }, 80);
    }

    function triggerShake(msg) {
      answerFeedback.textContent = msg;
      inputGroup.classList.remove("shake");
      void inputGroup.offsetWidth;
      inputGroup.classList.add("shake");
      Audio.playInvalid();
    }

    function acceptSuggestionChoice(chosen, typed) {
      if (!run || !revealPanel.hidden || !chosen) return;
      answerInput.value = chosen.canonical;
      suggestionBar.innerHTML = "";
      suggestionBar.hidden = true;
      pendingSuggestions = [];
      clearInterval(timerInterval);
      timerInterval = null;
      completeRound(chosen, true, typed);
    }

    function renderSuggestionChips(suggestions, raw) {
      suggestionBar.innerHTML = "";
      suggestions.forEach(function (sug, idx) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "suggestion-btn" + (idx === 0 ? " is-primary" : " is-secondary");
        if (idx === 0) btn.id = "btn-use-suggestion";
        btn.textContent = suggestions.length === 1
          ? 'Did you mean "' + sug.canonical + '"? — Press Enter or click to use'
          : (idx === 0 ? 'Enter: "' + sug.canonical + '"' : sug.canonical);
        btn.addEventListener("click", function () {
          acceptSuggestionChoice(sug, pendingTypedRaw || raw);
        });
        suggestionBar.appendChild(btn);
      });
      suggestionBar.hidden = false;
    }

    function handleSubmit(e) {
      e.preventDefault();
      if (!run || !revealPanel.hidden || isDropping) return;
      const raw = answerInput.value.trim();
      if (!raw) {
        if (performance.now() - lastAdvanceTs < 280) return;
        triggerShake("Type an answer before rolling!");
        return;
      }

      const prompt = run.prompts[run.index];

      // 1. If user pressed Enter again to accept the primary suggestion, lock it in
      if (pendingSuggestions.length > 0 && raw === pendingTypedRaw) {
        acceptSuggestionChoice(pendingSuggestions[0], raw);
        return;
      }

      // 2. Check unambiguous exact / variation match (never requires confirmation)
      const exact = Data.matchAnswer(prompt, raw, false);
      if (exact) {
        suggestionBar.innerHTML = "";
        suggestionBar.hidden = true;
        pendingSuggestions = [];
        clearInterval(timerInterval);
        timerInterval = null;
        completeRound(exact.answer, false, raw);
        return;
      }

      // 3. Suggest up to 3 fuzzy/stem matches when Answer Corrections is enabled
      if (state.settings.corrections) {
        const list = typeof Data.getSuggestions === "function"
          ? Data.getSuggestions(prompt, raw, 3)
          : (function () { const s = Data.getSuggestion(prompt, raw); return s ? [s] : []; })();
        if (list.length > 0) {
          pendingSuggestions = list;
          pendingTypedRaw = raw;
          renderSuggestionChips(list, raw);
          answerFeedback.textContent = "";
          Audio.playClick();
          answerInput.focus();
          return;
        }
      }

      pendingSuggestions = [];
      suggestionBar.innerHTML = "";
      suggestionBar.hidden = true;
      triggerShake("Not recognized for this prompt—keep trying!");
      answerInput.select();
    }

    function handleTimeout() {
      if (!run || !revealPanel.hidden) return;
      Audio.playTimeout();
      completeRound(null, false, "");
    }

    function completeRound(answerObj, corrected, rawTyped) {
      lastRevealTs = performance.now();
      answerInput.blur();
      document.body.classList.remove("keyboard-open");
      const prompt = run.prompts[run.index];
      const points = answerObj ? answerObj.points : 0;
      const tier = Data.getTierInfo(points);
      const prevScore = run.score;
      const prevDepth = run.depth;

      run.score += points;
      run.depth += tier.depth;

      run.results.push({
        prompt: prompt,
        answer: answerObj,
        corrected: corrected,
        points: points,
        depth: tier.depth,
        tier: tier
      });
      recordRecentPrompt(prompt.id);

      renderProgressSquares();
      answerForm.hidden = true;
      const isGem = Boolean(answerObj && (answerObj.gem || points >= 100));
      revealPanel.classList.toggle("is-gem", isGem);
      revealGemBanner.hidden = !isGem;

      OceanCanvas.drawTierCreatureToCanvas(revealCreatureCanvas, points);

      revealTierBadge.textContent = tier.name + (corrected ? " · AUTOCORRECTED" : "");
      revealTierBadge.style.color = tier.color;
      revealAnswerName.textContent = answerObj ? answerObj.canonical : "Time expired!";
      revealPts.textContent = "+" + points + " PTS";
      revealPts.style.color = tier.color;
      revealDepth.textContent = "+" + tier.depth + " ft";

      if (corrected && answerObj && rawTyped) {
        revealAutocorrectNote.textContent = '✨ Autocorrected "' + rawTyped + '" → ' + answerObj.canonical;
        revealAutocorrectNote.hidden = false;
      } else {
        revealAutocorrectNote.hidden = true;
      }

      if (answerObj) {
        revealPicks.textContent = answerObj.picks.toLocaleString() + " other players chose this";
      } else {
        revealPicks.textContent = "0 ft rolled this round — tap The Cuts at the end to see top picks.";
      }

      if (answerObj && answerObj.fact) {
        revealFact.textContent = answerObj.fact;
        revealFact.hidden = false;
      } else {
        revealFact.hidden = true;
      }

      if (run.vs && run.vs.rival) {
        if (run.vs.type === "online") {
          Online.send({
            type: "answer",
            roundIndex: run.index,
            canonical: answerObj ? answerObj.canonical : null,
            points: points,
            depth: tier.depth
          });
          updateOnlineRevealState();
        } else {
          const rRound = run.vs.rival.results[run.index] || { canonical: null, points: 0 };
          const rPickText = rRound.canonical ? rRound.canonical + " (+" + rRound.points + ")" : "Timed out (+0)";
          let outcome = "TIE REEL";
          if (points > rRound.points) outcome = "YOU WIN THIS REEL!";
          else if (points < rRound.points) outcome = run.vs.rival.name.toUpperCase() + " TAKES THIS REEL";
          revealVsLine.textContent = run.vs.rival.name + " picked: " + rPickText + " · " + outcome;
          revealVsLine.hidden = false;
          const isFinal = run.mode !== "unlimited" && run.index >= run.prompts.length - 1;
          btnNextPrompt.textContent = isFinal ? "END CREDITS ▲" : "NEXT REEL ▼";
          btnNextPrompt.disabled = false;
        }
      } else {
        revealVsLine.hidden = true;
        const isFinalStandard = run.mode !== "unlimited" && run.index >= run.prompts.length - 1;
        btnNextPrompt.textContent = isFinalStandard ? "END CREDITS ▲" : "NEXT REEL ▼";
        btnNextPrompt.disabled = false;
      }

      btnUnlimitedSurface.hidden = run.mode !== "unlimited";

      const settleReveal = function () {
        revealPanel.hidden = false;
        revealPanel.classList.add("is-settling");
        setTimeout(function () { revealPanel.classList.remove("is-settling"); }, 360);
        lastRevealTs = performance.now();
        if (answerObj) {
          Audio.playTierReveal(points);
        }
        animateNumber(hudScore, prevScore, run.score, "");
        hudDepth.textContent = run.depth.toLocaleString() + " ft";
        updateVsHud(run.index + 1);
        const rProgAfter = getRivalProgress(run.index + 1);
        renderRuler(run.depth, rProgAfter.depth);
      };

      if (answerObj && points > 0 && ocean && typeof ocean.startAnswerDrop === "function") {
        revealPanel.hidden = true;
        isDropping = true;
        const myToken = ++dropRoundToken;
        if (promptCard) promptCard.classList.add("is-dropping");
        Audio.playDescend();
        ocean.startAnswerDrop({
          label: answerObj.canonical,
          points: points,
          tierName: tier.name,
          tierColor: resolveTierColor(tier),
          startFootage: prevDepth,
          endFootage: run.depth,
          onProgress: function (curFt) {
            if (myToken !== dropRoundToken) return;
            hudDepth.textContent = Math.round(curFt).toLocaleString() + " ft";
            const rProgMid = getRivalProgress(run.index + 1);
            renderRuler(curFt, rProgMid ? rProgMid.depth : null);
          },
          onComplete: function () {
            if (myToken !== dropRoundToken) return;
            isDropping = false;
            if (promptCard) promptCard.classList.remove("is-dropping");
            ocean.setTargetDepth(Math.max(200, run.depth));
            settleReveal();
          }
        });
      } else {
        revealPanel.hidden = false;
        if (answerObj) {
          Audio.playTierReveal(points);
          ocean.spawnBurst(resolveTierColor(tier));
        }
        animateNumber(hudScore, prevScore, run.score, "");
        animateNumber(hudDepth, prevDepth, run.depth, " ft");
        const visualDepth = Math.max(200, run.depth);
        ocean.setTargetDepth(visualDepth);
        updateVsHud(run.index + 1);
        const rProgAfter = getRivalProgress(run.index + 1);
        renderRuler(run.depth, rProgAfter.depth);
      }
    }

    function updateOnlineRevealState() {
      if (!run || !run.vs || run.vs.type !== "online") return;
      const myRound = run.results[run.index];
      if (!myRound) return;
      const rRound = run.vs.rival.results[run.index];
      const isFinal = run.index >= run.prompts.length - 1;

      if (rRound) {
        const rPickText = rRound.canonical ? rRound.canonical + " (+" + rRound.points + ")" : "Timed out (+0)";
        let outcome = "TIE REEL";
        if (myRound.points > rRound.points) outcome = "YOU WIN THIS REEL!";
        else if (myRound.points < rRound.points) outcome = run.vs.rival.name.toUpperCase() + " TAKES THIS REEL";
        revealVsLine.textContent = run.vs.rival.name + " picked: " + rPickText + " · " + outcome;
        revealVsLine.hidden = false;
        btnNextPrompt.disabled = false;
        btnNextPrompt.textContent = isFinal ? "END CREDITS ▲" : "NEXT REEL ▼";
        updateVsHud(run.index + 1);
        renderRuler(run.depth, getRivalProgress(run.index + 1).depth);
      } else if (run.vs.disconnected) {
        revealVsLine.textContent = run.vs.rival.name + " disconnected — continuing solo.";
        revealVsLine.hidden = false;
        btnNextPrompt.disabled = false;
        btnNextPrompt.textContent = isFinal ? "END CREDITS ▲" : "NEXT REEL ▼";
      } else {
        revealVsLine.textContent = "Waiting for " + run.vs.rival.name + " to lock in their answer...";
        revealVsLine.hidden = false;
        btnNextPrompt.disabled = true;
        btnNextPrompt.textContent = "WAITING FOR RIVAL...";
      }
    }

    function advanceFromReveal(fromRemote) {
      if (!run || revealPanel.hidden) return;
      if (!fromRemote && btnNextPrompt.disabled) return;
      const now = performance.now();
      if (!fromRemote && now - lastRevealTs < 350) return;
      if (now - lastAdvanceTs < 250) return;
      lastAdvanceTs = now;

      Audio.playClick();

      if (run.vs && run.vs.type === "online" && !fromRemote && !run.vs.disconnected) {
        Online.send({ type: "next", nextIndex: run.index + 1 });
      }

      if (run.mode !== "unlimited" && run.index >= run.prompts.length - 1) {
        finishRun();
        return;
      }
      run.index += 1;
      loadPrompt();
    }

    function computePercentile(score, count) {
      const rounds = Math.max(1, count);
      const mean = rounds * 44;
      const sd = Math.max(25, Math.sqrt(rounds) * 42);
      const z = (score - mean) / sd;
      // Standard normal CDF approximation
      const t = 1 / (1 + 0.2316419 * Math.abs(z));
      const d = 0.3989423 * Math.exp((-z * z) / 2);
      const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
      const cdf = z > 0 ? 1 - p : p;
      return Math.max(1, Math.min(99, Math.round(cdf * 100)));
    }

    function finishRun() {
      if (!run || run.finished) return;
      run.finished = true;
      revealPanel.hidden = true;
      clearTimers();
      Audio.playSurface();
      ocean.setTargetDepth(0);

      // Update Logbook stats
      state.stats.played += 1;
      state.stats.totalScore += run.score;
      if (run.depth > state.stats.bestDepth) {
        state.stats.bestDepth = run.depth;
      }

      if (run.mode === "daily" && run.dateStr) {
        const parsedUtc = Date.parse(run.dateStr + "T00:00:00Z");
        const prevUtc = new Date((Number.isFinite(parsedUtc) ? parsedUtc : Date.now()) - 86400000);
        const yStr = prevUtc.getUTCFullYear() + "-" +
          String(prevUtc.getUTCMonth() + 1).padStart(2, "0") + "-" +
          String(prevUtc.getUTCDate()).padStart(2, "0");

        if (state.stats.lastDailyDate === yStr) {
          state.stats.streak += 1;
        } else if (state.stats.lastDailyDate !== run.dateStr) {
          state.stats.streak = 1;
        }
        state.stats.lastDailyDate = run.dateStr;

        state.completedDailies[run.dateStr] = {
          dateStr: run.dateStr,
          diveNumber: run.diveNumber,
          score: run.score,
          depth: run.depth,
          results: run.results.map(function (r) {
            return {
              promptId: r.prompt.id,
              canonical: r.answer ? r.answer.canonical : null,
              points: r.points,
              depth: r.depth
            };
          })
        };
      }

      saveState(state);
      renderSummary(run);
    }

    function hydrateSavedDaily(saved) {
      const daily = Data.getDailyDive(saved.dateStr);
      return {
        mode: "daily",
        title: "Showing #" + (saved.diveNumber || daily.diveNumber),
        dateStr: saved.dateStr,
        diveNumber: saved.diveNumber || daily.diveNumber,
        score: saved.score,
        depth: saved.depth,
        results: saved.results.map(function (item, idx) {
          const prompt = Data.PROMPTS.find(function (p) { return p.id === item.promptId; }) || daily.prompts[idx];
          const answer = (prompt && item.canonical)
            ? prompt.answers.find(function (ans) { return ans.canonical === item.canonical; })
            : null;
          return {
            prompt: prompt || { id: item.promptId || "unknown", text: "Saved prompt", scoringMode: "hybrid", answers: [] },
            answer: answer,
            points: item.points,
            depth: item.depth,
            tier: Data.getTierInfo(item.points)
          };
        })
      };
    }

    function renderSummary(summaryRun) {
      clearTimers();
      run = summaryRun;
      showView("summary");

      const roundCount = summaryRun.results.length;
      // Scale bearing score proportionally if unlimited had != 7 rounds
      const normalizedBearingScore = roundCount === 7
        ? summaryRun.score
        : Math.round((summaryRun.score / Math.max(1, roundCount)) * 7);
      const bearing = Data.getBearingInfo(normalizedBearingScore);
      const pct = computePercentile(summaryRun.score, roundCount);

      document.getElementById("summary-kicker").textContent = "END CREDITS · " + summaryRun.title.toUpperCase();
      document.getElementById("summary-score").textContent = summaryRun.score.toLocaleString();
      document.getElementById("summary-depth").textContent = summaryRun.depth.toLocaleString() + " ft";
      const bearingEl = document.getElementById("summary-bearing");
      bearingEl.textContent = bearing.name;
      bearingEl.style.color = bearing.color;

      document.getElementById("summary-percentile").textContent =
        "better than " + pct + "% of tonight's audience (" + roundCount + " prompts)";

      // Highlight bearing chip
      const chips = document.querySelectorAll("#bearing-legend .bearing-chip");
      chips.forEach(function (c) {
        c.classList.toggle("active", c.getAttribute("data-tier") === bearing.key);
      });

      renderBellCurve(summaryRun.score, roundCount);
      renderDiveLog(summaryRun.results);
      renderCatch(summaryRun.results);
      renderLogbook();
      renderVsSummary(summaryRun);
      document.getElementById("btn-challenge-friend").hidden = roundCount !== 7;
      startNextDiveCountdown();
    }

    function renderVsSummary(summaryRun) {
      const card = document.getElementById("summary-vs-card");
      if (!summaryRun.vs || !summaryRun.vs.rival) {
        card.hidden = true;
        return;
      }
      card.hidden = false;

      const rival = summaryRun.vs.rival;
      const myName = summaryRun.vs.myName || "YOU";
      const p1Box = document.getElementById("vs-p1-box");
      const p2Box = document.getElementById("vs-p2-box");
      p1Box.classList.remove("winner");
      p2Box.classList.remove("winner");

      document.getElementById("vs-p1-name").textContent = myName;
      document.getElementById("vs-p1-score").textContent = summaryRun.score + " pts";
      document.getElementById("vs-p1-depth").textContent = summaryRun.depth.toLocaleString() + " ft";

      document.getElementById("vs-p2-name").textContent = rival.name;
      document.getElementById("vs-p2-score").textContent = rival.totalScore + " pts";
      document.getElementById("vs-p2-depth").textContent = rival.totalDepth.toLocaleString() + " ft";

      const banner = document.getElementById("vs-winner-banner");
      if (summaryRun.score > rival.totalScore) {
        banner.textContent = "🏆 " + myName.toUpperCase() + " WINS THE SHOWDOWN!";
        p1Box.classList.add("winner");
      } else if (summaryRun.score < rival.totalScore) {
        banner.textContent = "🏆 " + rival.name.toUpperCase() + " WINS THE SHOWDOWN!";
        p2Box.classList.add("winner");
      } else {
        banner.textContent = "🤝 BOX OFFICE TIE (" + summaryRun.score + " PTS)!";
      }

      const list = document.getElementById("vs-round-list");
      list.innerHTML = "";
      summaryRun.results.forEach(function (r, idx) {
        const rr = rival.results[idx] || { canonical: null, points: 0 };
        const row = document.createElement("div");
        row.className = "vs-round-row";
        const myAns = r.answer ? r.answer.canonical : "—";
        const rAns = rr.canonical || "—";
        const myPts = Number(r.points) || 0;
        const rPts = Number(rr.points) || 0;
        row.innerHTML =
          '<div class="vs-round-cell"><strong>' + escapeHtml(myAns) + '</strong><span style="color:' + r.tier.color + '">+' + myPts + '</span></div>' +
          '<span class="vs-round-num">#' + (idx + 1) + '</span>' +
          '<div class="vs-round-cell right"><strong>' + escapeHtml(rAns) + '</strong><span style="color:var(--cyan)">+' + rPts + '</span></div>';
        list.appendChild(row);
      });
    }

    function renderBellCurve(score, roundCount) {
      const wrap = document.getElementById("bell-curve-wrap");
      const maxScore = Math.max(700, roundCount * 100);
      const mean = roundCount * 44;
      const sd = Math.max(30, Math.sqrt(roundCount) * 42);

      const w = 480;
      const h = 110;
      const padX = 18;
      const baseY = 88;
      const pts = [];
      for (let i = 0; i <= 48; i++) {
        const xVal = (i / 48) * maxScore;
        const z = (xVal - mean) / sd;
        const yNorm = Math.exp(-0.5 * z * z);
        const px = padX + (i / 48) * (w - padX * 2);
        const py = baseY - yNorm * 64;
        pts.push(px.toFixed(1) + "," + py.toFixed(1));
      }

      const clampedScore = Math.max(0, Math.min(maxScore, score));
      const youX = padX + (clampedScore / maxScore) * (w - padX * 2);
      const areaPts = padX + "," + baseY + " " + pts.join(" ") + " " + (w - padX) + "," + baseY;

      wrap.innerHTML =
        '<svg viewBox="0 0 ' + w + " " + h + '" aria-label="Score distribution bell curve">' +
        '<polygon points="' + areaPts + '" fill="rgba(255, 209, 102, 0.16)"></polygon>' +
        '<polyline points="' + pts.join(" ") + '" fill="none" stroke="var(--gold)" stroke-width="2.5"></polyline>' +
        '<line x1="' + padX + '" y1="' + baseY + '" x2="' + (w - padX) + '" y2="' + baseY + '" stroke="rgba(138,164,194,0.35)" stroke-width="1"></line>' +
        '<line x1="' + youX.toFixed(1) + '" y1="14" x2="' + youX.toFixed(1) + '" y2="' + baseY + '" stroke="var(--pink)" stroke-width="2" stroke-dasharray="4 3"></line>' +
        '<text x="' + youX.toFixed(1) + '" y="11" text-anchor="middle" fill="var(--pink)" font-size="10" font-family="Space Mono, monospace" font-weight="700">YOU (' + score + ")</text>" +
        '<text x="' + padX + '" y="104" fill="var(--muted)" font-size="10" font-family="Space Mono, monospace">0</text>' +
        '<text x="' + (w / 2) + '" y="104" text-anchor="middle" fill="var(--muted)" font-size="10" font-family="Space Mono, monospace">' + Math.round(maxScore / 2) + "</text>" +
        '<text x="' + (w - padX) + '" y="104" text-anchor="end" fill="var(--muted)" font-size="10" font-family="Space Mono, monospace">' + maxScore + "</text>" +
        "</svg>";
    }

    function renderDiveLog(results) {
      const container = document.getElementById("dive-log-chart");
      const displayResults = results.slice(0, 7);
      const colsHtml = displayResults.map(function (r, idx) {
        const lineHeight = Math.max(10, Math.round((r.points / 100) * 102));
        return (
          '<div class="dive-col" style="color:' + r.tier.color + '">' +
          '<div class="dive-line" style="height:' + lineHeight + 'px"></div>' +
          '<canvas class="dive-node" data-pts="' + r.points + '" width="24" height="24"></canvas>' +
          '<span class="dive-col-pts">+' + r.points + "</span>" +
          '<span class="dive-col-num">#' + (idx + 1) + "</span>" +
          "</div>"
        );
      }).join("");

      container.innerHTML =
        '<div class="dive-log-surface"><span>🎞️ REEL START (0 ft)</span><span>1,000 ft / round</span></div>' +
        '<div class="dive-log-cols" style="grid-template-columns: repeat(' + Math.max(1, displayResults.length) + ', 1fr)">' +
        colsHtml +
        "</div>";

      const canvases = container.querySelectorAll(".dive-node");
      canvases.forEach(function (c) {
        OceanCanvas.drawTierCreatureToCanvas(c, Number(c.getAttribute("data-pts")));
      });
    }

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function renderCatch(results) {
      const list = document.getElementById("catch-list");
      list.innerHTML = "";

      results.forEach(function (r, idx) {
        const item = document.createElement("div");
        item.className = "catch-item";

        const trigger = document.createElement("button");
        trigger.type = "button";
        trigger.className = "catch-trigger";
        trigger.setAttribute("aria-expanded", "false");

        const ansLabel = r.answer ? r.answer.canonical : "No answer (timed out)";
        const picksLabel = r.answer ? r.answer.picks.toLocaleString() + " moviegoers" : "0 ft";
        const scoringMode = (r.prompt && r.prompt.scoringMode) || "hybrid";
        const modeLabel = scoringMode === "mechanical" ? "SCORED: FAMILIARITY" : "SCORED: HYBRID CURATED";
        const modeClass = scoringMode === "mechanical" ? "is-mechanical" : "is-hybrid";

        trigger.innerHTML =
          '<div class="catch-main">' +
          '<span class="catch-prompt">' + (idx + 1) + ". " + escapeHtml(r.prompt.text) + "</span>" +
          '<span class="catch-answer">' + escapeHtml(ansLabel) + "</span>" +
          '<div class="catch-meta-row">' +
          '<span class="catch-picks">' + escapeHtml(r.tier.name + " · " + picksLabel) + "</span>" +
          '<span class="catch-mode-pill ' + modeClass + '">' + modeLabel + "</span>" +
          "</div>" +
          "</div>" +
          '<span class="catch-score" style="color:' + r.tier.color + '">+' + r.points + "</span>";

        const details = document.createElement("div");
        details.className = "catch-details";
        details.hidden = true;

        const isGemAns = function (ans) {
          return Boolean(ans && (ans.gem || ans.points >= 100));
        };

        // Pin ★ GEM picks at the top, then remaining cuts from rarest (+85) to common (+10)
        const gemPicks = r.prompt.answers.filter(isGemAns).sort(function (a1, a2) {
          return a2.points - a1.points || a1.picks - a2.picks;
        });
        const nonGemPicks = r.prompt.answers.filter(function (ans) {
          return !isGemAns(ans);
        }).sort(function (a1, a2) {
          return a2.points - a1.points || a1.picks - a2.picks;
        });

        const maxRows = 45;
        let displayList = gemPicks.concat(nonGemPicks).slice(0, Math.max(maxRows, gemPicks.length));
        if (r.answer && !displayList.some(function (x) { return x.canonical === r.answer.canonical; })) {
          displayList.push(r.answer);
        }

        if (r.prompt.answers.length > displayList.length) {
          const capNote = document.createElement("div");
          capNote.className = "catch-prompt";
          capNote.textContent = "Pinned " + gemPicks.length + " ★ GEM pick" + (gemPicks.length === 1 ? "" : "s") +
            " + top rarest cuts (" + displayList.length + " of " + r.prompt.answers.length.toLocaleString() + " accepted movies)";
          details.appendChild(capNote);
        }

        displayList.forEach(function (ans) {
          const row = document.createElement("div");
          const isUser = r.answer && r.answer.canonical === ans.canonical;
          const isGem = isGemAns(ans);
          row.className = "tier-group-row" + (isUser ? " is-user" : "") + (isGem ? " is-gem" : "");
          const tInfo = Data.getTierInfo(ans.points);
          row.innerHTML =
            "<div><span>" + (isUser ? "▶ " : "") + escapeHtml(ans.canonical) +
            (isGem ? '<span class="gem-tag">★ GEM</span>' : "") + "</span>" +
            (ans.fact ? '<span class="tier-group-fact">' + escapeHtml(ans.fact) + "</span>" : "") +
            "</div>" +
            '<span style="color:' + tInfo.color + '; white-space:nowrap">+' + ans.points + "</span>";
          details.appendChild(row);
        });

        trigger.addEventListener("click", function () {
          const expanded = trigger.getAttribute("aria-expanded") === "true";
          trigger.setAttribute("aria-expanded", String(!expanded));
          details.hidden = expanded;
          Audio.playClick();
        });

        item.appendChild(trigger);
        item.appendChild(details);
        list.appendChild(item);
      });
    }

    function renderLogbook() {
      document.getElementById("stat-played").textContent = String(state.stats.played);
      document.getElementById("stat-streak").textContent = String(state.stats.streak);
      const avg = state.stats.played > 0 ? Math.round(state.stats.totalScore / state.stats.played) : 0;
      document.getElementById("stat-avg").textContent = String(avg);
      document.getElementById("stat-best").textContent = state.stats.bestDepth.toLocaleString() + " ft";
    }

    function startNextDiveCountdown() {
      clearInterval(nextDiveInterval);
      const el = document.getElementById("next-dive-timer");
      function tick() {
        const now = new Date();
        const tomorrowUtc = Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth(),
          now.getUTCDate() + 1,
          0, 0, 0
        );
        const diff = Math.max(0, Math.floor((tomorrowUtc - now.getTime()) / 1000));
        const h = String(Math.floor(diff / 3600)).padStart(2, "0");
        const m = String(Math.floor((diff % 3600) / 60)).padStart(2, "0");
        const s = String(diff % 60).padStart(2, "0");
        el.textContent = "NEXT DAILY SCREENING IN " + h + ":" + m + ":" + s + " UTC";
      }
      tick();
      nextDiveInterval = setInterval(tick, 1000);
    }

    function buildShareText(summaryRun) {
      const icons = summaryRun.results.map(function (r) {
        if (r.points >= 100) return "🏆";
        if (r.points >= 85) return "🎞️";
        if (r.points >= 60) return "🎬";
        if (r.points >= 30) return "🍿";
        if (r.points >= 10) return "🎟️";
        return "✂️";
      }).join("");
      return (
        "🎬 REELLION · " + summaryRun.title + "\n" +
        "Score: " + summaryRun.score + " pts | Reel: " + summaryRun.depth.toLocaleString() + " ft\n" +
        icons
      );
    }

    // Modal Population
    function openModal(id) {
      Audio.playClick();
      if (id === "modal-wardrobe") renderWardrobe();
      if (id === "modal-archive") renderArchiveModal();
      if (id === "modal-packs") renderPacksModal();
      const dialog = document.getElementById(id);
      if (dialog && typeof dialog.showModal === "function") {
        dialog.showModal();
      }
    }

    function renderWardrobe() {
      const grid = document.getElementById("wardrobe-grid");
      grid.innerHTML = "";
      Data.BUDDIES.forEach(function (b) {
        const unlocked = b.isUnlocked(state.stats);
        const equipped = state.equippedBuddy === b.id;

        const card = document.createElement("div");
        card.className = "buddy-card" + (equipped ? " equipped" : "") + (!unlocked ? " locked" : "");

        const canvas = document.createElement("canvas");
        canvas.width = 48;
        canvas.height = 48;
        OceanCanvas.drawSpriteToCanvas(canvas, b.id);

        const nameEl = document.createElement("strong");
        nameEl.textContent = b.name;

        const subEl = document.createElement("small");
        subEl.textContent = unlocked ? b.desc : b.unlockText;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "buddy-btn";
        btn.disabled = !unlocked;
        btn.textContent = equipped ? "EQUIPPED" : (unlocked ? "EQUIP" : "LOCKED");
        btn.addEventListener("click", function () {
          if (!unlocked) return;
          state.equippedBuddy = b.id;
          saveState(state);
          applySettings();
          Audio.playClick();
          renderWardrobe();
          showToast(b.name + " equipped!");
        });

        card.appendChild(canvas);
        card.appendChild(nameEl);
        card.appendChild(subEl);
        card.appendChild(btn);
        grid.appendChild(card);
      });
    }

    function renderArchiveModal() {
      const list = document.getElementById("archive-list");
      list.innerHTML = "";
      Data.getArchiveList(14).forEach(function (entry) {
        const saved = state.completedDailies[entry.dateStr];
        const row = document.createElement("div");
        row.className = "archive-row";

        const meta = document.createElement("div");
        meta.className = "archive-meta";
        meta.innerHTML =
          "<strong>Showing #" + entry.diveNumber + " · " + entry.dateStr + "</strong>" +
          "<small>" + (saved ? "Completed: " + saved.score + " pts (" + saved.depth + " ft)" : "Not yet screened") + "</small>";

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn-secondary";
        btn.textContent = saved ? "REWATCH" : "SCREEN";
        btn.addEventListener("click", function () {
          document.getElementById("modal-archive").close();
          Data.loadDailyDive(entry.dateStr).then(function (dive) {
            startRun({
              mode: "archive",
              title: "Archive Showing #" + dive.diveNumber,
              dateStr: entry.dateStr,
              diveNumber: dive.diveNumber,
              prompts: dive.prompts
            });
          });
        });

        row.appendChild(meta);
        row.appendChild(btn);
        list.appendChild(row);
      });
    }

    function renderPacksModal() {
      const grid = document.getElementById("packs-grid");
      grid.innerHTML = "";
      Data.THEMED_PACKS.forEach(function (pack) {
        const row = document.createElement("div");
        row.className = "pack-card";

        const meta = document.createElement("div");
        meta.className = "pack-meta";
        meta.innerHTML = "<strong>" + pack.name + "</strong><small>" + pack.desc + "</small>";

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn-secondary";
        btn.textContent = "PLAY 7";
        btn.addEventListener("click", function () {
          document.getElementById("modal-packs").close();
          const packData = Data.getPackPrompts(pack.id);
          startRun({
            mode: "pack",
            title: pack.name,
            prompts: packData.prompts
          });
        });

        row.appendChild(meta);
        row.appendChild(btn);
        grid.appendChild(row);
      });
    }

    function launchDailyDive() {
      clearTimers();
      const today = Data.getTodayDateStr();
      const saved = state.completedDailies[today];
      if (saved) {
        Audio.playClick();
        renderSummary(hydrateSavedDaily(saved));
        return;
      }
      Data.loadDailyDive(today).then(function (daily) {
        startRun({
          mode: "daily",
          title: "Showing #" + daily.diveNumber,
          dateStr: daily.dateStr,
          diveNumber: daily.diveNumber,
          prompts: daily.prompts
        });
      });
    }

    function launchUnlimited() {
      const first = Data.PROMPTS[Math.floor(Math.random() * Data.PROMPTS.length)];
      startRun({
        mode: "unlimited",
        title: "Unlimited Midnight Reel",
        prompts: [first]
      });
    }

    // UTF-8 safe Base64URL encoding for ?vs= challenge links
    function encodeVsPayload(obj) {
      const json = JSON.stringify(obj);
      const bytes = new TextEncoder().encode(json);
      let bin = "";
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }

    function decodeVsPayload(rawInput) {
      try {
        let token = (rawInput || "").trim();
        if (!token) return null;
        if (token.indexOf("vs=") !== -1) {
          const match = token.match(/[?&]vs=([A-Za-z0-9\-_]+)/);
          if (match) token = match[1];
        }
        token = token.replace(/-/g, "+").replace(/_/g, "/");
        while (token.length % 4 !== 0) token += "=";
        const bin = atob(token);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const obj = JSON.parse(new TextDecoder().decode(bytes));
        if (!obj || !Array.isArray(obj.p) || !Array.isArray(obj.s) || obj.p.length !== 7) return null;
        const prompts = obj.p.map(function (id) {
          return Data.PROMPTS.find(function (pr) { return pr.id === id; });
        });
        if (prompts.some(function (pr) { return !pr; })) return null;
        const results = obj.s.map(function (pts, idx) {
          const pVal = Number(pts) || 0;
          const tier = Data.getTierInfo(pVal);
          return {
            canonical: (obj.a && obj.a[idx]) ? String(obj.a[idx]).slice(0, 80) : null,
            points: pVal,
            depth: tier.depth
          };
        });
        const totalScore = results.reduce(function (acc, item) { return acc + item.points; }, 0);
        const totalDepth = results.reduce(function (acc, item) { return acc + item.depth; }, 0);
        return {
          name: String(obj.n || "Friend").slice(0, 18),
          mode: obj.m || "vs",
          dateOrPack: obj.d || "",
          prompts: prompts,
          rival: {
            name: String(obj.n || "Friend").slice(0, 18),
            results: results,
            totalScore: totalScore,
            totalDepth: totalDepth
          }
        };
      } catch (e) {
        return null;
      }
    }

    function getRandomSevenPrompts() {
      const recentStored = Array.isArray(state.recentPromptIds) ? state.recentPromptIds : [];
      const getFam = typeof Data.getPromptFamily === "function"
        ? Data.getPromptFamily
        : function (p) { return p.category || "genre"; };
      const getDom = typeof Data.getPromptDomain === "function"
        ? Data.getPromptDomain
        : function () { return "movie"; };

      function shuffleCopy(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = copy[i];
          copy[i] = copy[j];
          copy[j] = tmp;
        }
        return copy;
      }

      const freshFirst = shuffleCopy(Data.PROMPTS.filter(function (p) { return recentStored.indexOf(p.id) === -1; }))
        .concat(shuffleCopy(Data.PROMPTS.filter(function (p) { return recentStored.indexOf(p.id) !== -1; })));

      const chosen = [];
      const usedIds = new Set();
      let nonMovieCnt = 0;
      let movieCnt = 0;

      for (let step = 0; step < 7 && chosen.length < 7; step++) {
        let wantDom = (step % 2 === 0) ? "non-movie" : "movie";
        if (wantDom === "non-movie" && nonMovieCnt >= 3) wantDom = "movie";
        if (wantDom === "movie" && movieCnt >= 4) wantDom = "non-movie";
        const prevFam = chosen.length > 0 ? getFam(chosen[chosen.length - 1]) : null;

        let pick = freshFirst.find(function (p) {
          return !usedIds.has(p.id) && getDom(p) === wantDom && (!prevFam || getFam(p) !== prevFam);
        });
        if (!pick) {
          pick = freshFirst.find(function (p) {
            return !usedIds.has(p.id) && (!prevFam || getFam(p) !== prevFam);
          });
        }
        if (!pick) {
          pick = freshFirst.find(function (p) { return !usedIds.has(p.id); });
        }
        if (pick) {
          usedIds.add(pick.id);
          if (getDom(pick) === "non-movie") nonMovieCnt += 1;
          else movieCnt += 1;
          chosen.push(pick);
        }
      }
      return chosen;
    }

    function populateVsReelSelect() {
      const sel = document.getElementById("vs-reel-select");
      Data.THEMED_PACKS.forEach(function (pack) {
        const opt = document.createElement("option");
        opt.value = pack.id;
        opt.textContent = "Pack: " + pack.name;
        sel.appendChild(opt);
      });
    }

    function startLinkChallenge(challenge) {
      pendingVsChallenge = null;
      vsBanner.hidden = true;
      startRun({
        mode: "vs",
        title: "VS " + challenge.name,
        prompts: challenge.prompts,
        vs: {
          type: "link",
          myName: state.playerName || "YOU",
          rival: challenge.rival
        }
      });
    }

    function buildChallengeUrl(summaryRun, playerName) {
      const payload = {
        n: (playerName || "Player 1").trim().slice(0, 18) || "Player 1",
        m: summaryRun.mode,
        d: summaryRun.dateStr || summaryRun.packId || "",
        p: summaryRun.results.map(function (r) { return r.prompt.id; }),
        s: summaryRun.results.map(function (r) { return r.points; }),
        a: summaryRun.results.map(function (r) { return r.answer ? r.answer.canonical : null; })
      };
      const token = encodeVsPayload(payload);
      const base = window.location.origin !== "null"
        ? window.location.origin + window.location.pathname
        : window.location.href.split("?")[0];
      return base + "?vs=" + token;
    }

    function updateShareModalUrl() {
      if (!run) return;
      const nameInput = document.getElementById("share-vs-name");
      state.playerName = nameInput.value.trim().slice(0, 18) || "Player 1";
      saveState(state);
      document.getElementById("share-vs-url").value = buildChallengeUrl(run, state.playerName);
    }

    function getPromptsForReelKey(reelKey) {
      if (reelKey === "daily") return Data.getDailyDive().prompts;
      if (reelKey === "random") return getRandomSevenPrompts();
      const p = Data.getPackPrompts(reelKey);
      return p ? p.prompts : Data.getDailyDive().prompts;
    }

    function resetRoomLobbyUi() {
      document.getElementById("vs-online-setup").hidden = false;
      document.getElementById("vs-room-lobby").hidden = true;
      document.getElementById("btn-start-online-vs").disabled = true;
      document.getElementById("btn-start-online-vs").hidden = false;
      document.getElementById("vs-roster-guest").classList.remove("ready");
      document.getElementById("vs-roster-guest-name").textContent = "Waiting...";
    }

    function beginOnlineDuel(role, myName, rivalName, prompts, title) {
      document.getElementById("modal-vs").close();
      startRun({
        mode: "vs",
        title: title || (myName + " vs " + rivalName),
        prompts: prompts,
        vs: {
          type: "online",
          role: role,
          myName: myName,
          disconnected: false,
          rival: {
            name: rivalName,
            results: new Array(prompts.length),
            totalScore: 0,
            totalDepth: 0
          }
        }
      });
    }

    function handleOnlineMessage(msg) {
      if (!msg || !msg.type) return;

      if (msg.type === "start" && Array.isArray(msg.promptIds)) {
        const prompts = msg.promptIds.map(function (id) {
          return Data.PROMPTS.find(function (p) { return p.id === id; });
        }).filter(Boolean);
        if (prompts.length !== 7) return;
        const myName = document.getElementById("vs-my-name").value.trim().slice(0, 18) || state.playerName || "Player 2";
        const rivalName = document.getElementById("vs-roster-host-name").textContent || "Host";
        beginOnlineDuel("guest", myName, rivalName, prompts, msg.title);
        return;
      }

      if (msg.type === "rematch-request" && run && run.vs && run.vs.type === "online") {
        if (run.vs.role === "host") {
          if (!views.summary.hidden) {
            const prompts = getRandomSevenPrompts();
            const promptIds = prompts.map(function (p) { return p.id; });
            Online.send({ type: "rematch", promptIds: promptIds });
            beginOnlineDuel(run.vs.role, run.vs.myName, run.vs.rival.name, prompts, run.vs.myName + " vs " + run.vs.rival.name);
          } else {
            showToast(run.vs.rival.name + " wants a rematch once you finish!");
          }
        }
        return;
      }

      if (msg.type === "rematch" && Array.isArray(msg.promptIds) && run && run.vs && run.vs.type === "online") {
        const prompts = msg.promptIds.map(function (id) {
          return Data.PROMPTS.find(function (p) { return p.id === id; });
        }).filter(Boolean);
        if (prompts.length !== 7) return;
        beginOnlineDuel(run.vs.role, run.vs.myName, run.vs.rival.name, prompts, run.vs.myName + " vs " + run.vs.rival.name);
        return;
      }

      if (msg.type === "answer" && run && run.vs && run.vs.type === "online") {
        const idx = Number(msg.roundIndex);
        if (idx >= 0 && idx < run.prompts.length) {
          const pts = Number(msg.points) || 0;
          const dep = Number(msg.depth) || 0;
          run.vs.rival.results[idx] = {
            canonical: msg.canonical ? String(msg.canonical).slice(0, 80) : null,
            points: pts,
            depth: dep
          };
          run.vs.rival.totalScore = run.vs.rival.results.reduce(function (a, b) { return a + (b ? b.points : 0); }, 0);
          run.vs.rival.totalDepth = run.vs.rival.results.reduce(function (a, b) { return a + (b ? b.depth : 0); }, 0);
          if (idx === run.index && !revealPanel.hidden) {
            updateOnlineRevealState();
          } else if (!views.summary.hidden) {
            renderVsSummary(run);
          } else {
            updateVsHud(run.index);
          }
        }
        return;
      }

      if (msg.type === "next" && run && run.vs && run.vs.type === "online") {
        const targetIdx = Number(msg.nextIndex);
        if (!revealPanel.hidden && targetIdx === run.index + 1) {
          advanceFromReveal(true);
        }
      }
    }

    function handleOnlineDisconnect() {
      showToast("Opponent disconnected from the screening room.");
      if (run && run.vs && run.vs.type === "online") {
        run.vs.disconnected = true;
        if (!revealPanel.hidden) {
          updateOnlineRevealState();
        }
      } else {
        resetRoomLobbyUi();
      }
    }

    // Event Listeners
    btnStartDaily.addEventListener("click", launchDailyDive);
    document.getElementById("btn-start-unlimited").addEventListener("click", launchUnlimited);
    document.getElementById("btn-open-archive").addEventListener("click", function () { openModal("modal-archive"); });
    document.getElementById("btn-open-packs").addEventListener("click", function () { openModal("modal-packs"); });
    document.getElementById("btn-open-vs").addEventListener("click", function () {
      document.getElementById("vs-my-name").value = state.playerName || "Player 1";
      openModal("modal-vs");
    });

    document.getElementById("vs-my-name").addEventListener("input", function (e) {
      state.playerName = e.target.value.trim().slice(0, 18) || "Player 1";
      saveState(state);
    });

    document.getElementById("btn-host-room").addEventListener("click", function () {
      const myName = document.getElementById("vs-my-name").value.trim().slice(0, 18) || "Player 1";
      state.playerName = myName;
      saveState(state);

      onlineSelectedReelKey = document.getElementById("vs-reel-select").value;
      onlineSelectedPrompts = getPromptsForReelKey(onlineSelectedReelKey);
      let dailyFetchPending = onlineSelectedReelKey === "daily";
      let peerJoinedPending = false;
      function refreshHostStartBtn() {
        document.getElementById("btn-start-online-vs").disabled = !(peerJoinedPending && !dailyFetchPending);
      }
      if (dailyFetchPending) {
        Data.loadDailyDive(Data.getTodayDateStr()).then(function (daily) {
          if (onlineSelectedReelKey === "daily" && daily && Array.isArray(daily.prompts) && daily.prompts.length > 0) {
            onlineSelectedPrompts = daily.prompts;
          }
          dailyFetchPending = false;
          refreshHostStartBtn();
        });
      }
      const reelLabel = document.getElementById("vs-reel-select").selectedOptions[0].textContent;

      document.getElementById("vs-online-setup").hidden = true;
      document.getElementById("vs-room-lobby").hidden = false;
      document.getElementById("vs-room-code-display").textContent = "....";
      document.getElementById("vs-room-status").textContent = "Connecting to online signaling...";
      document.getElementById("vs-roster-host-name").textContent = myName;
      document.getElementById("vs-roster-guest-name").textContent = "Waiting for friend...";
      document.getElementById("vs-roster-guest").classList.remove("ready");
      document.getElementById("btn-start-online-vs").hidden = false;
      document.getElementById("btn-start-online-vs").disabled = true;

      Online.hostRoom(myName, reelLabel, {
        onRoomReady: function (code, inviteUrl) {
          onlineRoomInviteUrl = inviteUrl;
          document.getElementById("vs-room-code-display").textContent = code;
          document.getElementById("vs-room-status").textContent = "Room ready! Share code " + code + " or copy invite link.";
        },
        onPeerJoined: function (guestName) {
          peerJoinedPending = true;
          document.getElementById("vs-roster-guest-name").textContent = guestName;
          document.getElementById("vs-roster-guest").classList.add("ready");
          document.getElementById("vs-room-status").textContent = guestName + " joined! Ready to roll film.";
          refreshHostStartBtn();
          Audio.playClick();
        },
        onMessage: handleOnlineMessage,
        onDisconnect: handleOnlineDisconnect,
        onError: function (errMsg) {
          showToast(errMsg);
          if (run && run.vs && run.vs.type === "online" && views.summary.hidden) {
            handleOnlineDisconnect();
          } else {
            resetRoomLobbyUi();
          }
        }
      });
    });

    document.getElementById("btn-join-room").addEventListener("click", function () {
      const rawCode = document.getElementById("vs-room-code-input").value;
      const myName = document.getElementById("vs-my-name").value.trim().slice(0, 18) || "Player 2";
      state.playerName = myName;
      saveState(state);

      const cleanCode = Online.normalizeRoomCode(rawCode);
      if (!cleanCode || cleanCode.length < 4) {
        showToast("Enter a valid 4-character room code or invite link.");
        Audio.playInvalid();
        return;
      }

      document.getElementById("vs-online-setup").hidden = true;
      document.getElementById("vs-room-lobby").hidden = false;
      document.getElementById("vs-room-code-display").textContent = cleanCode;
      document.getElementById("vs-room-status").textContent = "Joining room " + cleanCode + "...";
      document.getElementById("vs-roster-host-name").textContent = "Connecting...";
      document.getElementById("vs-roster-guest-name").textContent = myName;
      document.getElementById("vs-roster-guest").classList.add("ready");
      document.getElementById("btn-start-online-vs").hidden = true;
      onlineRoomInviteUrl = Online.buildInviteUrl(cleanCode);

      Online.joinRoom(cleanCode, myName, {
        onConnected: function (hostName, reelTitle) {
          document.getElementById("vs-roster-host-name").textContent = hostName;
          document.getElementById("vs-room-status").textContent = "Connected to " + hostName + " (" + reelTitle + "). Waiting for host to roll film...";
          Audio.playClick();
        },
        onMessage: handleOnlineMessage,
        onDisconnect: handleOnlineDisconnect,
        onError: function (errMsg) {
          showToast(errMsg);
          if (run && run.vs && run.vs.type === "online" && views.summary.hidden) {
            handleOnlineDisconnect();
          } else {
            resetRoomLobbyUi();
          }
        }
      });
    });

    document.getElementById("btn-copy-room-link").addEventListener("click", function () {
      if (!onlineRoomInviteUrl) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(onlineRoomInviteUrl).then(function () {
          showToast("Invite link copied! Send it to your friend.");
        }).catch(function () {
          showToast("Share code: " + Online.getRoomCode());
        });
      } else {
        showToast("Share code: " + Online.getRoomCode());
      }
      Audio.playClick();
    });

    document.getElementById("btn-start-online-vs").addEventListener("click", function () {
      if (!Online.isConnected() || !onlineSelectedPrompts) return;
      const myName = document.getElementById("vs-roster-host-name").textContent || "Host";
      const rivalName = document.getElementById("vs-roster-guest-name").textContent || "Guest";
      const promptIds = onlineSelectedPrompts.map(function (p) { return p.id; });
      const title = myName + " vs " + rivalName;
      Online.send({ type: "start", promptIds: promptIds, title: title });
      beginOnlineDuel("host", myName, rivalName, onlineSelectedPrompts, title);
    });

    document.getElementById("btn-leave-room").addEventListener("click", function () {
      Online.disconnect();
      resetRoomLobbyUi();
      Audio.playClick();
    });

    document.getElementById("btn-load-vs-code").addEventListener("click", function () {
      const raw = document.getElementById("vs-code-input").value;
      const parsed = decodeVsPayload(raw);
      if (!parsed) {
        showToast("Invalid challenge link or code.");
        Audio.playInvalid();
        return;
      }
      document.getElementById("modal-vs").close();
      startLinkChallenge(parsed);
    });

    document.getElementById("btn-accept-vs").addEventListener("click", function () {
      if (pendingVsChallenge) startLinkChallenge(pendingVsChallenge);
    });

    document.getElementById("btn-dismiss-vs").addEventListener("click", function () {
      pendingVsChallenge = null;
      vsBanner.hidden = true;
      if (window.history && window.history.replaceState) {
        window.history.replaceState({}, "", window.location.pathname);
      }
    });

    document.getElementById("btn-challenge-friend").addEventListener("click", function () {
      if (!run || run.results.length !== 7) return;
      const nameEl = document.getElementById("share-vs-name");
      nameEl.value = state.playerName || "Player 1";
      updateShareModalUrl();
      openModal("modal-share-vs");
    });

    document.getElementById("share-vs-name").addEventListener("input", updateShareModalUrl);

    document.getElementById("btn-copy-vs-url").addEventListener("click", function () {
      updateShareModalUrl();
      const urlVal = document.getElementById("share-vs-url").value;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(urlVal).then(function () {
          showToast("Challenge link copied! Send it to a friend.");
        }).catch(function () {
          document.getElementById("share-vs-url").select();
          showToast("Select and copy the link above!");
        });
      } else {
        document.getElementById("share-vs-url").select();
        showToast("Select and copy the link above!");
      }
      Audio.playClick();
    });

    document.getElementById("btn-vs-rematch").addEventListener("click", function () {
      if (!run || !run.vs) return;
      if (run.vs.type === "online" && Online.isConnected() && !run.vs.disconnected) {
        if (run.vs.role === "host") {
          const prompts = getRandomSevenPrompts();
          const promptIds = prompts.map(function (p) { return p.id; });
          Online.send({ type: "rematch", promptIds: promptIds });
          beginOnlineDuel(run.vs.role, run.vs.myName, run.vs.rival.name, prompts, run.vs.myName + " vs " + run.vs.rival.name);
        } else {
          Online.send({ type: "rematch-request" });
          showToast("Requested rematch from " + run.vs.rival.name + "...");
        }
      } else {
        openModal("modal-vs");
      }
    });

    document.getElementById("btn-menu").addEventListener("click", function () { openModal("modal-menu"); });
    document.getElementById("btn-brand-home").addEventListener("click", function () {
      Audio.playClick();
      clearTimers();
      clearInterval(nextDiveInterval);
      showView("landing");
      refreshLanding();
    });
    document.getElementById("btn-settings").addEventListener("click", function () { openModal("modal-settings"); });
    document.getElementById("btn-wardrobe").addEventListener("click", function () { openModal("modal-wardrobe"); });

    document.getElementById("btn-sound").addEventListener("click", function () {
      state.settings.sound = !state.settings.sound;
      saveState(state);
      applySettings();
      if (state.settings.sound) Audio.playClick();
    });

    answerForm.addEventListener("submit", handleSubmit);
    answerInput.addEventListener("input", function () {
      suggestionBar.innerHTML = "";
      suggestionBar.hidden = true;
      pendingSuggestions = [];
    });
    btnAutocorrectPill.addEventListener("click", function () {
      state.settings.corrections = !state.settings.corrections;
      if (!state.settings.corrections) {
        suggestionBar.innerHTML = "";
        suggestionBar.hidden = true;
        pendingSuggestions = [];
      }
      saveState(state);
      applySettings();
      Audio.playClick();
      showToast("Autocorrect " + (state.settings.corrections ? "enabled" : "disabled") + ".");
    });
    btnNextPrompt.addEventListener("click", advanceFromReveal);
    btnUnlimitedSurface.addEventListener("click", function () {
      Audio.playClick();
      finishRun();
    });

    // Global Enter key on reveal screen to descend quickly
    document.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !views.gameplay.hidden && !revealPanel.hidden && !isDropping) {
        if (document.querySelector("dialog[open]")) return;
        if (document.activeElement && document.activeElement.tagName === "BUTTON") return;
        e.preventDefault();
        advanceFromReveal();
      }
    });

    // Summary actions
    document.getElementById("btn-copy-result").addEventListener("click", function () {
      if (!run) return;
      const text = buildShareText(run);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          showToast("Copied ticket stub to clipboard!");
        }).catch(function () {
          showToast("Ready to share: " + run.score + " pts!");
        });
      } else {
        showToast("Score: " + run.score + " pts (" + run.depth + " ft)");
      }
      Audio.playClick();
    });

    document.getElementById("btn-summary-unlimited").addEventListener("click", launchUnlimited);
    document.getElementById("btn-summary-archive").addEventListener("click", function () { openModal("modal-archive"); });
    document.getElementById("btn-summary-packs").addEventListener("click", function () { openModal("modal-packs"); });
    document.getElementById("btn-summary-home").addEventListener("click", function () {
      Audio.playClick();
      clearInterval(nextDiveInterval);
      showView("landing");
      refreshLanding();
    });

    // Menu navigation tiles
    document.querySelectorAll("#modal-menu [data-nav]").forEach(function (tile) {
      tile.addEventListener("click", function () {
        const nav = tile.getAttribute("data-nav");
        document.getElementById("modal-menu").close();
        if (nav === "daily") launchDailyDive();
        else if (nav === "vs") openModal("modal-vs");
        else if (nav === "unlimited") launchUnlimited();
        else if (nav === "archive") openModal("modal-archive");
        else if (nav === "packs") openModal("modal-packs");
        else if (nav === "wardrobe") openModal("modal-wardrobe");
        else if (nav === "settings") openModal("modal-settings");
        else if (nav === "howto") {
          clearTimers();
          showView("landing");
          refreshLanding();
          document.getElementById("how-to-play").open = true;
        } else if (nav === "home") {
          clearTimers();
          showView("landing");
          refreshLanding();
        }
      });
    });

    // Settings toggles
    document.getElementById("toggle-sound").addEventListener("change", function (e) {
      state.settings.sound = e.target.checked;
      saveState(state);
      applySettings();
      Audio.playClick();
    });
    document.getElementById("toggle-corrections").addEventListener("change", function (e) {
      state.settings.corrections = e.target.checked;
      if (!state.settings.corrections) {
        suggestionBar.innerHTML = "";
        suggestionBar.hidden = true;
        pendingSuggestions = [];
      }
      saveState(state);
      applySettings();
      Audio.playClick();
    });
    document.getElementById("toggle-colorblind").addEventListener("change", function (e) {
      state.settings.colorblind = e.target.checked;
      saveState(state);
      applySettings();
      Audio.playClick();
    });
    document.getElementById("toggle-low-power").addEventListener("change", function (e) {
      state.settings.lowPower = e.target.checked;
      saveState(state);
      applySettings();
      Audio.playClick();
    });
    document.getElementById("btn-reset-stats").addEventListener("click", function () {
      state.stats = JSON.parse(JSON.stringify(DEFAULT_STATE.stats));
      state.completedDailies = {};
      state.equippedBuddy = "popcorn";
      saveState(state);
      applySettings();
      refreshLanding();
      document.getElementById("modal-settings").close();
      showView("landing");
      showToast("Logbook & history cleared.");
    });

    document.getElementById("modal-vs").addEventListener("close", function () {
      const inActiveDuel = Boolean(run && run.vs && run.vs.type === "online" && !views.gameplay.hidden);
      if (!inActiveDuel && Online.getRole()) {
        Online.disconnect();
        resetRoomLobbyUi();
      }
    });

    // Native <dialog> light-dismiss & close buttons
    document.querySelectorAll("dialog.modal").forEach(function (dialog) {
      dialog.addEventListener("click", function (e) {
        if (e.target === dialog) {
          dialog.close();
        }
      });
    });
    document.querySelectorAll("[data-close-modal]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const dialog = btn.closest("dialog");
        if (dialog) dialog.close();
      });
    });

    // Mobile Keyboard & VisualViewport Fit
    function setupMobileViewport() {
      const vv = window.visualViewport;
      let rafPending = false;

      function updateViewportState() {
        const vh = vv ? vv.height : window.innerHeight;
        document.documentElement.style.setProperty("--vvh", Math.round(vh) + "px");
        const inGameplay = !views.gameplay.hidden && revealPanel.hidden;
        const heightShrink = vv ? (window.innerHeight - vv.height > 120) : (window.innerHeight <= 520 && document.activeElement === answerInput);
        const kbOpen = Boolean(inGameplay && (heightShrink || (window.innerWidth <= 640 && document.activeElement === answerInput)));
        document.body.classList.toggle("keyboard-open", kbOpen);
      }

      function scheduleViewportUpdate() {
        if (rafPending) return;
        rafPending = true;
        requestAnimationFrame(function () {
          rafPending = false;
          updateViewportState();
        });
      }

      if (vv) {
        vv.addEventListener("resize", scheduleViewportUpdate);
        vv.addEventListener("scroll", scheduleViewportUpdate);
      }
      window.addEventListener("resize", scheduleViewportUpdate);

      answerInput.addEventListener("focus", function () {
        updateViewportState();
        if (window.innerWidth <= 640) {
          setTimeout(function () {
            const card = document.querySelector(".prompt-card");
            if (card && typeof card.scrollIntoView === "function") {
              card.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }
          }, 120);
        }
      });

      answerInput.addEventListener("blur", function () {
        setTimeout(updateViewportState, 80);
      });

      updateViewportState();
    }

    // Bootstrap
    populateVsReelSelect();
    applySettings();
    setupMobileViewport();
    showView("landing");
    refreshLanding();

    // Check for incoming ?vs= challenge link or ?room= live invite
    const params = new URLSearchParams(window.location.search);
    const vsToken = params.get("vs");
    const roomParam = params.get("room");
    if (vsToken) {
      const incoming = decodeVsPayload(vsToken);
      if (incoming) {
        pendingVsChallenge = incoming;
        vsBannerText.textContent = incoming.name + " rolled " + incoming.rival.totalScore + " pts (" + incoming.rival.totalDepth.toLocaleString() + " ft). Think you can beat their cuts?";
        vsBanner.hidden = false;
      }
    } else if (roomParam) {
      const cleanRoom = Online.normalizeRoomCode(roomParam);
      if (cleanRoom) {
        document.getElementById("vs-my-name").value = state.playerName || "Player 2";
        document.getElementById("vs-room-code-input").value = cleanRoom;
        openModal("modal-vs");
      }
    }
  });
})();
