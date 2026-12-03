"use client";

import { useState } from "react";

function safeImageUrl(value?: string | null) {
  if (!value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : "";
  } catch {
    return "";
  }
}

export default function EventBrandingPreview({
  name,
  logoUrl,
  bannerUrl,
  primary = "#C8FF00",
  secondary = "#090B08",
  compact = false,
}: {
  name: string;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  primary?: string | null;
  secondary?: string | null;
  compact?: boolean;
}) {
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const [failedBannerUrl, setFailedBannerUrl] = useState<string | null>(null);
  const logo = safeImageUrl(logoUrl);
  const banner = safeImageUrl(bannerUrl);
  const logoFailed = Boolean(logo && failedLogoUrl === logo);
  const bannerFailed = Boolean(banner && failedBannerUrl === banner);
  const initials = name.trim().split(/\\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase() || "E";

  return (
    <div
      className={compact ? "event-branding-preview compact" : "event-branding-preview"}
      style={{ backgroundColor: secondary || "#090B08", borderColor: primary || "#C8FF00" }}
    >
      {banner && !bannerFailed ? (
        <img className="event-branding-banner" src={banner} alt={name + " event banner"} onError={() => setFailedBannerUrl(banner)} />
      ) : (
        <div className="event-branding-banner-fallback" />
      )}
      <div className="event-branding-shade" />
      <div className="event-branding-identity">
        {logo && !logoFailed ? (
          <img className="event-branding-logo" src={logo} alt={name + " logo"} onError={() => setFailedLogoUrl(logo)} />
        ) : (
          <span className="event-branding-logo-fallback" aria-label={name + " logo placeholder"}>{initials}</span>
        )}
        <strong>{name || "Your event name"}</strong>
      </div>
    </div>
  );
}
