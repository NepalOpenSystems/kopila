// The parts of the page that this player fills. The styles are in styles/style.css and styles/steps.css.
export const PAGE = `
<main id="app" class="steps greet" data-screen="open">
  <div id="bg" class="layer"></div>
  <div id="sun" class="layer"></div>
  <div id="sunny" class="layer"></div>
  <div id="wall"></div>
  <header id="bar">
    <button id="home" class="ib" type="button"></button>
    <span class="grow" id="dots" aria-hidden="true"></span>
    <button id="lang" class="ib wide" type="button"></button>
    <button id="say" class="ib" type="button"></button>
  </header>
  <section id="scene">
    <div id="board"></div>
    <div id="talk"><p id="caption" aria-hidden="true"></p><div id="mate" hidden></div></div>
    <div id="tray"></div>
  </section>
  <div id="guide"></div>
  <section id="open">
    <h1><span lang="ne"></span><span lang="en"></span></h1>
    <div class="langs"><button type="button" data-l="ne" lang="ne"></button><button type="button" data-l="en" lang="en"></button></div>
    <div class="small"><button type="button" class="link" id="grownA"></button><button type="button" class="link" id="restart" hidden></button></div>
    <p id="note"></p>
  </section>
  <section id="finish" hidden>
    <div class="small"><button type="button" id="again"></button><button type="button" class="link" id="grownB"></button></div>
  </section>
  <div id="fx" class="layer" aria-hidden="true"></div>
  <p id="live" class="sr" aria-live="polite"></p>
  <div id="panel" role="dialog" aria-modal="true" aria-labelledby="ph" hidden></div>
</main>`
  .replace(/>\s+</g, '><')
  .trim();
