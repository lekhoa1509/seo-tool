const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { installedExecutable, updateMac, stopBackend } = require('../macUpdate');

const executable = '/Applications/SEO Tool.app/Contents/MacOS/SEO Tool';

function scenario(overrides = {}) {
  const events = [];
  return {
    events,
    options: {
      version: '1.2.3', file: '/Downloads/SEO Tool.pkg', attempts: 3,
      notify: status => events.push(status),
      install: async () => {},
      open: async file => { events.push(file); return ''; },
      inspect: async () => executable,
      wait: async () => {},
      restart: async path => events.push(path),
      ...overrides,
    },
  };
}

test('silent install verifies the new bundle and relaunches once', async () => {
  const { options, events } = scenario();
  await updateMac(options);
  assert.deepEqual(events, ['installing', 'verifying', 'restarting', executable]);
});

test('Installer fallback waits through old and partially copied bundles', async () => {
  let count = 0;
  const { options, events } = scenario({
    install: async () => { throw new Error('installer failed'); },
    inspect: async version => {
      assert.equal(version, '1.2.3');
      if (++count === 1) return null;
      if (count === 2) throw new Error('signature not ready');
      return executable;
    },
  });
  await updateMac(options);
  assert.deepEqual(events, ['installing', options.file, 'manual', 'restarting', executable]);
});

test('cancelled manual installation leaves the app running', async () => {
  const { events, options } = scenario({
    install: async () => { throw new Error('cancelled'); },
    inspect: async () => null,
  });
  await assert.rejects(updateMac(options), /1\.2\.3/);
  assert.deepEqual(events, ['installing', options.file, 'manual']);
});

test('only accept the expected version, app ID, and verified bundle', async () => {
  const plist = { CFBundleShortVersionString: '1.2.3', CFBundleIdentifier: 'vn.dcnet.seotool',
    CFBundleExecutable: 'SEO Tool' };
  let verified = false;
  const run = async (command, args) => {
    if (command === '/usr/bin/codesign') {
      verified = true;
      return;
    }
    return { stdout: plist[args[1].split(':')[1]] + '\n' };
  };
  assert.equal(await installedExecutable('1.2.4', run), null);
  assert.equal(verified, false);
  assert.equal(await installedExecutable('1.2.3', run), executable);
  assert.equal(verified, true);
  plist.CFBundleIdentifier = 'other';
  assert.equal(await installedExecutable('1.2.3', run), null);
});

test('wait until the backend exits before proceeding', async () => {
  const child = new EventEmitter();
  let exited = false;
  child.kill = () => setImmediate(() => { exited = true; child.emit('exit'); });
  await stopBackend(child);
  assert.ok(exited);
  assert.equal(child.listenerCount('exit'), 0);
});
