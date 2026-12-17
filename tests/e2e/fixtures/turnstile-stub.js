// Stand-in for Cloudflare's Turnstile api.js: passes at once with a fixed token. Never loads from the network.
window.turnstile = {
  render: function (_container, options) {
    window.__turnstileOptions = options;
    setTimeout(function () {
      options.callback("test-token");
    }, 0);
    return "stub-widget";
  },
  reset: function () {
    var options = window.__turnstileOptions;
    setTimeout(function () {
      options.callback("test-token");
    }, 0);
  },
};
