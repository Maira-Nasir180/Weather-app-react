import React, { useState } from "react";
import {
  Search,
  MapPin,
  Loader2,
  CloudOff,
  Wind,
  Sun,
  Moon,
  CloudSun,
  Cloud,
  CloudFog,
  CloudDrizzle,
  CloudRain,
  CloudSnow,
  CloudLightning,
} from "lucide-react";

// ============================================================
// WEATHER THEMES
// Each Open-Meteo weather code maps to a label, an icon, and a
// gradient. Keeping this as one lookup table makes it easy to
// read and easy to extend later.
// ============================================================
const WEATHER_THEMES = {
  clear: {
    label: "Clear Sky",
    gradient: ["#F6C453", "#3E8EDE"],
  },
  cloudy: {
    label: "Cloudy",
    gradient: ["#B8C4D0", "#6E7F91"],
  },
  fog: {
    label: "Foggy",
    gradient: ["#C9CED6", "#8A94A3"],
  },
  drizzle: {
    label: "Light Rain",
    gradient: ["#7FA7C9", "#3E5C7A"],
  },
  rain: {
    label: "Rainy",
    gradient: ["#57708C", "#2B3A4A"],
  },
  snow: {
    label: "Snowy",
    gradient: ["#DCE8F0", "#A9C0D6"],
  },
  storm: {
    label: "Thunderstorm",
    gradient: ["#3A3F58", "#1B1E2E"],
  },
  default: {
    label: "Ready when you are",
    gradient: ["#6C7CE0", "#3B4BA6"],
  },
};

// Converts an Open-Meteo weather code into one of the theme keys above.
function getThemeKey(code) {
  if (code === 0 || code === 1) return "clear";
  if (code === 2 || code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 57) return "drizzle";
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if (code >= 71 && code <= 86 && code !== 80 && code !== 81 && code !== 82) return "snow";
  if (code >= 95) return "storm";
  return "default";
}

// Picks the right icon component for a theme (and swaps sun/moon by time of day).
function getWeatherIcon(themeKey, isDay) {
  switch (themeKey) {
    case "clear":
      return isDay ? Sun : Moon;
    case "cloudy":
      return isDay ? CloudSun : Cloud;
    case "fog":
      return CloudFog;
    case "drizzle":
      return CloudDrizzle;
    case "rain":
      return CloudRain;
    case "snow":
      return CloudSnow;
    case "storm":
      return CloudLightning;
    default:
      return Cloud;
  }
}

// ============================================================
// DATA FETCHING
// A small custom hook keeps the network logic separate from
// the UI, so the components below stay easy to read.
// ============================================================
function useWeather() {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function search(city) {
    if (!city.trim()) return;

    setLoading(true);
    setError("");

    try {
      // Step 1: turn the city name into coordinates.
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`
      );
      const geoData = await geoRes.json();
      const place = geoData.results?.[0];

      if (!place) {
        setError(`No results for "${city}". Try a different spelling.`);
        setWeather(null);
        return;
      }

      // Step 2: fetch the current weather for those coordinates.
      const weatherRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current_weather=true`
      );
      const weatherData = await weatherRes.json();
      const current = weatherData.current_weather;

      setWeather({
        city: place.name,
        country: place.country,
        temperature: current.temperature,
        windspeed: current.windspeed,
        weathercode: current.weathercode,
        isDay: current.is_day === 1,
        time: current.time,
      });
    } catch (err) {
      setError("Something went wrong. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return { weather, loading, error, search };
}

// ============================================================
// SMALL UI PIECES
// Each component has exactly one job, which keeps the file
// easy to scan and easy to change later.
// ============================================================

function SearchBar({ onSearch, loading }) {
  const [value, setValue] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    onSearch(value);
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search a city..."
        className="flex-1 px-4 py-3 rounded-full bg-white/20 backdrop-blur-md
                   text-white placeholder-white/70 border border-white/30
                   focus:outline-none focus:ring-2 focus:ring-white/60 font-body"
      />
      <button
        type="submit"
        disabled={loading}
        className="w-12 h-12 flex items-center justify-center rounded-full
                   bg-white/25 hover:bg-white/35 backdrop-blur-md
                   border border-white/30 transition disabled:opacity-50"
      >
        {loading ? (
          <Loader2 className="animate-spin text-white" size={20} />
        ) : (
          <Search className="text-white" size={20} />
        )}
      </button>
    </form>
  );
}

function EmptyState() {
  return (
    <div className="mt-16 text-center text-white/80 font-body">
      <Cloud className="mx-auto mb-3 opacity-70" size={40} />
      <p>Search for a city to see live weather.</p>
    </div>
  );
}

function ErrorState({ message }) {
  return (
    <div className="mt-16 flex flex-col items-center text-center text-white/90 font-body">
      <CloudOff className="mb-3" size={36} />
      <p>{message}</p>
    </div>
  );
}

function WeatherDisplay({ data }) {
  const themeKey = getThemeKey(data.weathercode);
  const theme = WEATHER_THEMES[themeKey];
  const Icon = getWeatherIcon(themeKey, data.isDay);

  return (
    <div className="mt-10 flex flex-col items-center text-white text-center animate-fadeIn">
      {/* Location */}
      <div className="flex items-center gap-1 text-white/80 font-body">
        <MapPin size={16} />
        <span>
          {data.city}
          {data.country ? `, ${data.country}` : ""}
        </span>
      </div>

      {/* Icon */}
      <Icon size={80} className="my-4 drop-shadow-lg" strokeWidth={1.5} />

      {/* Temperature — the hero number, so it gets the display font */}
      <div className="font-display text-7xl font-semibold tracking-tight drop-shadow-lg">
        {Math.round(data.temperature)}°
      </div>

      <div className="text-lg text-white/90 font-body mt-1">{theme.label}</div>

      {/* Secondary detail card */}
      <div className="mt-6 flex items-center gap-2 px-4 py-2 rounded-full
                      bg-white/15 backdrop-blur-md border border-white/20 font-body text-sm">
        <Wind size={16} />
        <span>{data.windspeed} km/h wind</span>
      </div>
    </div>
  );
}

// ============================================================
// MAIN APP
// Combines the hook and the small UI pieces above. The
// background gradient reacts to the current condition.
// ============================================================
export default function WeatherApp() {
  const { weather, loading, error, search } = useWeather();

  const themeKey = weather ? getThemeKey(weather.weathercode) : "default";
  const [colorFrom, colorTo] = WEATHER_THEMES[themeKey].gradient;

  return (
    <div
      className="min-h-screen flex items-start justify-center p-6 transition-all duration-700"
      style={{ background: `linear-gradient(160deg, ${colorFrom}, ${colorTo})` }}
    >
      {/* Font imports + small custom animations (kept separate from Tailwind) */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&display=swap');
        .font-display { font-family: 'Space Grotesk', sans-serif; }
        .font-body { font-family: 'Inter', sans-serif; }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn { animation: fadeIn 0.5s ease-out; }
      `}</style>

      <div className="w-full max-w-sm mt-10">
        <h1 className="font-display text-2xl font-semibold text-white text-center mb-6 drop-shadow">
          Weather
        </h1>

        <SearchBar onSearch={search} loading={loading} />

        {!weather && !error && !loading && <EmptyState />}
        {error && <ErrorState message={error} />}
        {weather && !error && <WeatherDisplay data={weather} />}
      </div>
    </div>
  );
}
