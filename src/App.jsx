import { useState, useEffect } from "react";

// Open-Meteo weather codes -> readable text
const WEATHER_CODES = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Dense drizzle",
  56: "Light freezing drizzle",
  57: "Dense freezing drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  66: "Light freezing rain",
  67: "Heavy freezing rain",
  71: "Slight snow",
  73: "Moderate snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Slight rain showers",
  81: "Moderate rain showers",
  82: "Violent rain showers",
  85: "Slight snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with slight hail",
  99: "Thunderstorm with heavy hail",
};

function getCondition(code) {
  return WEATHER_CODES[code] ?? "Unknown";
}

export default function App() {
  const [input, setInput] = useState("");
  const [city, setCity] = useState("London"); // city that is actually searched
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Runs on first load and every time a new city is searched
  useEffect(() => {
    const controller = new AbortController();

    async function loadWeather() {
      setLoading(true);
      setError("");
      setWeather(null);

      try {
        // 1. City name -> coordinates
        const geoRes = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`,
          { signal: controller.signal }
        );
        if (!geoRes.ok) throw new Error("Could not look up that city.");
        const geoData = await geoRes.json();

        if (!geoData.results || geoData.results.length === 0) {
          throw new Error(`City "${city}" not found. Check the spelling and try again.`);
        }
        const { name, country, latitude, longitude } = geoData.results[0];

        // 2. Coordinates -> current weather
        const weatherRes = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`,
          { signal: controller.signal }
        );
        if (!weatherRes.ok) throw new Error("Could not load the weather.");
        const weatherData = await weatherRes.json();
        const current = weatherData.current;

        setWeather({
          name,
          country,
          temperature: current.temperature_2m,
          humidity: current.relative_humidity_2m,
          wind: current.wind_speed_10m,
          condition: getCondition(current.weather_code),
        });
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Something went wrong.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadWeather();
    return () => controller.abort(); // cancel old request if city changes
  }, [city]);

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = input.trim();
    if (trimmed) setCity(trimmed);
  }

  return (
    <div className="app">
      <h1>Weather App</h1>

      <form className="search" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Enter a city name..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          aria-label="City name"
        />
        <button type="submit" disabled={loading}>
          Search
        </button>
      </form>

      {loading && <p className="message">Loading weather...</p>}
      {error && <p className="message error">{error}</p>}

      {weather && (
        <div className="card">
          <h2>
            {weather.name}, {weather.country}
          </h2>
          <p className="temp">{weather.temperature}°C</p>
          <p className="condition">{weather.condition}</p>

          <div className="details">
            <div>
              <span className="label">Humidity</span>
              <span className="value">{weather.humidity}%</span>
            </div>
            <div>
              <span className="label">Wind</span>
              <span className="value">{weather.wind} km/h</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
