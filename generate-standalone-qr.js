const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');

const targetUrl = 'https://zlbca-2401-4900-8f6e-2f0a-6155-f22-9f98-57c2.free.pinggy.net/m';
const targetDir = 'C:\\Users\\admin1\\.gemini\\antigravity\\brain\\cbf9fd65-4515-4c11-9f54-08347e577216\\screenshots\\phase_attendance_qr';
const outputPath = path.join(targetDir, 'qr-code-scan-me.png');
const svgPath = path.join(targetDir, 'qr-code-scan-me.svg');

if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

async function run() {
  await QRCode.toFile(outputPath, targetUrl, {
    errorCorrectionLevel: 'H',
    width: 800,
    margin: 4,
    color: {
      dark: '#000000',
      light: '#FFFFFF'
    }
  });

  const svgString = await QRCode.toString(targetUrl, {
    type: 'svg',
    errorCorrectionLevel: 'H',
    margin: 4,
    color: {
      dark: '#000000',
      light: '#FFFFFF'
    }
  });
  fs.writeFileSync(svgPath, svgString, 'utf-8');

  console.log('Saved 800px PNG and SVG QR code successfully to:', outputPath);
}

run().catch(console.error);
