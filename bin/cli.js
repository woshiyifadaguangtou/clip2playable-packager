#!/usr/bin/env node
/**
 * clip2playable-packager CLI
 * Commands:
 *   clip2playable-packager audit <file.html> [--channel applovin|meta|google_uac|unity|mintegral|tiktok_pangle]
 *   clip2playable-packager pack <template.html> --out <dir> [--slug my_ad] [--ios <url>] [--android <url>]
 */
const fs = require('fs');
const path = require('path');
const { createZip } = require('../lib/zip');
const { getChannelConfig, AD_CHANNELS } = require('../lib/bridges');
const { auditHtmlForChannel } = require('../lib/auditor');

function parseFlags(argv) {
  const args = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const key = argv[i].slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
      flags[key] = val;
    } else {
      args.push(argv[i]);
    }
  }
  return { args, flags };
}

function printHelp() {
  console.log(`
clip2playable-packager v1.0.0 — Zero-dependency 6-network HTML5 Playable Ad CLI
Web validator: https://clip2playable.com/validator.html

Usage:
  clip2playable-packager audit <file.html> [--channel <network>]
  clip2playable-packager pack <template.html> --out <dir> [--slug playable] [--ios <url>] [--android <url>]

Template placeholders for 'pack':
  __CHANNEL_HEAD_TAGS__   Injected inside <head> (e.g. Google UAC ad.size + exitapi.js)
  __CHANNEL_BRIDGE_JS__   Injected inside <script> (exposes window.AdBridge.init/onLoaded/onCompleted/openStore)

Supported channels: ${AD_CHANNELS.join(', ')}
`);
}

function runAudit(filePath, flags) {
  if (!filePath || !fs.existsSync(filePath)) {
    console.error('Error: HTML file not found:', filePath);
    process.exit(1);
  }
  const html = fs.readFileSync(filePath, 'utf8');
  const bytes = Buffer.byteLength(html, 'utf8');
  const targets = flags.channel ? [flags.channel] : AD_CHANNELS;

  console.log(`\nAuditing ${path.basename(filePath)} (${(bytes / 1024).toFixed(1)} KB)\n`);
  let anyPass = false;
  let singleFailed = false;

  for (const ch of targets) {
    const issues = auditHtmlForChannel(ch, html, bytes);
    const status = issues.length === 0 ? 'PASS' : 'FAIL';
    if (issues.length === 0) anyPass = true;
    else if (flags.channel) singleFailed = true;
    console.log(`  [${status}] ${ch.padEnd(14)} (${issues.length} issue${issues.length === 1 ? '' : 's'})`);
    for (const issue of issues) console.log(`         - ${issue}`);
  }
  console.log('\nInteractive browser preview & ZIP tester: https://clip2playable.com/validator.html\n');
  if (singleFailed || (!flags.channel && !anyPass)) process.exit(1);
}

function runPack(tplPath, flags) {
  if (!tplPath || !fs.existsSync(tplPath)) {
    console.error('Error: Template HTML file not found:', tplPath);
    process.exit(1);
  }
  const outRoot = path.resolve(flags.out || './dist_playable');
  const opts = {
    slug: flags.slug || path.basename(tplPath, path.extname(tplPath)),
    storeIos: flags.ios || 'https://apps.apple.com/app/id000000000',
    storeAndroid: flags.android || 'https://play.google.com/store/apps/details?id=com.example.game'
  };

  const tpl = fs.readFileSync(tplPath, 'utf8');
  fs.mkdirSync(outRoot, { recursive: true });
  let failed = 0;

  console.log(`\nCompiling ${path.basename(tplPath)} -> ${outRoot}\n`);
  for (const ch of AD_CHANNELS) {
    const cfg = getChannelConfig(ch, opts);
    let html = tpl;
    if (html.includes('__CHANNEL_HEAD_TAGS__')) {
      html = html.replace('__CHANNEL_HEAD_TAGS__', () => cfg.headTags);
    } else if (cfg.headTags) {
      html = html.replace(/<\/head>/i, () => cfg.headTags + '\n</head>');
    }
    if (html.includes('__CHANNEL_BRIDGE_JS__')) {
      html = html.replace('__CHANNEL_BRIDGE_JS__', () => cfg.bridgeJs);
    } else {
      html = html.replace(/<\/head>/i, () => `<script>\n${cfg.bridgeJs}\n</script>\n</head>`);
    }

    const chDir = path.join(outRoot, ch);
    fs.mkdirSync(chDir, { recursive: true });

    const htmlName = cfg.format === 'single_html' ? cfg.fileName : cfg.entryName;
    fs.writeFileSync(path.join(chDir, htmlName), html, 'utf8');

    const zipFiles = [{ name: htmlName, data: html }];
    if (cfg.extraFiles) zipFiles.push(...cfg.extraFiles);
    const zipBuf = createZip(zipFiles);
    const zipName = cfg.zipName || `${opts.slug}_${ch}.zip`;
    fs.writeFileSync(path.join(chDir, zipName), zipBuf);

    const checkBytes = cfg.format === 'single_html' ? Buffer.byteLength(html, 'utf8') : zipBuf.length;
    const issues = auditHtmlForChannel(ch, html, checkBytes, opts);
    if (issues.length) failed++;

    console.log(`  [${issues.length ? 'FAIL' : 'PASS'}] ${ch.padEnd(14)} | HTML ${(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1).padStart(6)} KB | ZIP ${(zipBuf.length / 1024).toFixed(1).padStart(6)} KB`);
    for (const issue of issues) console.log(`         - ${issue}`);
  }
  console.log('');
  if (failed) process.exit(1);
}

const { args, flags } = parseFlags(process.argv.slice(2));
const cmd = args[0];
if (cmd === 'audit') runAudit(args[1], flags);
else if (cmd === 'pack') runPack(args[1], flags);
else printHelp();
