/**
 * Front-page copy lives in src/content/site.json so the admin can edit it.
 * TODO: the contact email in that file is a placeholder and does not receive mail.
 */
import site from "../content/site.json";

export const studio = {
  ...site.brand,
  services: site.services,
  featured: site.featured,
};

export const siteContent = site;
