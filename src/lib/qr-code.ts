import QRCode from "qrcode";

/**
 * Standards-Compliant ISO/IEC 18004 QR Code Generator
 * Uses Level H (Highest) Error Correction to ensure instantaneous scanning
 * even off computer monitors, phone screens, or printed flyers.
 */
export async function generateQRCodeSVG(text: string, size = 320): Promise<string> {
  try {
    return await QRCode.toString(text, {
      type: "svg",
      errorCorrectionLevel: "H",
      width: size,
      margin: 2,
      color: {
        dark: "#000000",
        light: "#FFFFFF",
      },
    });
  } catch (err) {
    console.error("Error generating QR code SVG:", err);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><text x="10" y="50" fill="red">QR Error</text></svg>`;
  }
}

export async function generateQRCodeDataURL(text: string, size = 320): Promise<string> {
  try {
    return await QRCode.toDataURL(text, {
      errorCorrectionLevel: "H",
      width: size,
      margin: 2,
      color: {
        dark: "#000000",
        light: "#FFFFFF",
      },
    });
  } catch (err) {
    console.error("Error generating QR code DataURL:", err);
    return "";
  }
}
