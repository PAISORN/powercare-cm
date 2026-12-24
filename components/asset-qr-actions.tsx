"use client";

import { useState } from "react";
import { Download, ExternalLink, Printer } from "lucide-react";

export type AssetQrDetails = { code: string; assetClass: string; assetType: string; assetFamily: string; assetName: string };

export function buildAssetQrDetailRows(details: AssetQrDetails) {
  return [["รหัสเครื่องจักร", details.code], ["Asset Class", details.assetClass], ["Asset Type", details.assetType], ["Asset Family", details.assetFamily], ["ชื่อเครื่องจักร", details.assetName]] as const;
}

export function AssetQrActions({ image, url, code, details }: { image: string; url: string; code: string; details?: AssetQrDetails }) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(false);
  const labelDetails = details ?? { code, assetClass: "-", assetType: "-", assetFamily: "-", assetName: "-" };
  async function downloadQrLabel() {
    setDownloading(true);
    setDownloadError(false);
    try {
      const qrImage = await loadImage(image);
      const canvas = drawAssetQrLabel(qrImage, labelDetails);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("Unable to create QR label");
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = `${safeFileName(code)}-qr-label.png`;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch {
      setDownloadError(true);
    } finally {
      setDownloading(false);
    }
  }
  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      <a className="flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700" href={url} target="_blank" rel="noreferrer"><ExternalLink size={17} />เปิดหน้า Public</a>
      <button type="button" disabled={downloading} onClick={downloadQrLabel} className="flex min-h-11 items-center gap-2 rounded-xl border border-[var(--line)] px-4 text-sm font-bold hover:bg-[var(--soft)] disabled:cursor-wait disabled:opacity-60"><Download size={17} />{downloading ? "กำลังสร้างไฟล์..." : "ดาวน์โหลด QR"}</button>
      <button type="button" onClick={() => window.print()} className="flex min-h-11 items-center gap-2 rounded-xl border border-[var(--line)] px-4 text-sm font-bold hover:bg-[var(--soft)]"><Printer size={17} />พิมพ์</button>
      {downloadError ? <p className="w-full text-sm font-semibold text-red-700" role="alert">ดาวน์โหลดฉลาก QR ไม่สำเร็จ กรุณาลองใหม่</p> : null}
    </div>
  );
}

function drawAssetQrLabel(image: HTMLImageElement, details: AssetQrDetails) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available");

  const width = 1440;
  const left = 748;
  const right = 1390;
  const contentWidth = right - left;
  const columns = [248, 198, 196];
  const ink = "#142b27";
  const muted = "#426057";
  const border = "#d6e0db";
  const titleFont = "750 38px 'Segoe UI', Tahoma, sans-serif";
  const codeFont = "800 72px 'Cascadia Mono', Consolas, monospace";
  const valueFont = "700 28px 'Segoe UI', Tahoma, sans-serif";
  const smallFont = "650 25px 'Segoe UI', Tahoma, sans-serif";
  const [[codeLabel, code], ...rest] = buildAssetQrDetailRows(details);
  const [[classLabel, classValue], [typeLabel, typeValue], [familyLabel, familyValue], [, assetName]] = rest;
  context.font = codeFont;
  const codeLines = wrapLabelText(context, code, contentWidth);
  context.font = titleFont;
  const nameLines = wrapLabelText(context, assetName, contentWidth);
  context.font = valueFont;
  const fields = [[classLabel, classValue], [typeLabel, typeValue], [familyLabel, familyValue]].map(
    ([label, value], index) => ({ label, lines: wrapLabelText(context, value, columns[index] - 38) }),
  );
  const codeTop = 221;
  const nameTop = codeTop + codeLines.length * 78 + 25;
  const fieldTop = nameTop + nameLines.length * 47 + 42;
  const fieldBottom = fieldTop + 47 + Math.max(...fields.map((field) => field.lines.length)) * 36;
  const height = Math.max(760, fieldBottom + 140);
  canvas.width = width;
  canvas.height = height;

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.lineWidth = 3;
  context.strokeStyle = "#164638";
  context.beginPath();
  context.roundRect(2, 2, width - 4, height - 4, 28);
  context.stroke();
  context.strokeStyle = border;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(695, 40);
  context.lineTo(695, height - 40);
  context.moveTo(left, fieldTop - 26);
  context.lineTo(right, fieldTop - 26);
  context.stroke();

  const qrSize = 612;
  context.imageSmoothingEnabled = false;
  context.drawImage(image, 41, Math.floor((height - qrSize) / 2), qrSize, qrSize);
  context.imageSmoothingEnabled = true;
  context.textBaseline = "top";
  context.fillStyle = "#144a3a";
  context.font = "750 29px 'Segoe UI', Tahoma, sans-serif";
  context.fillText("PowerCare", left, 90);
  context.textAlign = "right";
  context.font = smallFont;
  context.fillStyle = muted;
  context.fillText("QR Code ประจำเครื่อง", right, 93);
  context.textAlign = "left";
  context.fillText(codeLabel, left, 183);
  context.fillStyle = ink;
  context.font = codeFont;
  codeLines.forEach((line, index) => context.fillText(line, left, codeTop + index * 78));
  context.font = titleFont;
  nameLines.forEach((line, index) => context.fillText(line, left, nameTop + index * 47));

  let fieldLeft = left;
  fields.forEach(({ label, lines }, index) => {
    const textLeft = fieldLeft + (index === 0 ? 0 : 22);
    if (index > 0) {
      context.beginPath();
      context.moveTo(fieldLeft, fieldTop);
      context.lineTo(fieldLeft, fieldBottom);
      context.stroke();
    }
    context.fillStyle = muted;
    context.font = smallFont;
    context.fillText(label, textLeft, fieldTop);
    context.fillStyle = ink;
    context.font = valueFont;
    lines.forEach((line, row) => context.fillText(line, textLeft, fieldTop + 45 + row * 36));
    fieldLeft += columns[index];
  });
  context.fillStyle = "#315b4f";
  context.font = smallFont;
  context.fillText("สแกนเพื่อดูข้อมูลเครื่องจักร", left, height - 100);
  return canvas;
}

function wrapLabelText(context: CanvasRenderingContext2D, value: string, maxWidth: number) {
  const text = value.trim() || "-";
  const words = new Intl.Segmenter("th", { granularity: "word" }).segment(text);
  const characters = new Intl.Segmenter("th", { granularity: "grapheme" });
  const lines: string[] = [];
  let line = "";
  for (const { segment } of words) {
    if (line && context.measureText(line + segment).width > maxWidth) {
      lines.push(line.trimEnd());
      line = "";
    }
    const word = line ? segment : segment.trimStart();
    if (context.measureText(word).width <= maxWidth) {
      line += word;
      continue;
    }
    for (const { segment: character } of characters.segment(word)) {
      if (line && context.measureText(line + character).width > maxWidth) {
        lines.push(line);
        line = "";
      }
      line += character;
    }
  }
  if (line.trim()) lines.push(line.trimEnd());
  return lines;
}

function loadImage(source: string) { return new Promise<HTMLImageElement>((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = () => reject(new Error("Unable to load QR image")); image.src = source; }); }
function safeFileName(value: string) { return value.replace(/[^a-z0-9_-]+/gi, "-").replace(/^-+|-+$/g, "") || "asset"; }
