const fs = require('fs');
const html = fs.readFileSync('bible.html', 'utf8');
const menu = fs.readFileSync('js/menu.js', 'utf8');

if (html.includes('bible-textual-integrity-note') ||
    html.includes('یادداشت امانت‌داری متن') ||
    html.includes('Textual-integrity note:')) {
  throw new Error('Editorial integrity note must not be displayed inside the Bible reader.');
}

// The Bible page loads menu.js, which owns the shared, deferred site-wide scripts.
if (!html.includes('js/menu.js')) {
  throw new Error('The Bible reader must load the shared menu/bootstrap script.');
}

const logoLoader = menu.indexOf("loadScript('js/logo_data.js'");
const bibleShareLoader = menu.indexOf("loadScript('js/bible-share.js");
if (logoLoader < 0 || bibleShareLoader < 0 || logoLoader > bibleShareLoader) {
  throw new Error('The profile-logo assembler must be scheduled before Bible sharing.');
}

// Share-photo is intentionally not loaded globally because it slowed page startup.
// Do not require it in bible.html or couple its optional image workflow to text sharing.

console.log('Bible reader note removal and profile-logo bootstrap checks passed.');
