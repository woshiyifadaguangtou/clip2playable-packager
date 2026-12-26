/**
 * Static compliance auditor for 6 major mobile playable ad networks.
 */
const { getChannelConfig, AD_CHANNELS } = require('./bridges');

function auditHtmlForChannel(channel, html, packageBytes, extraOpts = {}) {
  const cfg = getChannelConfig(channel, extraOpts);
  const issues = [];

  if (packageBytes > cfg.maxBytes) {
    issues.push(`Size ${(packageBytes / 1024 / 1024).toFixed(2)} MB exceeds ${(cfg.maxBytes / 1024 / 1024).toFixed(1)} MB cap`);
  }

  // Inline JS syntax validation
  const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
  for (let i = 0; i < scripts.length; i++) {
    const code = scripts[i][1].trim();
    if (!code) continue;
    try { new Function(code); }
    catch (err) { issues.push(`Inline script #${i + 1} syntax error: ${err.message}`); }
  }

  // External HTTP(S) URLs
  const urls = [...new Set(html.match(/https?:\/\/[^\s"'<>)]+/g) || [])];
  for (const u of urls) {
    if (channel === 'unity') {
      if (!/apps\.apple\.com|play\.google\.com|itunes\.apple\.com/i.test(u)) {
        issues.push(`Unexpected external URL: ${u}`);
      }
    } else if (!cfg.allowedExternalUrls.includes(u)) {
      issues.push(`Unauthorized external URL: ${u}`);
    }
  }

  if (/\bwindow\.open\s*\(/.test(html)) {
    issues.push('Forbidden window.open() call found');
  }
  if (/\bfetch\s*\(|new\s+XMLHttpRequest\s*\(/i.test(html)) {
    issues.push('Network request (fetch/XHR) detected');
  }

  if (channel !== 'mintegral' && /\b(gameReady|gameEnd)\s*\(|window\.install\s*\(/.test(html)) {
    issues.push('Mintegral lifecycle calls left in non-Mintegral build');
  }
  if (channel === 'applovin') {
    if (!/\bmraid\.open\s*\(\s*\)/.test(html)) issues.push('AppLovin should call mraid.open() with no argument');
  }
  if (channel === 'unity' && !/\bmraid\.open\s*\(/.test(html)) {
    issues.push('Missing mraid.open() for Unity Ads');
  }
  if (channel === 'meta') {
    if (!/FbPlayableAd\s*\.\s*onCTAClick\s*\(/.test(html)) issues.push('Missing FbPlayableAd.onCTAClick()');
    if (/\bmraid\b|ExitApi/.test(html)) issues.push('Meta build contains mraid/ExitApi bleed');
  }
  if (channel === 'google_uac') {
    if (!/ExitApi\s*\.\s*exit\s*\(/.test(html)) issues.push('Missing ExitApi.exit()');
    if (!html.includes('exitapi.js')) issues.push('Missing Google exitapi.js script');
    if (!/<meta[^>]+name=["']ad\.size["']/i.test(html)) issues.push('Missing <meta name="ad.size">');
    if (/\bmraid\b|FbPlayableAd/.test(html)) issues.push('Google UAC build contains mraid/Meta bleed');
  }
  if (channel === 'mintegral') {
    if (!html.includes('window.gameStart') || !html.includes('window.gameClose') || !html.includes('window.install')) {
      issues.push('Missing Mintegral gameStart / gameClose / window.install hooks');
    }
    if (/\bmraid\b|FbPlayableAd|ExitApi/.test(html)) issues.push('Mintegral build contains cross-network bleed');
  }
  if (channel === 'tiktok_pangle') {
    if (!/\bopenAppStore\s*\(/.test(html)) issues.push('Missing openAppStore() CTA hook');
    if (/\bmraid\b|FbPlayableAd|ExitApi/.test(html)) issues.push('TikTok build contains cross-network bleed');
  }

  return issues;
}

module.exports = { auditHtmlForChannel, AD_CHANNELS };
