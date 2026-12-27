export const postalTrackingUrl = "https://www.indiapost.gov.in/#home-banner";

export function articleNumber(value: string) {
  return value.toUpperCase().match(/\b([A-Z]{2}\s?\d{9}\s?IN)\b/)?.[1].replaceAll(" ", "");
}
