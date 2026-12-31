// The lock on the games. From midnight (New York time) on January 1st, 2027, the games ask for a code.
// Every page loads this first. A game page that is still locked sends you to the home page, which asks for the code;
// a device that has typed the right code is remembered. (A lock for friendly visitors: the site has no server to keep secrets on.)
// Old-style code on purpose: it must run on every device.
(function () {
  var FROM = Date.UTC(2027, 0, 1, 5, 0, 0), KEY = 'team-justice-unlocked', RIGHT = 'k2v35h';
  function mix(s) { var h = 2166136261, i, n; s = 'team-justice:' + s; for (n = 0; n < 500; n++) for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i) + n; h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  function read() {
    try { if (localStorage.getItem(KEY) === RIGHT) return true; } catch (e) { /* no storage */ }
    return document.cookie.indexOf(KEY + '=' + RIGHT) >= 0;
  }
  var lock = window.TJLock = {
    from: FROM,
    locked: function () { return Date.now() >= FROM && !read(); },
    tryCode: function (code) {
      if (mix(code) !== RIGHT) return false;
      try { localStorage.setItem(KEY, RIGHT); } catch (e) { /* the cookie does it */ }
      document.cookie = KEY + '=' + RIGHT + ';path=/;max-age=31536000;SameSite=Lax';
      return true;
    }
  };
  var game = (location.pathname.match(/\/(galaxy|time|sky|universes)(\/|$)/) || [])[1];
  if (!game) return;
  function guard() {
    if (!lock.locked()) return;
    document.documentElement.style.display = 'none';
    location.replace('/?game=' + game);
  }
  guard();
  window.addEventListener('pageshow', function (e) { if (e.persisted) guard(); }); // the Back button can bring an old page back
})();
