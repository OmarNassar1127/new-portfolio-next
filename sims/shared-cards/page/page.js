// The mockup page: ties the words, the numbers and the button of a card to its film. window.CARDS is for the test tools.
import {mountCard} from '../card.js';

const root = document.documentElement, cards = [];
export function start(name, film, load) {
  const el = document.getElementById(name), $ = (q) => el.querySelector(q), caption = $('.caption'), press = $('.press');
  const words = press.textContent;
  let wait = 0;
  const card = mountCard($('.picture'), {
    film, load, dark: root.classList.contains('dark'),
    on: {
      caption(text) {
        clearTimeout(wait);
        caption.classList.add('gone');
        if (text) wait = setTimeout(() => { caption.textContent = text; caption.classList.remove('gone'); }, caption.textContent ? 260 : 0);
      },
      counts(n) { for (const k in n) { const d = $(`[data-count="${k}"]`); if (d) d.textContent = n[k] + (d.dataset.after ?? ''); } },
      inside(yes) { press.textContent = yes ? press.dataset.back : words; press.classList.toggle('back', yes); },
      touched() { $('.hint').classList.add('gone'); },
    },
  });
  press.addEventListener('click', () => { if (card.show?.inside) card.show.leave(); else card.press(); });
  cards.push(card);
}
const theme = document.querySelector('.theme');
theme.addEventListener('click', () => {
  const dark = root.classList.toggle('dark');
  theme.setAttribute('aria-pressed', dark);
  cards.forEach((c) => c.setDark(dark));
});
window.CARDS = cards;
