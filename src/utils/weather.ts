import { WeatherCityKey } from '../types/shop';

export interface CityInfo {
  key: WeatherCityKey;
  nameBn: string;
  lat: number;
  lon: number;
}

export const BD_CITIES: Record<WeatherCityKey, CityInfo> = {
  dhaka: { key: 'dhaka', nameBn: 'ঢাকা', lat: 23.8103, lon: 90.4125 },
  chattogram: { key: 'chattogram', nameBn: 'চট্টগ্রাম', lat: 22.3569, lon: 91.7832 },
  sylhet: { key: 'sylhet', nameBn: 'সিলেট', lat: 24.8949, lon: 91.8687 },
  rajshahi: { key: 'rajshahi', nameBn: 'রাজশাহী', lat: 24.3745, lon: 88.6042 },
  khulna: { key: 'khulna', nameBn: 'খুলনা', lat: 22.8456, lon: 89.5403 },
  barishal: { key: 'barishal', nameBn: 'বরিশাল', lat: 22.701, lon: 90.3535 },
  rangpur: { key: 'rangpur', nameBn: 'রংপুর', lat: 25.7439, lon: 89.2752 },
  mymensingh: { key: 'mymensingh', nameBn: 'ময়মনসিংহ', lat: 24.7471, lon: 90.4203 },
};

export interface WeatherData {
  cityBn: string;
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  conditionBn: string;
  isDay: boolean;
  updatedAt: string;
}

export function getWeatherConditionBn(code: number): string {
  if (code === 0) return 'পরিষ্কার আকাশ';
  if (code === 1 || code === 2) return 'আংশিক মেঘলা';
  if (code === 3) return 'মেঘলা আকাশ';
  if (code === 45 || code === 48) return 'হালকা কুয়াশা';
  if (code >= 51 && code <= 57) return 'গুঁড়ি গুঁড়ি বৃষ্টি';
  if (code >= 61 && code <= 67) return 'বৃষ্টিপাত';
  if (code >= 71 && code <= 77) return 'তুষারপাত';
  if (code >= 80 && code <= 82) return 'হালকা থেকে মাঝারি বৃষ্টি';
  if (code >= 95) return 'বজ্রসহ বৃষ্টি';
  return 'স্বাভাবিক আবহাওয়া';
}

export async function fetchCityWeather(cityKey: WeatherCityKey): Promise<WeatherData> {
  const city = BD_CITIES[cityKey] || BD_CITIES.dhaka;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&timezone=Asia%2FDhaka`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('Weather fetch failed');
  }
  const data = await res.json();
  const current = data.current;

  return {
    cityBn: city.nameBn,
    temperature: Math.round(current.temperature_2m),
    feelsLike: Math.round(current.apparent_temperature),
    humidity: Math.round(current.relative_humidity_2m),
    windSpeed: Math.round(current.wind_speed_10m),
    weatherCode: current.weather_code,
    conditionBn: getWeatherConditionBn(current.weather_code),
    isDay: current.is_day === 1,
    updatedAt: new Date().toISOString(),
  };
}
