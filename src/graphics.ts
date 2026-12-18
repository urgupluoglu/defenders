export function graphicsMode(
  select: HTMLSelectElement,
  apply: (low: boolean) => void,
) {
  let low = false,
    slow = 0,
    samples = 0;
  function set(value: boolean) {
    low = value;
    apply(low);
    slow = samples = 0;
  }
  function choose() {
    set(
      select.value === "Performance" ||
        (select.value === "Auto" && navigator.hardwareConcurrency <= 4),
    );
  }
  try {
    const saved = localStorage.getItem("briar-graphics");
    if (saved && ["Auto", "Performance", "Quality"].includes(saved))
      select.value = saved;
  } catch {}
  select.onchange = () => {
    choose();
    try {
      localStorage.setItem("briar-graphics", select.value);
    } catch {}
  };
  choose();
  return {
    get low() {
      return low;
    },
    sample(ms: number) {
      if (select.value !== "Auto" || low || ms <= 0 || ms > 250) return;
      if (ms > 25) slow++;
      if (++samples === 120) {
        if (slow > 30) set(true);
        slow = samples = 0;
      }
    },
  };
}
