const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { setTimeout: sleep } = require('node:timers/promises');
const { posix: path } = require('node:path');

const run = promisify(execFile);
const bundle = '/Applications/SEO Tool.app';
const plist = path.join(bundle, 'Contents/Info.plist');

async function installPkg(pkgPath) {
  // Pass the file name as an argument, never as AppleScript source.
  const script = [
    'on run argv',
    'set pkgFile to item 1 of argv',
    'do shell script "/usr/sbin/installer -pkg " & quoted form of pkgFile & " -target /" with administrator privileges',
    'end run',
  ].join('\n');
  await run('/usr/bin/osascript', ['-e', script, pkgPath]);
}

async function installedExecutable(version, execute = run) {
  const read = async key => {
    const { stdout } = await execute('/usr/libexec/PlistBuddy', ['-c', 'Print :' + key, plist]);
    return stdout.trim();
  };
  if (await read('CFBundleShortVersionString') !== version) return null;
  if (await read('CFBundleIdentifier') !== 'vn.dcnet.seotool') return null;
  const name = await read('CFBundleExecutable');
  if (!name || name === '.' || name === '..' || name.includes('/')) return null;
  // The plist can appear before Installer finishes replacing the bundle.
  await execute('/usr/bin/codesign', ['--verify', '--deep', '--strict', bundle]);
  return path.join(bundle, 'Contents/MacOS', name);
}

async function updateMac({ file, version, notify, open, restart,
  install = installPkg, inspect = installedExecutable, wait = sleep, attempts = 600 }) {
  notify('installing');
  try {
    await install(file);
    notify('verifying');
  } catch {
    const error = await open(file);
    if (error) throw new Error(error);
    notify('manual');
  }

  for (let i = 0; i < attempts; i++) {
    let executable;
    try {
      executable = await inspect(version);
    } catch {
      // A missing plist or incomplete signature is transient during installation.
    }
    if (executable) {
      notify('restarting');
      await restart(executable);
      return;
    }
    await wait(2000);
  }
  throw new Error('Chưa xác nhận được bản ' + version + ' trong Applications. Ứng dụng hiện tại vẫn mở.');
}

async function stopBackend(child) {
  if (!child || child.exitCode != null || child.signalCode != null) return;
  await new Promise((resolve, reject) => {
    const finish = () => {
      clearTimeout(timer);
      child.off('exit', finish);
      resolve();
    };
    const timer = setTimeout(() => {
      child.off('exit', finish);
      reject(new Error('Không thể dừng dịch vụ cũ. Hãy thoát và mở lại SEO Tool.'));
    }, 10000);
    child.once('exit', finish);
    child.kill();
  });
}

module.exports = { updateMac, installedExecutable, stopBackend };
