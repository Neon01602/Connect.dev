"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import Image from "next/image";
import { BrowserQRCodeReader } from "@zxing/browser";

function extractEventCode(value: string) {
  try {
    const url = new URL(value);
    const code = url.searchParams.get("code") || url.searchParams.get("join") || url.pathname.match(/\/join\/([^/]+)/)?.[1];
    return code?.trim().toUpperCase() || null;
  } catch {
    const match = value.match(/^[A-Z0-9]+(?:-[A-Z0-9]+){1,3}$/i);
    return match ? match[0].toUpperCase() : null;
  }
}

export function EventQrGenerator({ eventCode }: { eventCode: string }) {
  const [image, setImage] = useState("");
  const [error, setError] = useState("");
  const [fullScreen, setFullScreen] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const [generating, setGenerating] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setImage("");
    setError("");
    setGenerating(true);
    if (!eventCode.trim()) { setGenerating(false); return; }
    const payload = new URL("/dashboard", window.location.origin);
    payload.searchParams.set("join", eventCode.trim().toUpperCase());
    QRCode.toDataURL(payload.toString(), { width: 320, margin: 2, errorCorrectionLevel: "M" })
      .then(value => { if (!cancelled) setImage(value); })
      .catch(() => { if (!cancelled) setError("Could not generate the QR code. Please try again."); })
      .finally(() => { if (!cancelled) setGenerating(false); });
    return () => { cancelled = true; };
  }, [eventCode]);

  if (!eventCode.trim()) return <p className="section-note">Enter an event code to generate its QR code.</p>;
  return <div className="qr-generator">
    {generating && <p className="section-note" role="status"><span className="loading-spinner" aria-hidden="true"/> Generating QR code…</p>}
    {error && <p role="alert">{error}</p>}
    {image && <Image src={image} alt={"Connect.dev event QR code for " + eventCode} width={240} height={240} unoptimized/>}
    <strong>{eventCode.toUpperCase()}</strong>
    {image && <div className="toolbar-actions">
      <a className="btn btn-primary" href={image} download={"connectdev-" + eventCode.toLowerCase() + ".png"}>Download QR PNG</a>
      <button className="btn btn-outline" type="button" onClick={() => { void navigator.clipboard.writeText(eventCode.toUpperCase()).then(()=>setShareMessage("Event code copied.")); }}>Copy event code</button>
      <button className="btn btn-outline" type="button" onClick={() => setFullScreen(true)}>Display full screen</button>
      <button className="btn btn-outline" type="button" onClick={() => window.print()}>Print poster / Save PDF</button>
      <button className="btn btn-outline" type="button" onClick={async () => { const joinUrl=new URL("/dashboard",window.location.origin);joinUrl.searchParams.set("join",eventCode.toUpperCase());try{if(navigator.share)await navigator.share({title:"Join my Connect.dev event",text:"Use event code "+eventCode.toUpperCase(),url:joinUrl.toString()});else{await navigator.clipboard.writeText(joinUrl.toString());setShareMessage("Join link copied.");}}catch{} }}>Share event</button>
    </div>}
    {shareMessage&&<p className="section-note" role="status">{shareMessage}</p>}
    {image&&<div className="qr-print-sheet"><h1>{eventCode.toUpperCase()}</h1><p>Scan this QR code to join the event on Connect.dev</p><Image src={image} alt="Event QR code" width={420} height={420} unoptimized/><p>Or enter event code: <strong>{eventCode.toUpperCase()}</strong></p></div>}
    {fullScreen&&<div className="qr-fullscreen" role="dialog" aria-modal="true" aria-label="Full screen event QR code"><button className="btn btn-outline" type="button" onClick={()=>setFullScreen(false)}>Close</button><Image src={image} alt={"Connect.dev event QR code for "+eventCode} width={560} height={560} unoptimized/><h2>{eventCode.toUpperCase()}</h2><p>Scan to join this event</p></div>}
  </div>;
}

export function EventQrScanner({ onDetected, onClose }: { onDetected: (code: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onDetectedRef = useRef(onDetected);
  const stopCameraRef = useRef<() => void>(() => {});
  onDetectedRef.current = onDetected;
  const [message, setMessage] = useState("Starting camera…");
  const [unsupported, setUnsupported] = useState(false);

  useEffect(() => {
    let controls: { stop: () => void } | undefined;
    let stopped = false;
    const stopCamera = () => {
      stopped = true;
      controls?.stop();
      const stream = videoRef.current?.srcObject as MediaStream | null;
      stream?.getTracks().forEach(track => track.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
    };
    stopCameraRef.current = stopCamera;
    const startScanner = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setUnsupported(true);
        setMessage("Camera scanning is not supported in this browser. Enter the event code instead.");
        return;
      }
      try {
        const video = videoRef.current;
        if (!video) return;
        const reader = new BrowserQRCodeReader();
        controls = await reader.decodeFromVideoDevice(undefined, video, result => {
          if (stopped || !result) return;
          const code = extractEventCode(result.getText());
          if (code) {
            stopCamera();
            onDetectedRef.current(code);
          } else {
            setMessage("This QR code is not a Connect.dev event code. Keep scanning or enter the code manually.");
          }
        });
        if (!stopped) setMessage("Point your camera at a Connect.dev event QR code.");
        else stopCamera();
      } catch {
        setUnsupported(true);
        setMessage("Camera access is needed to scan. Allow camera permission or enter the event code.");
      }
    };
    void startScanner();
    return () => {
      stopCamera();
      stopCameraRef.current = () => {};
    };
  }, []);

  return <div className="qr-scanner">
    {!unsupported && <video ref={videoRef} muted playsInline aria-label="QR code camera viewfinder"/>}
    <p role="status">{message==="Starting camera…"&&<span className="loading-spinner" aria-hidden="true"/>}{message}</p>
    <button type="button" className="btn btn-outline" onClick={() => { stopCameraRef.current(); onClose(); }}>Close scanner</button>
  </div>;
}
