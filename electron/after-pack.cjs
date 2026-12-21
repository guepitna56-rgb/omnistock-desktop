const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');

function findRcedit() {
  const localAppData = process.env.LOCALAPPDATA || '';
  const cacheRoot = path.join(localAppData, 'electron-builder', 'Cache', 'winCodeSign');
  if (!fs.existsSync(cacheRoot)) return null;

  for (const entry of fs.readdirSync(cacheRoot)) {
    const candidate = path.join(cacheRoot, entry, 'rcedit-x64.exe');
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return;

  const iconPath = path.join(context.packager.projectDir, 'electron', 'icon.ico');
  const exePath = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.exe`);
  if (!fs.existsSync(iconPath) || !fs.existsSync(exePath)) return;

  const rcedit = findRcedit();
  if (!rcedit) {
    console.log('[afterPack] rcedit-x64.exe não encontrado no cache; pulando stamp manual.');
    return;
  }

  console.log('[afterPack] Aplicando ícone OmniStock em:', exePath);
  execFileSync(rcedit, [
    exePath,
    '--set-icon', iconPath,
    '--set-version-string', 'ProductName', 'OmniStock Desktop',
    '--set-version-string', 'FileDescription', 'OmniStock Desktop — Gestão de Estoque e Armazém',
    '--set-version-string', 'CompanyName', 'OmniStock',
  ], { stdio: 'inherit' });
};
