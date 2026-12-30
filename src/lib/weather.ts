import { safeFetch } from "./ssrf";

const TZ_COORDS: Record<string, { lat: number; lon: number; city: string }> = {
  "America/Bahia": { lat: -12.97, lon: -38.5, city: "Salvador" },
  "America/Sao_Paulo": { lat: -23.55, lon: -46.63, city: "São Paulo" },
  "America/Fortaleza": { lat: -3.73, lon: -38.52, city: "Fortaleza" },
  "America/Recife": { lat: -8.05, lon: -34.9, city: "Recife" },
  "America/Manaus": { lat: -3.12, lon: -60.02, city: "Manaus" },
  "America/New_York": { lat: 40.71, lon: -74.0, city: "New York" },
  "Europe/Lisbon": { lat: 38.72, lon: -9.14, city: "Lisbon" },
  "Europe/London": { lat: 51.5, lon: -0.12, city: "London" },
};

export async function weatherLine(timezone: string, language: string): Promise<string | undefined> {
  const coords = TZ_COORDS[timezone] ?? TZ_COORDS["America/Bahia"];
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,weather_code&timezone=${encodeURIComponent(timezone)}`;
    const response = await safeFetch(url, { timeoutMs: 6000 });
    if (!response.ok) return undefined;
    const data = (await response.json()) as { current?: { temperature_2m?: number; weather_code?: number } };
    const temp = data.current?.temperature_2m;
    if (temp == null) return undefined;
    const label = language === "pt" ? "Tempo" : "Weather";
    return `${label} · ${coords.city} ${Math.round(temp)}°C`;
  } catch {
    return undefined;
  }
}
