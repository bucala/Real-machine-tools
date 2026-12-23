// Štart a stop stroja jedným tlačidlom (ovládanie v AR, ui/xrOverlay.js). Štart vykoná všetko, čo by obsluha urobila
// v paneli: uvoľní núdzový STOP, prejde nehotové kroky zapnutia v ich poradí a až potom stlačí štart stroja.
//
// read() vráti okamžitý stav ovládania (ui/runControl.js ho číta z panela):
//   steps  [{ label, on, busy, disabled, press }]   kroky zapnutia
//   starts [{ label, on, once, disabled, press }]   tlačidlá štartu; once = pedál alebo jeden kus, chod sa nesleduje
//   stop   { label, press }                         zastavenie
//   estop  { press } | null                         stlačený núdzový STOP
//   reset, renew   funkcie alebo null               potvrdenie alarmu, nový kus po dokončení predošlého
//   blocked, danger                                 okno v paneli čaká na potvrdenie, stroj hlási chybu
const STEP_MS = 15000, // najdlhšie čakanie na krok, ktorý nehlási priebeh
  RETRY_MS = 1000,
  TRIES = 10,
  RESET_AT = 4; // po toľkých odmietnutiach s chybou sa raz stlačí Reset

export function createStartRunner(read) {
  let job = null,
    fail = null; // 'blocked' | 'step' | 'start'
  const end = (why = null) => {
    job = null;
    fail = why;
  };
  const wait = (t, ms) => (job.until = t + ms);
  return {
    get busy() {
      return !!job;
    },
    get step() {
      return job?.label || null;
    },
    get fail() {
      return fail;
    },
    // which = poradie tlačidla (stroj so smerom chodu), null = všetky pohony stroja po poradí
    start(which = null) {
      fail = null;
      job = { which, until: 0, at: 0, tries: 0, step: -1, label: null, renewed: false, reset: false, resets: 0 };
    },
    stop() {
      end();
      read()?.stop?.press();
    },
    tick(t) {
      if (!job || t < job.until) return;
      const p = read();
      if (!p) return;
      if (p.blocked) return end('blocked');
      if (p.estop) {
        p.estop.press();
        job.reset = true;
        return wait(t, 600);
      }
      if (job.reset) {
        job.reset = false;
        p.reset?.();
        return wait(t, 600);
      }
      if (!job.renewed) {
        job.renewed = true;
        if (p.renew?.()) return wait(t, 600);
      }
      const i = p.steps.findIndex((s) => !s.on);
      if (i >= 0) {
        const s = p.steps[i];
        job.label = s.label;
        if (s.busy) return (job.at = t);
        if (job.step !== i) Object.assign(job, { step: i, pressed: false, at: t });
        // krok je prepínač – stlačí sa len raz, druhé stlačenie by ho vrátilo
        if (!job.pressed && !s.disabled) {
          job.pressed = true;
          s.press();
        } else if (t - job.at > STEP_MS) end('step');
        return;
      }
      job.label = null;
      const s = (job.which == null ? p.starts : [p.starts[job.which]]).find((x) => x && !x.on);
      if (!s) return end();
      if (job.tries && t - job.at < RETRY_MS) return;
      if (job.tries >= TRIES) return end('start');
      job.tries++;
      job.at = t;
      if (p.danger && p.reset && job.tries >= RESET_AT && !job.resets++) return p.reset();
      if (s.disabled) return;
      s.press();
      if (s.once) end();
    },
  };
}
