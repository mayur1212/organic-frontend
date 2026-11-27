export function WebsiteLogoImage({ image, alt }: { image: string; alt: string }) {
  // The image may be an upload or an administrator-configured external URL.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={image} className="website-logo-image" alt={alt} />;
}
