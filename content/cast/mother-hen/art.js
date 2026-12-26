// Mother Hen's drawing, facing right.
module.exports = function (kit) {
  'use strict';
  var svg = kit.svg, C = kit.C;
  function hen() {
    return svg(300, 210,
      '<path d="M44 70C22 52 14 30 20 12c12 4 20 11 25 21 0-10 4-18 11-24 10 12 14 28 14 46z" fill="#7C3420"/>' +
      '<path d="M30 62C30 44 54 42 78 60c26 18 60 26 86 10 14-9 18-26 24-40 6-13 18-21 32-19 18 3 28 18 27 37-1 22 9 40 9 68 0 50-42 82-104 82-68 0-118-30-122-88-1-18-1-36 0-48z" fill="#B65A33"/>' +
      '<path d="M247 48c-1 22 9 40 9 68 0 50-42 82-104 82-46 0-84-14-105-41 26 16 58 21 90 17 62-8 92-46 93-128 0-8 8-18 14-16 3 5 4 11 3 18z" fill="#97452A"/>' +
      '<path d="M62 92c30-14 80-10 106 14 12 12 6 30-10 38-34 16-88 4-98-26-3-9-4-18 2-26z" fill="#7C3420"/><path d="M62 87c30-14 80-10 106 14 10 10 6 25-8 33-34 15-88 2-98-24-3-8-4-16 0-23z" fill="#D07A48"/>' +
      '<path d="M78 98c22-7 46-5 68 7M84 114c20-2 38 0 56 8" stroke="#B65A33" stroke-width="5" stroke-linecap="round" fill="none"/>' +
      '<path d="M196 26c-6-10-2-20 7-20 2-7 13-8 15 0 8-5 17 2 14 11-10 1-24 3-36 9z" fill="#C8452F"/>' +
      '<path d="M246 38c9 0 17 4 21 10-6 6-14 8-23 6z" fill="#F0A03C"/><path d="M236 58c8 2 12 10 9 19-9 1-15-7-14-17z" fill="#C8452F"/>' +
      '<path class="henEye" d="M221 41c4 5 11 5 15 0" fill="none" stroke="' + C.ink + '" stroke-width="4.500" stroke-linecap="round"/>');
  }
  return hen();
};
