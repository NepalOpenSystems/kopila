// Juna's drawing. A character who guides a lesson needs these classes, which the player moves:
//   jHead, jEyes, jOpen, jHappy, jbL and jbR (brows), jArmR (the arm that pulls the rope),
//   and mouths m-smile, m-open, m-oh, m-shy. Sizes and joints are in character.json and art.css.
module.exports = function (kit) {
  'use strict';
  var svg = kit.svg, C = kit.C;
  function juna() {
    var skin = '#C58A60', skinS = '#A66C46', hair = '#20262B';
    return svg(220, 420,
      '<g class="jBody">' +
      '<path d="M84 326h19l-1 72H88zM118 326h19l-4 72h-14z" fill="' + skin + '"/><path d="M84 326h19v12c-6 3-12 4-18 4zM118 326h19l-1 16c-6 0-12-1-18-4z" fill="' + skinS + '"/>' +
      '<path d="M85 396h18c5 5 5 11 3 15H76c-1-7 3-12 9-15zM118 396h17c6 3 10 8 10 15h-30c-2-5-2-11 3-15z" fill="' + skin + '"/>' +
      '<path d="M73 409h35v4c0 3-2 5-5 5H78c-4 0-6-4-5-9zM113 409h34c1 5-1 9-5 9h-24c-3 0-5-2-5-5z" fill="#123740"/><path d="M80 401c8-4 17-3 26 3v6H77c0-3 1-6 3-9zM115 404c9-6 18-7 26-3 2 3 3 6 3 9h-29z" fill="#F4F8F7"/>' +
      '<path d="M80 262h60c11 22 18 44 21 66-32 10-70 10-102 0 3-22 10-44 21-66z" fill="#1C4452"/><path d="M127 262h13c11 22 18 44 21 66-9 3-18 5-27 6 1-26-1-50-7-72z" fill="#143541"/><path d="M95 268l-9 65M113 268l1 68" stroke="#2C5D6C" stroke-width="4" stroke-linecap="round"/>' +
      '<g class="jArmL"><path d="M82 186c-15 3-23 16-27 34l23 9c4-10 8-18 14-23z" fill="#7FB4C9"/><path d="M58 222c-7 15-9 30-6 44 1 9 14 10 16 1 0-12 3-24 9-37z" fill="' + skin + '"/></g>' +
      '<path d="M92 176c12-4 24-4 36 0 14 4 21 13 21 27l-5 66c-22 7-46 7-68 0l-5-66c0-14 7-23 21-27z" fill="#A5D0DF"/><path d="M128 176c14 4 21 13 21 27l-5 66c-8 3-17 5-25 5 12-27 16-60 9-98z" fill="#82B7CB"/>' +
      '<path d="M91 174l19 20 19-20 8 9-15 21-12-10-12 10-15-21z" fill="#F7FBFB"/><circle cx="110" cy="216" r="2.400" fill="#5F98AE"/><circle cx="110" cy="236" r="2.400" fill="#5F98AE"/><circle cx="110" cy="256" r="2.400" fill="#5F98AE"/>' +
      '</g>' +
      '<g class="jArmR"><path d="M126 190c10-10 24-3 26 12l2 30c-9 4-18 4-27 1z" fill="#8FC2D5"/><path d="M130 232c7 2 14 2 21-1l-2 32c0 13-16 13-17 1z" fill="' + skin + '"/></g>' +
      '<g class="jHead">' +
      '<path d="M110 16c50 0 80 32 82 80 1 24 4 42 9 60 3 13-6 21-19 19-24-4-48-6-72-6s-48 2-72 6c-13 2-22-6-19-19 5-18 8-36 9-60 2-48 32-80 82-80z" fill="' + hair + '"/>' +
      '<path d="M98 156h24v24c-7 9-17 9-24 0z" fill="' + skinS + '"/>' +
      '<path d="M53 108c-8-3-13 3-11 11 1 8 7 13 14 11zM167 108c8-3 13 3 11 11-1 8-7 13-14 11z" fill="' + skinS + '"/><circle cx="46" cy="129" r="3" fill="#FFC933"/><circle cx="174" cy="129" r="3" fill="#FFC933"/>' +
      '<path d="M110 52c38 0 58 22 58 54 0 38-25 62-58 62s-58-24-58-62c0-32 20-54 58-54z" fill="' + skin + '"/>' +
      '<path d="M52 106c0-32 20-54 58-54s58 22 58 54c-3-6-6-10-9-13-30 9-68 9-98 0-4 3-7 7-9 13z" fill="' + skinS + '" opacity=".6"/>' +
      '<ellipse cx="71" cy="134" rx="11" ry="8" fill="#DC7F5C" opacity=".55"/><ellipse cx="149" cy="134" rx="11" ry="8" fill="#DC7F5C" opacity=".55"/>' +
      '<g class="jFace"><g class="jEyes"><g class="jOpen" fill="' + hair + '"><ellipse cx="84" cy="115" rx="6.200" ry="7.800"/><ellipse cx="136" cy="115" rx="6.200" ry="7.800"/></g>' +
      '<g class="jHappy" fill="none" stroke="' + hair + '" stroke-width="5" stroke-linecap="round"><path d="M75 118c4-9 14-9 18 0M127 118c4-9 14-9 18 0"/></g></g>' +
      '<g class="jBrows" fill="none" stroke="' + hair + '" stroke-width="5" stroke-linecap="round"><path class="jbL" d="M74 99c5-4 13-5 18-2"/><path class="jbR" d="M128 97c5-3 13-2 18 2"/></g>' +
      '<path d="M106 126c2 3 6 3 8 0" fill="none" stroke="' + skinS + '" stroke-width="3.600" stroke-linecap="round"/>' +
      '<g class="jMouths"><path class="m-smile" d="M97 140c7 9 19 9 26 0" fill="none" stroke="#6E3224" stroke-width="4.600" stroke-linecap="round"/>' +
      '<g class="m-open"><path d="M93 137c11 3 23 3 34 0 1 13-7 21-17 21s-18-8-17-21z" fill="#6E2A26"/><path d="M96 138c9 2 19 2 28 0l-1 5c-9 2-17 2-26 0z" fill="#fff"/><path d="M101 153c5-4 13-4 18 0-5 6-13 6-18 0z" fill="#D9695A"/></g>' +
      '<ellipse class="m-oh" cx="110" cy="144" rx="6" ry="7" fill="#6E2A26"/>' +
      '<path class="m-shy" d="M99 142c5 6 14 6 22-3" fill="none" stroke="#6E3224" stroke-width="4.600" stroke-linecap="round"/></g></g>' +
      '<path d="M110 22c40 0 64 26 64 68-1 5-3 8-6 10-5-3-8-7-10-12-7 4-15 6-22 6l-5-9-5 10c-13 1-26 0-38-2l-4-9-7 7c-5-1-10-2-14-4-2 5-5 10-10 13-4-2-6-5-7-10 0-42 24-68 64-68z" fill="' + hair + '"/>' +
      '<path d="M66 52c9-13 24-20 42-20-14 6-23 13-30 24-6 8-18 4-12-4z" fill="#465159"/>' +
      '<path d="M148 62l20-8c5-1 8 6 3 9l-19 8c-6 1-9-6-4-9z" fill="#FFC933"/>' +
      '</g>', 'jn');
  }
  return juna();
};
