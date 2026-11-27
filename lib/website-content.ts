export const websiteSections = [
  { id: "announcement", name: "Announcement Bar" },
  { id: "main", name: "Main Banner" },
  { id: "side", name: "Side Banner" },
] as const;

export type WebsiteSection = (typeof websiteSections)[number]["id"];

export type WebsiteEntry = {
  id: string;
  section: WebsiteSection;
  title: string;
  subtitle: string;
  description: string;
  desktopImage: string;
  mobileImage: string;
  buttonText: string;
  redirectUrl: string;
  backgroundColor: string;
  textColor: string;
  displayOrder: number;
  active: boolean;
};

export const art = (index: number) => "/store/tile-" + index + ".jpg";

export function newWebsiteEntry(section: WebsiteSection, displayOrder: number): WebsiteEntry {
  const backgrounds = { announcement: "#f7e8c6", main: "#f7a45f", side: "#fff3df" };
  return {
    id: "", section, title: "", subtitle: "", description: "", desktopImage: "", mobileImage: "",
    buttonText: "", redirectUrl: "", backgroundColor: backgrounds[section],
    textColor: section === "announcement" ? "#54381e" : "#17352e",
    displayOrder, active: true,
  };
}

export function entriesForSection(entries: WebsiteEntry[], section: WebsiteSection) {
  return entries.filter((entry) => entry.section === section).sort((a, b) => a.displayOrder - b.displayOrder);
}
