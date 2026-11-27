const EXIT_EASE = "cubic-bezier(.45,0,.55,1)";

function quadraticPoint(start, control, end, progress) {
  const inverse = 1 - progress;
  return {
    x: inverse * inverse * start.x + 2 * inverse * progress * control.x + progress * progress * end.x,
    y: inverse * inverse * start.y + 2 * inverse * progress * control.y + progress * progress * end.y,
  };
}

function smoothstep(progress) {
  return progress * progress * (3 - 2 * progress);
}

function makeFrame(point, { rotation, scale, opacity, offset }) {
  return {
    offset,
    opacity,
    transform: `translate(-50%, -50%) translate3d(${point.x}px, ${point.y}px, 0) rotate(${rotation}deg) scale(${scale})`,
    easing: "linear",
  };
}

function getTarget(index, isFinal, viewport) {
  if (isFinal) return { x: 0, y: 0 };
  return {
    x: Math.sin(index * 1.37) * Math.min(viewport.width * .01, 14),
    y: Math.cos(index * 1.13) * Math.min(viewport.height * .01, 8),
  };
}

function getEntryFrames(target, direction, viewport, reducedMotion) {
  const horizontalDistance = viewport.width * (reducedMotion ? .035 : .075);
  const verticalDistance = viewport.height * (reducedMotion ? .045 : .1);
  const start = { x: direction * horizontalDistance, y: verticalDistance };
  const control = { x: -direction * horizontalDistance * .45, y: -verticalDistance * .35 };
  return Array.from({ length: 9 }, (_, index) => {
    const progress = index / 8;
    const eased = smoothstep(progress);
    const startScale = reducedMotion ? .98 : .93;
    return makeFrame(quadraticPoint(start, control, target, progress), {
      rotation: direction * 4 * (1 - eased),
      scale: startScale + (1 - startScale) * eased,
      opacity: eased,
      offset: progress * .52,
    });
  });
}

function getExitFrames(target, direction, viewport, reducedMotion) {
  const horizontalDistance = viewport.width * (reducedMotion ? .035 : .075);
  const verticalDistance = viewport.height * (reducedMotion ? .045 : .1);
  const end = { x: -direction * horizontalDistance, y: -verticalDistance };
  const control = { x: direction * horizontalDistance * .45, y: -verticalDistance * .35 };
  return Array.from({ length: 8 }, (_, index) => {
    const progress = (index + 1) / 8;
    const eased = smoothstep(progress);
    return makeFrame(quadraticPoint(target, control, end, progress), {
      rotation: -direction * 4 * eased,
      scale: 1 - .07 * eased,
      opacity: 1 - eased,
      offset: .58 + progress * .42,
    });
  });
}

function getFinalExitFrames(viewport, reducedMotion) {
  const target = { x: 0, y: 0 };
  const end = { x: -viewport.width * .02, y: -viewport.height * (reducedMotion ? .05 : .13) };
  const control = { x: viewport.width * .01, y: -viewport.height * .04 };
  return [
    makeFrame(target, { rotation: 0, scale: 1, opacity: 1, offset: 0 }),
    makeFrame(quadraticPoint(target, control, end, .5), { rotation: -1, scale: 1, opacity: .82, offset: .5 }),
    makeFrame(end, { rotation: -2, scale: .98, opacity: 0, offset: 1 }),
  ];
}

function getOverlayExitFrames(reducedMotion) {
  if (reducedMotion) {
    return [
      { transform: "translateY(0)", opacity: 1, borderRadius: "0" },
      { transform: "translateY(-9vh)", opacity: .45, borderRadius: "0 0 45% 45% / 0 0 14% 14%", offset: .72 },
      { transform: "translateY(-18vh)", opacity: 0, borderRadius: "0 0 50% 50% / 0 0 18% 18%" },
    ];
  }
  return [
    { transform: "translateY(0)", opacity: 1, borderRadius: "0" },
    { transform: "translateY(-72vh)", opacity: 1, borderRadius: "0 0 45% 45% / 0 0 14% 14%", offset: .72 },
    { transform: "translateY(-105vh)", opacity: 1, borderRadius: "0 0 50% 50% / 0 0 18% 18%" },
  ];
}

export function mountWordsPreloader({
  root = document.querySelector("#wordsPreloader"),
  words,
  duration = 2500,
  exitDuration = 420,
  onComplete = () => {},
} = {}) {
  if (!(root instanceof HTMLElement)) throw new TypeError("WordsPreloader needs a root HTML element.");
  if (!Array.isArray(words) || words.length === 0 || words.some((word) => typeof word !== "string" || !word.trim())) {
    throw new TypeError("WordsPreloader needs a non-empty array of words.");
  }
  if (typeof onComplete !== "function") throw new TypeError("WordsPreloader onComplete must be a function.");
  if (!Number.isFinite(duration) || duration < 500) throw new RangeError("WordsPreloader duration must be at least 500ms.");

  const sequence = words.map((word) => word.trim().toUpperCase());
  const reducedMotion = document.documentElement.dataset.motion === "reduced";
  const totalDuration = reducedMotion ? Math.min(duration, 1000) : duration;
  const requestedExit = reducedMotion ? Math.min(exitDuration, 180) : exitDuration;
  const finalExitDuration = Math.min(requestedExit, totalDuration * .35);
  const entryDuration = Math.min(reducedMotion ? 160 : 360, (totalDuration - finalExitDuration) * .6);
  const settleDuration = Math.min(reducedMotion ? 40 : 110, (totalDuration - finalExitDuration - entryDuration) * .5);
  const gap = sequence.length > 1
    ? (totalDuration - finalExitDuration - entryDuration - settleDuration) / (sequence.length - 1)
    : 0;
  const exitDelay = totalDuration - finalExitDuration;
  const viewport = { width: innerWidth, height: innerHeight };
  const stage = root.querySelector(".words-preloader__stage");
  if (!stage) throw new Error("WordsPreloader root needs a .words-preloader__stage element.");

  const body = document.body;
  const previousOverflow = body.style.overflow;
  const animations = [];
  let completed = false;
  body.style.overflow = "hidden";
  stage.replaceChildren();

  const entries = sequence.map((word, index) => {
    const element = document.createElement("span");
    const isFinal = index === sequence.length - 1;
    element.className = "words-preloader__word";
    element.dataset.long = String(word.length > 12);
    element.textContent = word;
    element.style.zIndex = String(index + 1);
    stage.append(element);

    const direction = index % 2 === 0 ? 1 : -1;
    const target = getTarget(index, isFinal, viewport);
    return { element, direction, target, isFinal, delay: index * gap };
  });

  entries.forEach(({ element, direction, target, isFinal, delay }) => {
    const frames = getEntryFrames(target, direction, viewport, reducedMotion);
    if (!isFinal) {
      frames.push(makeFrame(target, { rotation: 0, scale: 1, opacity: 1, offset: .58 }));
      frames.push(...getExitFrames(target, direction, viewport, reducedMotion));
      animations.push(element.animate(frames, {
        duration: gap * 2.5,
        delay,
        fill: "both",
        easing: "linear",
      }));
      return;
    }

    animations.push(element.animate(frames, {
      duration: entryDuration,
      delay,
      fill: "both",
      easing: "linear",
    }));
  });

  const overlayExit = root.animate(getOverlayExitFrames(reducedMotion), {
    duration: finalExitDuration,
    delay: exitDelay,
    fill: "both",
    easing: EXIT_EASE,
  });
  animations.push(overlayExit);
  const finalEntry = entries[entries.length - 1];
  animations.push(finalEntry.element.animate(getFinalExitFrames(viewport, reducedMotion), {
    duration: finalExitDuration,
    delay: exitDelay,
    fill: "forwards",
    easing: EXIT_EASE,
  }));

  const release = () => {
    if (completed) return;
    completed = true;
    animations.forEach((animation) => animation.cancel());
    root.remove();
    body.style.overflow = previousOverflow;
  };
  overlayExit.onfinish = () => {
    release();
    onComplete();
  };

  return { destroy: release };
}
