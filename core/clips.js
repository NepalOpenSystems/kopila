// Which recorded clip may be played for a line. A clip whose words no longer match the lesson is never played.
'use strict';
var plain = function (s) { return s.normalize('NFC').trim(); };
/** `books` maps "<character>/<home>" to that folder's clips.json. */
function recorded(s, books) {
  var book = books[s.character + '/' + s.home], c = book && book[s.name];
  return c && plain(c.text) === plain(s.text) ? c : undefined;
}
module.exports = { recorded: recorded };
