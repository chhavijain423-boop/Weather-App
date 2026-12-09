
const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const message = document.getElementById("message");
const weatherCard = document.getElementById("weather");

// Weather condition based on weather codes
function getWeatherInfo(code, isDay = 1) {
    if (code === 0) {
        return { text: "Clear Sky", icon: isDay ? "☀️" : "🌙" };
    }

    if (code === 1 || code === 2) {
        return { text: "Partly Cloudy", icon: isDay ? "🌤️" : "☁️" };
    }

    if (code === 3) {
        return { text: "Cloudy", icon: "☁️" };
    }

    if ([45, 48].includes(code)) {
        return { text: "Foggy", icon: "🌫️" };
    }

    if ([51, 53, 55, 56, 57].includes(code)) {
        return { text: "Drizzle", icon: "🌦️" };
    }

    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
        return { text: "Rainy", icon: "🌧️" };
    }

    if ([71, 73, 75, 77, 85, 86].includes(code)) {
        return { text: "Snowy", icon: "❄️" };
    }

    if ([95, 96, 99].includes(code)) {
        return { text: "Thunderstorm", icon: "⛈️" };
    }

    return { text: "Unknown", icon: "🌡️" };
}

// Convert time into readable format
function formatTime(time) {
    if (!time) return "--";

    return new Date(time).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });
}

// Search city and get weather
async function getWeather(city) {
    searchBtn.disabled = true;
    searchBtn.textContent = "Loading...";
    message.textContent = "Getting weather information...";
    weatherCard.hidden = true;

    try {
        // Step 1: Find city coordinates
        const geoURL = new URL(
            "https://geocoding-api.open-meteo.com/v1/search"
        );

        geoURL.search = new URLSearchParams({
            name: city,
            count: 1,
            language: "en",
            format: "json"
        });

        const geoResponse = await fetch(geoURL);

        if (!geoResponse.ok) {
            throw new Error("City search service is unavailable.");
        }

        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
            throw new Error("City not found. Please try another city.");
        }

        const place = geoData.results[0];

        // Step 2: Get weather information
        const weatherURL = new URL(
            "https://api.open-meteo.com/v1/forecast"
        );

        weatherURL.search = new URLSearchParams({
            latitude: place.latitude,
            longitude: place.longitude,
            current: [
                "temperature_2m",
                "relative_humidity_2m",
                "apparent_temperature",
                "is_day",
                "precipitation",
                "weather_code",
                "wind_speed_10m"
            ].join(","),
            daily: [
                "weather_code",
                "temperature_2m_max",
                "temperature_2m_min",
                "sunrise",
                "sunset"
            ].join(","),
            timezone: "auto",
            forecast_days: 7,
            temperature_unit: "celsius",
            wind_speed_unit: "kmh"
        });

        const weatherResponse = await fetch(weatherURL);

        if (!weatherResponse.ok) {
            throw new Error("Weather service is unavailable.");
        }

        const data = await weatherResponse.json();

        // Step 3: Display current weather
        displayWeather(place, data);

        message.textContent = "";

    } catch (error) {
        message.textContent = error.message;
    } finally {
        searchBtn.disabled = false;
        searchBtn.textContent = "Search";
    }
}

// Display weather on screen
function displayWeather(place, data) {
    const current = data.current;
    const daily = data.daily;

    const weather = getWeatherInfo(
        current.weather_code,
        current.is_day
    );

    document.getElementById("cityName").textContent =
        `${place.name}, ${place.country}`;

    document.getElementById("date").textContent =
        new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    document.getElementById("temperature").textContent =
        `${Math.round(current.temperature_2m)}°C`;

    document.getElementById("description").textContent =
        weather.text;

    document.getElementById("weatherIcon").textContent =
        weather.icon;

    document.getElementById("feelsLike").textContent =
        `${Math.round(current.apparent_temperature)}°C`;

    document.getElementById("humidity").textContent =
        `${current.relative_humidity_2m}%`;

    document.getElementById("wind").textContent =
        `${current.wind_speed_10m} km/h`;

    document.getElementById("rain").textContent =
        `${current.precipitation} mm`;

    document.getElementById("sunrise").textContent =
        formatTime(daily.sunrise[0]);

    document.getElementById("sunset").textContent =
        formatTime(daily.sunset[0]);

    // Display 7-day forecast
    displayForecast(daily);

    weatherCard.hidden = false;
}

// Display 7-day forecast
function displayForecast(daily) {
    const forecast = document.getElementById("forecast");

    forecast.innerHTML = "";

    daily.time.forEach((date, index) => {
        const info = getWeatherInfo(daily.weather_code[index]);

        const dayName = new Date(
            date + "T12:00:00"
        ).toLocaleDateString("en-IN", {
            weekday: "short"
        });

        const dayCard = document.createElement("div");
        dayCard.className = "forecast-day";

        const day = document.createElement("p");
        day.textContent = index === 0 ? "Today" : dayName;

        const icon = document.createElement("div");
        icon.className = "icon";
        icon.textContent = info.icon;

        const condition = document.createElement("small");
        condition.textContent = info.text;

        const temperature = document.createElement("h3");
        temperature.textContent =
            `${Math.round(daily.temperature_2m_max[index])}° / ${Math.round(daily.temperature_2m_min[index])}°`;

        dayCard.append(day, icon, condition, temperature);
        forecast.appendChild(dayCard);
    });
}

// Search button event
searchForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const city = cityInput.value.trim();

    if (!city) {
        message.textContent = "Please enter a city name.";
        return;
    }

    getWeather(city);
});

// Show Jaipur weather when app starts
getWeather("Jaipur");
