/** wa.me link for an E.164 number ("+919876543210") with a pre-filled message. */
export function whatsappHref(e164: string, text: string): string {
  return `https://wa.me/${e164.replace(/^\+/, "")}?text=${encodeURIComponent(text)}`;
}

/**
 * Opens an external link (WhatsApp, phone) after an async step. A new tab when the
 * browser allows it, otherwise this tab, so a blocked pop-up never loses the action.
 */
export function openExternal(href: string) {
  if (href.startsWith("tel:")) {
    window.location.href = href;
    return;
  }
  const tab = window.open(href, "_blank");
  if (tab) tab.opener = null;
  else window.location.href = href;
}
