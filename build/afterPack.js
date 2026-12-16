// Imposta icona e metadati dell'exe senza Wine (necessario solo se si compila da Linux/Mac).
// Su Windows non dà fastidio: sovrascrive con gli stessi valori.
const fs = require('fs');
const path = require('path');

exports.default = async function afterPack(ctx) {
  // macOS: firma ad-hoc (senza Apple Developer ID), indispensabile su Apple Silicon.
  // Se si compila su un Mac usa codesign; da Linux usare rcodesign (vedi README).
  if (ctx.electronPlatformName === 'darwin') {
    // Build universale: le due app intermedie (x64/arm64 "-temp") NON vanno firmate,
    // altrimenti l'unione fallisce. Si firma l'app universale finale (vedi workflow).
    if (/-temp$/.test(ctx.appOutDir)) return;
    if (process.platform === 'darwin') {
      const app = path.join(ctx.appOutDir, `${ctx.packager.appInfo.productFilename}.app`);
      require('child_process').execFileSync('codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' });
      console.log('  • afterPack: firma ad-hoc applicata a', path.basename(app));
    }
    return;
  }
  if (ctx.electronPlatformName !== 'win32') return;
  const ResEdit = await import('resedit');
  const info = ctx.packager.appInfo;
  const exePath = path.join(ctx.appOutDir, `${info.productFilename}.exe`);
  const iconPath = path.join(ctx.packager.info.projectDir, 'build', 'icon.ico');

  const exe = ResEdit.NtExecutable.from(fs.readFileSync(exePath), { ignoreCert: true });
  const res = ResEdit.NtExecutableResource.from(exe);

  // Icona
  const iconFile = ResEdit.Data.IconFile.from(fs.readFileSync(iconPath));
  const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
  const groupId = groups.length ? groups[0].id : 1;
  const lang = groups.length ? groups[0].lang : 1033;
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(
    res.entries, groupId, lang, iconFile.icons.map(i => i.data)
  );

  // Metadati versione (Proprietà > Dettagli)
  const vi = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0];
  const v = info.version.split('.').map(Number);
  while (v.length < 4) v.push(0);
  vi.setFileVersion(...v);
  vi.setProductVersion(...v);
  const l = { lang: 1033, codepage: 1200 };
  vi.setStringValues(l, {
    FileDescription: info.productName,
    ProductName: info.productName,
    CompanyName: info.companyName || 'Nicola',
    LegalCopyright: info.copyright,
    OriginalFilename: `${info.productFilename}.exe`,
    InternalName: info.productFilename,
    FileVersion: info.version,
    ProductVersion: info.version
  });
  vi.outputToResourceEntries(res.entries);

  res.outputResource(exe);
  fs.writeFileSync(exePath, Buffer.from(exe.generate()));
  console.log('  • afterPack: icona e metadati applicati a', path.basename(exePath));
};
