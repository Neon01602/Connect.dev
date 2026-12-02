"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";

type Detection = { rawValue: string };
type DetectorInstance = { detect: (source: HTMLVideoElement) => Promise<Detection[]> };
type DetectorConstructor = new (options?: { formats: string[] }) => DetectorInstance;

function extractEventCode(value: string) {
  try {
    const url = new URL(value);
    const code = url.searchParams.get("code") || url.pathname.match(/\/join\/([^/]+)/)?.[1];
    return code?.trim().toUpperCase() || null;
  } catch {
    const match = value.match(/^[A-Z0-9]+(?:-[A-Z0-9]+){1,3}$/i);
    return match ? match[0].toUpperCase() : null;
  }
}

export function EventQrGenerator({ eventCode }: { eventCode: string }) {
  const [image, setImage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setImage("");
    setError("");
    if (!eventCode.trim()) return;
    const payload = new URL("/dashboard", window.location.origin);
    payload.searchParams.set("join", eventCode.trim().toUpperCase());
    QRCode.toDataURL(payload.toString(), { width: 320, margin: 2, errorCorrectionLevel: "M" })
      .then(value => { if (!cancelled) setImage(value); })
      .catch(() => { if (!cancelled) setError("Could not generate the QR code. Please try again."); });
    return () => { cancelled = true; };
  }, [eventCode]);

  if (!eventCode.trim()) return <p className="section-note">Enter an event code to generate its QR code.</p>;
  return <div className="qr-generator">
    {error && <p role="alert">{error}</p>}
    {image && <img src={image} alt={"Connect.dev event QR code for " + eventCode} width={240} height={240}/>}
    <strong>{eventCode.toUpperCase()}</strong>
    {image && <div className="toolbar-actions">
      <a className="btn btn-primary" href={image} download={"connectdev-" + eventCode.toLowerCase() + ".png"}>Download QR PNG</a>
      <button className="btn btn-outline" type="button" onClick={() => navigator.clipboard.writeText(eventCode.toUpperCase())}>Copy event code</button>
    </div>}
  </div>;
}

export function EventQrScanner({ onDetected, onClose }: { onDetected: (code: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [message, setMessage] = useState("Starting camera…");
  const [unsupported, setUnsupported] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: number | undefined;
    let stopped = false;
    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setUnsupported(true);
        setMessage("Camera scanning is not supported in this browser. Enter the event code instead.");
        return;
      }
      const Detector = (window as unknown as { BarcodeDetector?: DetectorConstructor }).BarcodeDetector;
      if (!Detector) {
        setUnsupported(true);
        setMessage("This browser does not support QR detection. Enter the event code instead.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        if (stopped) { stream.getTracks().forEach(track => track.stop()); return; }
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        const detector = new Detector({ formats: ["qr_code"] });
        setMessage("Point your camera at a Connect.dev event QR code.");
        timer = window.setInterval(async () => {
          if (stopped || !videoRef.current) return;
          try {
            const results = await detector.detect(videoRef.current);
            const code = results.map(item => extractEventCode(item.rawValue)).find(Boolean);
            if (code) {
              stopped = true;
              if (timer) window.clearInterval(timer);
              onDetectedRef.current(code);
            } else if (results.length) {
              setMessage("This QR code is not a Connect.dev event code. Keep scanning or enter the code manually.");
            }
          } catch { /* Wait for the next camera frame. */ }
        }, 350);
      } catch {
        setUnsupported(true);
        setMessage("Camera access is needed to scan. Allow camera permission or enter the event code.");
      }
    };
    void start();
    return () => {
      stopped = true;
      if (timer) window.clearInterval(timer);
      stream?.getTracks().forEach(track => track.stop());
    };
  }, []);

  return <div className="qr-scanner">
    {!unsupported && <video ref={videoRef} muted playsInline aria-label="QR code camera viewfinder"/>}
    <p role="status">{message}</p>
    <button type="button" className="btn btn-outline" onClick={onClose}>Close scanner</button>
  </div>;
}
