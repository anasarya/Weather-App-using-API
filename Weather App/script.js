// Enhanced Weather App with Real-time Data
class WeatherApp {
    constructor() {
        // Using wttr.in API which doesn't require API key and provides real data
        this.weatherAPI = 'https://wttr.in';
        this.geocodingAPI = 'https://api.bigdatacloud.net/data/reverse-geocode-client';
        this.init();
    }

    init() {
        this.bindEvents();
        this.addAnimations();
    }

    bindEvents() {
        const searchForm = document.getElementById('searchForm');
        const locationBtn = document.getElementById('locationBtn');
        const cityInput = document.getElementById('cityInput');

        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const city = cityInput.value.trim();
            if (city) {
                this.getWeatherByCity(city);
            }
        });

        locationBtn.addEventListener('click', () => {
            this.getCurrentLocationWeather();
        });

        // Enhanced input interactions
        cityInput.addEventListener('focus', () => {
            cityInput.parentElement.classList.add('focused');
        });

        cityInput.addEventListener('blur', () => {
            cityInput.parentElement.classList.remove('focused');
        });

        cityInput.addEventListener('input', () => {
            this.hideError();
        });
    }

    addAnimations() {
        // Add floating animation to weather icons
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animate-in');
                }
            });
        });

        // Observe weather card for animations
        const weatherCard = document.getElementById('weatherCard');
        if (weatherCard) {
            observer.observe(weatherCard);
        }
    }

    async getWeatherByCity(city) {
        this.showLoading();
        this.hideError();
        this.hideWeatherCard();

        try {
            // Get weather data from wttr.in API
            const weatherResponse = await fetch(`${this.weatherAPI}/${encodeURIComponent(city)}?format=j1`);
            
            if (!weatherResponse.ok) {
                throw new Error('City not found. Please check the spelling and try again.');
            }

            const weatherData = await weatherResponse.json();
            
            if (!weatherData.current_condition || weatherData.current_condition.length === 0) {
                throw new Error('No weather data available for this location.');
            }

            this.displayWeather(weatherData, city);

        } catch (error) {
            console.error('Weather fetch error:', error);
            this.showError(error.message || 'Failed to fetch weather data. Please try again.');
        } finally {
            this.hideLoading();
        }
    }

    async getCurrentLocationWeather() {
        if (!navigator.geolocation) {
            this.showError('Geolocation is not supported by this browser.');
            return;
        }

        this.showLoading();
        this.hideError();
        this.hideWeatherCard();

        // Add loading animation to location button
        const locationBtn = document.getElementById('locationBtn');
        locationBtn.classList.add('loading');

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                try {
                    const { latitude, longitude } = position.coords;
                    
                    // Get location name from coordinates
                    const locationResponse = await fetch(`${this.geocodingAPI}?latitude=${latitude}&longitude=${longitude}`);
                    const locationData = await locationResponse.json();
                    
                    const cityName = locationData.city || locationData.locality || locationData.principalSubdivision || 'Your Location';
                    
                    // Get weather data using coordinates
                    const weatherResponse = await fetch(`${this.weatherAPI}/${latitude},${longitude}?format=j1`);
                    
                    if (!weatherResponse.ok) {
                        throw new Error('Failed to fetch weather data for your location.');
                    }

                    const weatherData = await weatherResponse.json();
                    
                    if (!weatherData.current_condition || weatherData.current_condition.length === 0) {
                        throw new Error('No weather data available for your location.');
                    }

                    this.displayWeather(weatherData, cityName);

                } catch (error) {
                    console.error('Location weather error:', error);
                    this.showError(error.message || 'Failed to fetch weather data for your location.');
                } finally {
                    this.hideLoading();
                    locationBtn.classList.remove('loading');
                }
            },
            (error) => {
                this.hideLoading();
                locationBtn.classList.remove('loading');
                
                let errorMessage = 'Unable to retrieve your location. ';
                
                switch (error.code) {
                    case error.PERMISSION_DENIED:
                        errorMessage += 'Please allow location access to use this feature.';
                        break;
                    case error.POSITION_UNAVAILABLE:
                        errorMessage += 'Location information is unavailable.';
                        break;
                    case error.TIMEOUT:
                        errorMessage += 'Location request timed out.';
                        break;
                    default:
                        errorMessage += 'An unknown error occurred.';
                        break;
                }
                
                this.showError(errorMessage);
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 300000 // 5 minutes
            }
        );
    }

    displayWeather(data, cityName) {
        const current = data.current_condition[0];
        const area = data.nearest_area && data.nearest_area[0] ? data.nearest_area[0] : null;
        
        // Update weather card elements with real data
        document.getElementById('cityName').textContent = cityName;
        document.getElementById('country').textContent = area ? area.country[0].value : '';
        document.getElementById('temperature').textContent = Math.round(current.temp_C);
        document.getElementById('weatherDescription').textContent = current.weatherDesc[0].value.toLowerCase();
        document.getElementById('feelsLike').textContent = Math.round(current.FeelsLikeC);
        document.getElementById('humidity').textContent = `${current.humidity}%`;
        document.getElementById('windSpeed').textContent = `${Math.round(current.windspeedKmph * 0.277778)} m/s`; // Convert km/h to m/s
        document.getElementById('visibility').textContent = `${current.visibility} km`;
        document.getElementById('pressure').textContent = `${current.pressure} hPa`;

        // Set weather icon based on weather code
        const weatherIcon = this.getWeatherIcon(current.weatherCode, this.isDayTime());
        document.getElementById('weatherIcon').textContent = weatherIcon;

        // Set last updated time
        const now = new Date();
        document.getElementById('lastUpdated').textContent = now.toLocaleString();

        // Update background based on weather
        this.updateBackground(current.weatherCode, this.isDayTime());

        // Show weather card with animation
        this.showWeatherCard();
        
        // Add success animation
        this.addSuccessAnimation();
    }

    isDayTime() {
        const hour = new Date().getHours();
        return hour >= 6 && hour < 18;
    }

    getWeatherIcon(weatherCode, isDay) {
        const code = parseInt(weatherCode);
        
        // Weather code mapping for wttr.in
        const weatherIcons = {
            113: isDay ? '☀️' : '🌙', // Clear/Sunny
            116: isDay ? '⛅' : '☁️', // Partly cloudy
            119: '☁️', // Cloudy
            122: '☁️', // Overcast
            143: '🌫️', // Mist
            176: '🌦️', // Patchy rain possible
            179: '🌨️', // Patchy snow possible
            182: '🌧️', // Patchy sleet possible
            185: '🌧️', // Patchy freezing drizzle possible
            200: '⛈️', // Thundery outbreaks possible
            227: '❄️', // Blowing snow
            230: '❄️', // Blizzard
            248: '🌫️', // Fog
            260: '🌫️', // Freezing fog
            263: '🌦️', // Patchy light drizzle
            266: '🌧️', // Light drizzle
            281: '🌧️', // Freezing drizzle
            284: '🌧️', // Heavy freezing drizzle
            293: '🌦️', // Patchy light rain
            296: '🌧️', // Light rain
            299: '🌧️', // Moderate rain at times
            302: '🌧️', // Moderate rain
            305: '🌧️', // Heavy rain at times
            308: '🌧️', // Heavy rain
            311: '🌧️', // Light freezing rain
            314: '🌧️', // Moderate or heavy freezing rain
            317: '🌧️', // Light sleet
            320: '🌧️', // Moderate or heavy sleet
            323: '🌨️', // Patchy light snow
            326: '❄️', // Light snow
            329: '❄️', // Patchy moderate snow
            332: '❄️', // Moderate snow
            335: '❄️', // Patchy heavy snow
            338: '❄️', // Heavy snow
            350: '🌧️', // Ice pellets
            353: '🌦️', // Light rain shower
            356: '🌧️', // Moderate or heavy rain shower
            359: '🌧️', // Torrential rain shower
            362: '🌨️', // Light sleet showers
            365: '🌨️', // Moderate or heavy sleet showers
            368: '🌨️', // Light snow showers
            371: '❄️', // Moderate or heavy snow showers
            374: '🌧️', // Light showers of ice pellets
            377: '🌧️', // Moderate or heavy showers of ice pellets
            386: '⛈️', // Patchy light rain with thunder
            389: '⛈️', // Moderate or heavy rain with thunder
            392: '⛈️', // Patchy light snow with thunder
            395: '⛈️'  // Moderate or heavy snow with thunder
        };

        return weatherIcons[code] || (isDay ? '🌤️' : '🌙');
    }

    updateBackground(weatherCode, isDay) {
        const background = document.getElementById('weatherBackground');
        const code = parseInt(weatherCode);
        
        // Remove existing weather classes
        background.classList.remove('sunny', 'rainy', 'cloudy', 'snowy', 'night', 'thunderstorm');

        if (!isDay) {
            background.classList.add('night');
        } else {
            // Clear/Sunny
            if (code === 113) {
                background.classList.add('sunny');
            }
            // Rain conditions
            else if ([176, 182, 185, 263, 266, 281, 284, 293, 296, 299, 302, 305, 308, 311, 314, 317, 320, 353, 356, 359, 362, 365, 374, 377].includes(code)) {
                background.classList.add('rainy');
            }
            // Snow conditions
            else if ([179, 227, 230, 323, 326, 329, 332, 335, 338, 368, 371, 392, 395].includes(code)) {
                background.classList.add('snowy');
            }
            // Thunderstorm conditions
            else if ([200, 386, 389].includes(code)) {
                background.classList.add('thunderstorm');
            }
            // Cloudy conditions (default)
            else {
                background.classList.add('cloudy');
            }
        }

        // Add transition animation
        background.style.transition = 'all 1s ease-in-out';
    }

    addSuccessAnimation() {
        const weatherCard = document.getElementById('weatherCard');
        const weatherIcon = document.getElementById('weatherIcon');
        
        // Add bounce animation to weather icon
        weatherIcon.style.animation = 'bounce 1s ease-in-out';
        
        // Add slide-in animation to weather card
        weatherCard.style.animation = 'slideInUp 0.8s ease-out';
        
        // Add pulse animation to temperature
        const temperature = document.getElementById('temperature');
        temperature.style.animation = 'pulse 2s ease-in-out infinite';
    }

    showLoading() {
        const loading = document.getElementById('loading');
        loading.style.display = 'block';
        loading.style.animation = 'fadeIn 0.5s ease';
    }

    hideLoading() {
        const loading = document.getElementById('loading');
        loading.style.animation = 'fadeOut 0.5s ease';
        setTimeout(() => {
            loading.style.display = 'none';
        }, 500);
    }

    showError(message) {
        const errorDiv = document.getElementById('errorMessage');
        const errorText = document.getElementById('errorText');
        
        errorText.textContent = message;
        errorDiv.style.display = 'block';
        errorDiv.style.background = 'rgba(231, 76, 60, 0.9)';
        errorDiv.style.animation = 'shake 0.5s ease, fadeIn 0.5s ease';
    }

    hideError() {
        const errorDiv = document.getElementById('errorMessage');
        errorDiv.style.animation = 'fadeOut 0.5s ease';
        setTimeout(() => {
            errorDiv.style.display = 'none';
        }, 500);
    }

    showWeatherCard() {
        const weatherCard = document.getElementById('weatherCard');
        weatherCard.style.display = 'block';
        weatherCard.style.animation = 'slideInUp 0.8s ease-out';
    }

    hideWeatherCard() {
        const weatherCard = document.getElementById('weatherCard');
        weatherCard.style.animation = 'fadeOut 0.3s ease';
        setTimeout(() => {
            weatherCard.style.display = 'none';
        }, 300);
    }
}

// Initialize the weather app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new WeatherApp();
    
    // Add enhanced interactions
    const cityInput = document.getElementById('cityInput');
    const searchBtn = document.getElementById('searchBtn');
    const locationBtn = document.getElementById('locationBtn');
    
    // Enhanced search button animation
    searchBtn.addEventListener('mouseenter', () => {
        searchBtn.style.transform = 'translateY(-2px) scale(1.05)';
    });
    
    searchBtn.addEventListener('mouseleave', () => {
        searchBtn.style.transform = 'translateY(0) scale(1)';
    });
    
    // Enhanced location button animation
    locationBtn.addEventListener('mouseenter', () => {
        locationBtn.style.transform = 'translateY(-2px) scale(1.05)';
    });
    
    locationBtn.addEventListener('mouseleave', () => {
        locationBtn.style.transform = 'translateY(0) scale(1)';
    });
    
    // Add typing animation effect
    cityInput.addEventListener('input', () => {
        cityInput.style.transform = 'scale(1.02)';
        setTimeout(() => {
            cityInput.style.transform = 'scale(1)';
        }, 150);
    });
    
    // Add enter key animation
    cityInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            searchBtn.style.animation = 'pulse 0.3s ease';
            setTimeout(() => {
                searchBtn.style.animation = '';
            }, 300);
        }
    });
    
    // Add title click animation
    const title = document.querySelector('.title');
    title.addEventListener('click', () => {
        title.style.animation = 'spin 0.8s ease-in-out';
        setTimeout(() => {
            title.style.animation = '';
        }, 800);
    });
});

// Add weather particles animation
function createWeatherParticles(weatherType) {
    const container = document.querySelector('.weather-background');
    
    // Remove existing particles
    const existingParticles = container.querySelectorAll('.weather-particle');
    existingParticles.forEach(particle => particle.remove());
    
    if (weatherType === 'rain') {
        for (let i = 0; i < 50; i++) {
            createRainDrop();
        }
    } else if (weatherType === 'snow') {
        for (let i = 0; i < 30; i++) {
            createSnowFlake();
        }
    }
}

function createRainDrop() {
    const drop = document.createElement('div');
    drop.className = 'weather-particle rain-drop';
    drop.style.cssText = `
        position: absolute;
        width: 2px;
        height: 20px;
        background: rgba(255, 255, 255, 0.6);
        left: ${Math.random() * 100}%;
        animation: rainFall ${Math.random() * 2 + 1}s linear infinite;
        animation-delay: ${Math.random() * 2}s;
    `;
    
    document.querySelector('.weather-background').appendChild(drop);
    
    setTimeout(() => {
        drop.remove();
    }, 3000);
}

function createSnowFlake() {
    const flake = document.createElement('div');
    flake.className = 'weather-particle snow-flake';
    flake.textContent = '❄';
    flake.style.cssText = `
        position: absolute;
        color: rgba(255, 255, 255, 0.8);
        font-size: ${Math.random() * 10 + 10}px;
        left: ${Math.random() * 100}%;
        animation: snowFall ${Math.random() * 3 + 2}s linear infinite;
        animation-delay: ${Math.random() * 2}s;
    `;
    
    document.querySelector('.weather-background').appendChild(flake);
    
    setTimeout(() => {
        flake.remove();
    }, 5000);
}