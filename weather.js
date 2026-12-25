const WEATHER_MAX_AGE = 30 * 60000;

const weatherTypes = [
  [[0], "sun", "Clear"], [[1], "sun", "Mostly clear"], [[2], "cloud", "Partly cloudy"], [[3], "cloud", "Cloudy"],
  [[45, 48], "fog", "Fog"], [[51, 53, 55, 56, 57], "rain", "Drizzle"], [[61, 63, 65, 66, 67], "rain", "Rain"],
  [[71, 73, 75, 77], "snow", "Snow"], [[80, 81, 82], "rain", "Rain showers"], [[85, 86], "snow", "Snow showers"],
  [[95, 96, 99], "storm", "Thunderstorm"]
];

function readWeather() {
  try {
    return JSON.parse(localStorage.getItem("weather"));
  } catch {
    return null;
  }
}

async function loadWeather(place) {
  const { latitude, longitude } = settings.city;
  const query = new URLSearchParams({
    latitude, longitude, current: "temperature_2m,weather_code,is_day", temperature_unit: settings.weatherUnit
  });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${query}`);
  if (!response.ok) throw new Error(response.statusText);
  const { current: now } = await response.json();
  const weather = { place, at: Date.now(), temperature: Math.round(now.temperature_2m), code: now.weather_code, day: Boolean(now.is_day) };
  localStorage.setItem("weather", JSON.stringify(weather));
  return weather;
}

async function refreshWeather() {
  const target = element("weather");
  if (!settings.showWeather || !settings.city) {
    target.hidden = true;
    return;
  }
  const place = `${settings.city.latitude},${settings.city.longitude},${settings.weatherUnit}`;
  let weather = readWeather();
  if (weather?.place !== place) weather = null;
  if (!document.hidden && (!weather || Date.now() - weather.at > WEATHER_MAX_AGE)) {
    weather = await loadWeather(place).catch(() => weather);
  }
  target.hidden = !weather;
  if (!weather) return;
  const [, icon, label] = weatherTypes.find(([codes]) => codes.includes(weather.code)) ?? [[], "cloud", ""];
  const text = document.createElement("span");
  text.textContent = [`${weather.temperature}°`, label, settings.city.name].filter(Boolean).join(" · ");
  target.replaceChildren(createIcon(icon === "sun" && !weather.day ? "moon" : icon), text);
}

async function toggleWeather() {
  if (isFirefox && settings.showWeather) {
    const allowed = await chrome.permissions.request({ data_collection: ["locationInfo"] }).catch(() => false);
    if (!allowed) {
      settings.showWeather = false;
      saveSettings();
      syncControls();
      updateRows();
    }
  }
  await refreshWeather();
}

function showCityMessage(text) {
  const row = document.createElement("p");
  row.className = "row";
  row.textContent = text;
  element("cityResults").replaceChildren(row);
}

async function searchCity(name) {
  const query = new URLSearchParams({ name, count: 5, language: "en", format: "json" });
  const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${query}`);
  if (!response.ok) throw new Error(response.statusText);
  return (await response.json()).results ?? [];
}

function bindWeather() {
  const input = element("city");
  let timer;
  input.value = settings.city?.name ?? "";
  input.addEventListener("input", () => {
    clearTimeout(timer);
    const name = input.value.trim();
    if (name.length < 2) {
      element("cityResults").replaceChildren();
      return;
    }
    timer = setTimeout(async () => {
      try {
        const places = await searchCity(name);
        if (input.value.trim() !== name) return;
        if (!places.length) {
          showCityMessage("No place found.");
          return;
        }
        element("cityResults").replaceChildren(...places.map((place) => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "row";
          button.textContent = [place.name, place.admin1, place.country].filter(Boolean).join(", ");
          button.addEventListener("click", () => {
            settings.city = { name: place.name, latitude: place.latitude, longitude: place.longitude };
            saveSettings();
            input.value = place.name;
            element("cityResults").replaceChildren();
            refreshWeather();
          });
          return button;
        }));
      } catch {
        showCityMessage("Search is currently unavailable.");
      }
    }, 350);
  });
}
