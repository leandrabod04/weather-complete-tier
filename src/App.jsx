import { useState } from 'react'
import './App.css'

const weatherDescriptions = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Icy fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snow',
  73: 'Moderate snow',
  75: 'Heavy snow',
  80: 'Slight showers',
  81: 'Moderate showers',
  82: 'Violent showers',
  95: 'Thunderstorm',
  99: 'Thunderstorm with hail',
}

function getCondition(code) {
  return weatherDescriptions[code] ?? 'Unknown condition'
}

function App() {
  const [city, setCity] = useState('')
  const [weather, setWeather] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function fetchWeather(latitude, longitude, name, country) {
    const weatherResponse = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&temperature_unit=fahrenheit&wind_speed_unit=mph`
    )
    const weatherData = await weatherResponse.json()
    setWeather({ ...weatherData.current, name, country })
  }

  async function handleSearch() {
    if (!city.trim()) {
      setWeather(null)
      setError('Please enter a city name or use your location to see a result.')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`
      )
      const data = await response.json()

      if (!data.results || data.results.length === 0) {
        setError('City not found. Try a different name.')
        setWeather(null)
        return
      }

      const { name, latitude, longitude, country } = data.results[0]
      await fetchWeather(latitude, longitude, name, country)
    } catch (err) {
      setError('Something went wrong. Please try again.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  function handleUseLocation() {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.')
      return
    }

    setLoading(true)
    setError(null)

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords

          const geoResponse = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
          )
          const geoData = await geoResponse.json()
          const name = geoData.address.city
            ?? geoData.address.town
            ?? geoData.address.village
            ?? 'My Location'
          const country = geoData.address.country ?? ''

          await fetchWeather(latitude, longitude, name, country)
        } catch (err) {
          setError('Something went wrong. Please try again.')
          console.error(err)
        } finally {
          setLoading(false)
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setError('Location access denied. Please allow location in your browser settings.')
        } else {
          setError('Unable to retrieve your location. Please try again.')
        }
        setLoading(false)
      }
    )
  }

  return (
    <div className="app">
      <h1>Weather App</h1>

      <div className="search-container">
        <input
          type="text"
          placeholder="Enter a city name..."
          value={city}
          onChange={(e) => setCity(e.target.value)}
        />

        <div className="button-group">
          <button onClick={handleSearch} disabled={loading}>
            {loading ? 'Searching...' : 'Search Weather'}
          </button>
          <button onClick={handleUseLocation} disabled={loading}>
            Use My Location
          </button>
        </div>

        {error && <p className="error">{error}</p>}
      </div>

      {loading && <p className="loading">Fetching weather...</p>}

      {!loading && weather && (
        <div className="weather-card">
          <h2>{weather.name}, {weather.country}</h2>
          <p className="condition">{getCondition(weather.weather_code)}</p>
          <p className="temperature">{weather.temperature_2m}°F</p>
          <div className="details">
            <p>Humidity <span>{weather.relative_humidity_2m}%</span></p>
            <p>Wind <span>{weather.wind_speed_10m} mph</span></p>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
