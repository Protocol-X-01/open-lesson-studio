// Independent expected text for Chromium review checks.
window.expectedReviewAudio = (key, lines) => {
  if (!key.startsWith('england-') && !key.startsWith('us-')) {
    lines = lines.map(line => line.replace(/(\d) (?=\d{3}\b)/g,'$1')
      .replaceAll('10^-','ten to the power minus ').replaceAll('10^','ten to the power ')
      .replaceAll('×','times').replaceAll('2^n','two to the power n').replaceAll('n^n','n to the power n')
      .replaceAll('KiB','kibibytes').replaceAll('MiB','mebibytes').replaceAll('TiB','tebibytes')
      .replaceAll('MB','megabytes').replaceAll('GB','gigabytes').replaceAll('TB','terabytes'));
  }
  return JSON.stringify(key.startsWith('england-ks3-computing/') ?
  lines.map(line => line.replace(/\b[01]{3,5}\b/g, digits =>
    digits.split('').map(n => ['zero','one'][n]).join(' '))) : lines);
};
void 0;
