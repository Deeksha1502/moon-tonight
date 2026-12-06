/**
 * Run `fn` at most once every `ms`. The first call runs straight away; calls that come too soon
 * are folded into one run at the end of the wait, so the last change is never dropped.
 * `fn` should read the latest state itself rather than take arguments.
 */
export function throttle(fn: () => void, ms: number): () => void {
  let last = -Infinity;
  let timer: ReturnType<typeof setTimeout> | undefined;
  return () => {
    const wait = last + ms - Date.now();
    if (wait <= 0) {
      if (timer !== undefined) { clearTimeout(timer); timer = undefined; }
      last = Date.now();
      fn();
    } else if (timer === undefined) {
      timer = setTimeout(() => {
        timer = undefined;
        last = Date.now();
        fn();
      }, wait);
    }
  };
}
