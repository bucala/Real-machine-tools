// Hra na počítači pri meracom stroji: 2 s po prvom pohybe spadne, natrvalo sa zamkne (kým sa v prehliadači
// nevymažú údaje stránky) a celá aplikácia dostane upozornenie. Časovač beží mimo okna hry, takže mu neujde ani ten,
// kto hru rýchlo zavrie. Testované v tests/prismoPc.test.js.
export const GAME_KEY = 'rmt-pc-game',
  CRASH_AFTER = 2000,
  CAUGHT = 'rmt-caught';

let locked = false; // keď je úložisko zakázané, platí aspoň do zatvorenia stránky
const store = () => {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
};
export const gameLocked = () => {
  try {
    return locked || store()?.getItem(GAME_KEY) === 'crashed';
  } catch {
    return locked;
  }
};
export function lockGame() {
  locked = true;
  try {
    store()?.setItem(GAME_KEY, 'crashed');
  } catch {
    /* súkromné okno: zámok ostáva v pamäti */
  }
}

let timer = null;
// prvý pohyb hráča; ďalšie volania už nič nemenia
export function playerMoved(onCrash, after = CRASH_AFTER) {
  if (timer || locked) return false;
  timer = setTimeout(() => {
    timer = null;
    lockGame();
    onCrash?.();
    globalThis.dispatchEvent?.(new Event(CAUGHT));
  }, after);
  return true;
}
// len pre testy
export const resetGameLock = () => {
  clearTimeout(timer);
  timer = null;
  locked = false;
};
