// Runs before install, dev, test and typecheck. It has no dependencies and sticks to old-style
// JavaScript so that an outdated Node version can still parse it and print the message below.
var minimum = [22, 13, 0];
var current = process.versions.node.split('.').map(Number);

function isOlder(version, than) {
  for (var i = 0; i < than.length; i += 1) {
    if (version[i] !== than[i]) {
      return version[i] < than[i];
    }
  }
  return false;
}

if (isOlder(current, minimum)) {
  console.error('');
  console.error('Sorrel CRM needs Node.js 22.13 or newer, but this is ' + process.version + '.');
  console.error('Install the current LTS release from https://nodejs.org and try again.');
  console.error('');
  process.exit(1);
}
