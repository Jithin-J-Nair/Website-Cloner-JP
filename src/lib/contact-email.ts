export const CONTACT_EMAIL = "jithinnairjp@gmail.com";

/** A mail client must send the message; opening a draft does not submit it. */
export function contactMailto(subject: string, body: string): string {
  const params = new URLSearchParams({ subject, body });
  return `mailto:${CONTACT_EMAIL}?${params.toString().replace(/\+/g, "%20")}`;
}

export function newsletterMailto(email: string): string {
  return contactMailto("Newsletter subscription request", `Please add this email address to the newsletter: ${email}`);
}
