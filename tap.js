// A tap may replace its own button when a task is saved or a tab changes.
// Continue the same spring on the replacement, without delaying the action.
export function installTapFeedback(reduced) {
  let last;
  const duration = 220;

  function play(control, elapsed = 0) {
    const target =
      control.querySelector(":scope > .tick, nav button > svg") || control;
    if (!target.animate || reduced() || !CSS.supports("scale", "1")) return;

    if (last?.target === target) last.motion.cancel();
    const motion = target.animate(
      [
        { scale: "var(--tap-down, .96)", easing: "cubic-bezier(.2,.65,.32,1)" },
        { scale: "var(--tap-peak, 1.011)", offset: 0.52, easing: "ease-in-out" },
        { scale: 1 },
      ],
      { duration, id: "tap-spring" },
    );
    if (elapsed) motion.currentTime = elapsed;
    last = { target, motion, action: control.dataset.a };
    motion.onfinish = () => {
      if (last?.motion === motion) last = null;
    };
  }

  // Activation covers touch, mouse and keyboard. A cancelled scroll never clicks.
  document.addEventListener(
    "click",
    (event) => {
      const control = event.target.closest(
        'button, a[href], summary, input[type="checkbox"]',
      );
      if (!control || control.matches(":disabled, .bird") || event.button > 0)
        return;
      play(control);
    },
    true,
  );

  return function resumeTap() {
    if (!last?.action || last.target.isConnected) return;
    const { action, motion } = last;
    // The animation clock advances with frames, so a slow redraw can't eat
    // the entire rebound before the next frame reaches the screen.
    const elapsed = motion.currentTime ?? 0;
    last = null;
    motion.cancel();
    if (elapsed >= duration) return;
    const replacement = document.querySelector(
      `button[data-a="${CSS.escape(action)}"]:enabled`,
    );
    if (replacement) play(replacement, elapsed);
  };
}
