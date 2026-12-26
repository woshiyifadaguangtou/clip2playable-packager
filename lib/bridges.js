/**
 * Tree-shaken per-network AdBridge templates.
 * Each ad network receives ONLY its authorized CTA and lifecycle hooks.
 */

function mraidBridge(storeIos, storeAndroid, noArgOpen) {
  const openBody = noArgOpen
    ? `if (window.mraid && typeof mraid.open === 'function') {
        mraid.open();
      }`
    : `if (window.mraid && typeof mraid.open === 'function') {
        var url = /Android/i.test(navigator.userAgent) ? ${JSON.stringify(storeAndroid)} : ${JSON.stringify(storeIos)};
        mraid.open(url);
      }`;
  return `(function () {
  var booted = false;
  window.AdBridge = {
    init: function (lc) {
      function startOnce() {
        if (booted) return;
        booted = true;
        if (window.mraid) {
          if (typeof mraid.isViewable === 'function' && !mraid.isViewable()) lc.setPaused(true);
          if (typeof mraid.addEventListener === 'function') {
            mraid.addEventListener('viewableChange', function (v) { lc.setPaused(!v); });
            mraid.addEventListener('audioVolumeChange', function (vol) {
              lc.setHostVolume(typeof vol === 'number' ? vol : 100);
            });
            mraid.addEventListener('sizeChange', function () { lc.onResize(); });
          }
        }
        lc.boot();
      }
      if (window.mraid && typeof mraid.getState === 'function' && mraid.getState() === 'loading') {
        mraid.addEventListener('ready', startOnce);
      } else {
        startOnce();
      }
    },
    onLoaded: function () {},
    onCompleted: function () {},
    openStore: function () {
      ${openBody}
    }
  };
})();`;
}

function getChannelConfig(channel, opts) {
  const slug = opts.slug || 'playable';
  const ios = opts.storeIos || 'https://apps.apple.com/app/id000000000';
  const and = opts.storeAndroid || 'https://play.google.com/store/apps/details?id=com.example.game';

  switch (channel) {
    case 'applovin':
      return {
        format: 'single_html',
        fileName: 'index.html',
        maxBytes: 5 * 1024 * 1024,
        headTags: '',
        bridgeJs: mraidBridge(ios, and, true),
        allowedExternalUrls: []
      };
    case 'unity':
      return {
        format: 'single_html',
        fileName: 'index.html',
        maxBytes: 5 * 1024 * 1024,
        headTags: '',
        bridgeJs: mraidBridge(ios, and, false),
        allowedExternalUrls: []
      };
    case 'meta':
      return {
        format: 'single_html',
        fileName: 'index.html',
        maxBytes: 2 * 1024 * 1024,
        headTags: '',
        bridgeJs: `(function () {
  window.AdBridge = {
    init: function (lc) { lc.boot(); },
    onLoaded: function () {},
    onCompleted: function () {},
    openStore: function () {
      if (typeof FbPlayableAd !== 'undefined' && typeof FbPlayableAd.onCTAClick === 'function') {
        FbPlayableAd.onCTAClick();
      }
    }
  };
})();`,
        allowedExternalUrls: []
      };
    case 'google_uac':
      return {
        format: 'zip',
        zipName: slug + '_google_uac.zip',
        entryName: 'index.html',
        maxBytes: 5 * 1024 * 1024,
        headTags: [
          '<meta name="ad.size" content="width=320,height=480">',
          '<script type="text/javascript" src="https://tpc.googlesyndication.com/pagead/gadgets/html5/api/exitapi.js"></script>'
        ].join('\n'),
        bridgeJs: `(function () {
  window.AdBridge = {
    init: function (lc) { lc.boot(); },
    onLoaded: function () {},
    onCompleted: function () {},
    openStore: function () {
      if (typeof ExitApi !== 'undefined' && typeof ExitApi.exit === 'function') {
        ExitApi.exit();
      }
    }
  };
})();`,
        allowedExternalUrls: ['https://tpc.googlesyndication.com/pagead/gadgets/html5/api/exitapi.js']
      };
    case 'mintegral':
      return {
        format: 'zip',
        zipName: slug + '_mintegral.zip',
        entryName: slug + '_mintegral.html',
        maxBytes: 5 * 1024 * 1024,
        headTags: '',
        bridgeJs: `(function () {
  var lcRef = null;
  window.gameStart = function () { if (lcRef) lcRef.setPaused(false); };
  window.gameClose = function () { if (lcRef) lcRef.setPaused(true); };
  window.AdBridge = {
    init: function (lc) { lcRef = lc; lc.boot(); },
    onLoaded: function () { if (typeof window.gameReady === 'function') window.gameReady(); },
    onCompleted: function () { if (typeof window.gameEnd === 'function') window.gameEnd(); },
    openStore: function () { if (typeof window.install === 'function') window.install(); }
  };
})();`,
        allowedExternalUrls: []
      };
    case 'tiktok_pangle':
      return {
        format: 'zip',
        zipName: slug + '_tiktok_pangle.zip',
        entryName: 'index.html',
        extraFiles: [{ name: 'config.json', data: JSON.stringify({ playable_orientation: 0 }, null, 2) }],
        maxBytes: 5 * 1024 * 1024,
        headTags: '',
        bridgeJs: `(function () {
  window.AdBridge = {
    init: function (lc) { lc.boot(); },
    onLoaded: function () {},
    onCompleted: function () {},
    openStore: function () {
      if (window.playableSDK && typeof window.playableSDK.openAppStore === 'function') {
        window.playableSDK.openAppStore();
      } else if (typeof window.openAppStore === 'function') {
        window.openAppStore();
      }
    }
  };
})();`,
        allowedExternalUrls: []
      };
    default:
      throw new Error('Unknown ad channel: ' + channel);
  }
}

const AD_CHANNELS = ['applovin', 'unity', 'meta', 'google_uac', 'mintegral', 'tiktok_pangle'];
module.exports = { getChannelConfig, AD_CHANNELS };
