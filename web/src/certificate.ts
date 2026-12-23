import { fingerprint, stampAgain } from './again.ts'
import { calm, Foil } from './foil.ts'
import { sentence, time } from './words.ts'
import type { Run } from './types.ts'

const box = document.querySelector<HTMLElement>('.again')
if (box) {
  const word = document.querySelector<HTMLElement>('.word')!, why = document.querySelector('.why')!, said = box.querySelector('.said')!, buttons = box.querySelectorAll('button'); let run: Run | undefined
  const go = async (without?: string) => {
    buttons.forEach(b => { b.disabled = true })
    try {
      run ??= await fetch(box.dataset.run!).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() }) as Run
      const c = await stampAgain(run, without), same = !without && await fingerprint(c) === run.hash
      const foil = calm ? undefined : new Foil(word)
      word.firstChild!.textContent = c.stamp; why.textContent = without ? `Without that look-up the record shows no peek, so the stamp says ${c.stamp}. The answer is only as complete as what Meko wrote down.` : sentence(c)
      word.className = 'word ' + c.stamp.toLowerCase().replace(' ', '-')
      await foil?.auto(700, 250)
      said.textContent = without ? 'Worked out just now in your browser, on a copy with that look-up taken out. The recording itself is unchanged.'
        : same ? `Worked out again just now, in your browser, from the calls recorded on this page. Same stamp, same fingerprint. We also asked Meko itself again at ${time(run.again.at).slice(0, 5)} UTC on 23 December 2026: ${run.again.identical ? 'identical' : 'different'}.`
        : `Worked out again just now: ${c.stamp}. The fingerprint does not match the one Meko returned.`
    } catch { said.textContent = 'The recording did not load, so nothing was checked. Try again.' }
    buttons.forEach(b => { b.disabled = false })
  }
  box.querySelector('[data-again]')!.addEventListener('click', () => go())
  const w = box.querySelector<HTMLElement>('[data-without]'); w?.addEventListener('click', () => go(w.dataset.without))
}
