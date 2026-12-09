/**
 * Utility to convert an on-screen SVG QR code into a high-resolution
 * branded PNG image card suitable for sharing via WhatsApp, Telegram, etc.
 */

export async function generateQrImageCard({
  svgElement,
  upiId = "",
  merchantName = "EG Merchant",
  amount = "",
}) {
  if (typeof window === "undefined" || !svgElement) {
    throw new Error("SVG element not provided or window is unavailable");
  }

  // 1. Serialize SVG to image
  const svgData = new XMLSerializer().serializeToString(svgElement);
  const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
  const svgUrl = URL.createObjectURL(svgBlob);

  const qrImg = await new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = svgUrl;
  });

  URL.revokeObjectURL(svgUrl);

  // 2. Set up high-res canvas (720 x 980)
  const width = 720;
  const height = amount ? 980 : 920;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  // Fill outer background (subtle clean off-white / light slate)
  ctx.fillStyle = "#F8FAFC";
  ctx.fillRect(0, 0, width, height);

  // Main white card with rounded corners
  const cardX = 30;
  const cardY = 30;
  const cardW = width - 60;
  const cardH = height - 60;
  const cardRadius = 36;

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#E2E8F0";
  ctx.stroke();

  // Purple Top Banner inside the card
  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.clip();

  const bannerHeight = 150;
  const gradient = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + bannerHeight);
  gradient.addColorStop(0, "#3B1C56");
  gradient.addColorStop(1, "#5B21B6");
  ctx.fillStyle = gradient;
  ctx.fillRect(cardX, cardY, cardW, bannerHeight);

  // Header Subtitle: "EG MERCHANT"
  ctx.fillStyle = "#E9D5FF";
  ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("EG MERCHANT", width / 2, cardY + 50);

  // Header Title: Merchant Business Name
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 28px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  const displayMerchantName = merchantName.length > 28 ? `${merchantName.slice(0, 26)}...` : merchantName;
  ctx.fillText(displayMerchantName, width / 2, cardY + 95);

  ctx.restore();

  // QR Code Container Box
  const qrBoxSize = 400;
  const qrBoxX = (width - qrBoxSize) / 2;
  const qrBoxY = cardY + bannerHeight + 35;
  const qrBoxRadius = 24;

  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, qrBoxRadius);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#EDE9FE";
  ctx.stroke();

  // Draw the QR Code image centered inside box
  const qrPadding = 30;
  const qrDrawSize = qrBoxSize - qrPadding * 2;
  ctx.drawImage(qrImg, qrBoxX + qrPadding, qrBoxY + qrPadding, qrDrawSize, qrDrawSize);

  // Current Y tracker
  let currentY = qrBoxY + qrBoxSize + 42;

  // Payee UPI ID
  ctx.fillStyle = "#1E293B";
  ctx.font = "bold 22px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, monospace";
  ctx.textAlign = "center";
  ctx.fillText(upiId, width / 2, currentY);

  // Amount (if specified)
  if (amount && parseFloat(amount) > 0) {
    currentY += 46;
    ctx.fillStyle = "#5B21B6";
    ctx.font = "bold 32px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(`Amount: ₹${parseFloat(amount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, width / 2, currentY);
  }

  // Footer divider line
  currentY += 35;
  ctx.strokeStyle = "#F1F5F9";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cardX + 40, currentY);
  ctx.lineTo(cardX + cardW - 40, currentY);
  ctx.stroke();

  // Footer instructions
  currentY += 36;
  ctx.fillStyle = "#475569";
  ctx.font = "bold 17px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText("Scan & Pay using any UPI App", width / 2, currentY);

  currentY += 26;
  ctx.fillStyle = "#94A3B8";
  ctx.font = "500 14px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText("Google Pay • PhonePe • Paytm • BHIM • Cred", width / 2, currentY);

  // 3. Export to PNG Blob and File
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      const fileName = `EG-Merchant-QR-${upiId.replace(/[^a-zA-Z0-9]/g, "_")}.png`;
      const file = new File([blob], fileName, { type: "image/png" });
      const dataUrl = canvas.toDataURL("image/png");
      resolve({ file, blob, dataUrl, fileName });
    }, "image/png", 1.0);
  });
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}
