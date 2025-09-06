// Target location coordinates (TriNet Inc, India)
const TARGET_LOCATION = {
    lat: 17.42981,
    lng: 78.38073,
    name: "TriNet Inc, India",
    city: "Hyderabad",
    state: "Telangana",
    country: "India"
};

// Geofence radius in meters (adjust as needed)
const GEOFENCE_RADIUS = 100; // 100m radius

let currentPosition = null;
let map = null;

// DOM elements
const currentLatEl = document.getElementById('current-lat');
const currentLngEl = document.getElementById('current-lng');
const currentAddressEl = document.getElementById('current-address');
const statusMessageEl = document.getElementById('status-message');
const warningMessageEl = document.getElementById('warning-message');
const verifyBtnEl = document.getElementById('verify-btn');
const refreshBtnEl = document.getElementById('refresh-btn');
const otherMethodBtnEl = document.getElementById('other-method-btn');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    getCurrentLocation();
    
    // Event listeners
    refreshBtnEl.addEventListener('click', getCurrentLocation);
    verifyBtnEl.addEventListener('click', handleVerification);
    otherMethodBtnEl.addEventListener('click', handleOtherMethod);
});

// Get current location using Geolocation API
function getCurrentLocation() {
    updateStatus('loading', '🔄 Detecting your location...');
    verifyBtnEl.disabled = true;
    warningMessageEl.style.display = 'none';
    
    if (!navigator.geolocation) {
        updateStatus('error', '❌ Geolocation is not supported by this browser');
        return;
    }

    const options = {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000
    };

    navigator.geolocation.getCurrentPosition(
        handleLocationSuccess,
        handleLocationError,
        options
    );
}

// Handle successful location detection
function handleLocationSuccess(position) {
    currentPosition = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy
    };
    
    // Update UI with current coordinates
    currentLatEl.textContent = currentPosition.lat.toFixed(5);
    currentLngEl.textContent = currentPosition.lng.toFixed(5);
    
    // Get address from coordinates
    getAddressFromCoordinates(currentPosition.lat, currentPosition.lng);
    
    // Check if within geofence
    checkGeofence();
}

// Handle location detection errors
function handleLocationError(error) {
    let errorMessage = '';
    
    switch(error.code) {
        case error.PERMISSION_DENIED:
            errorMessage = '❌ Location access denied. Please enable location permissions.';
            break;
        case error.POSITION_UNAVAILABLE:
            errorMessage = '❌ Location information unavailable.';
            break;
        case error.TIMEOUT:
            errorMessage = '❌ Location request timed out.';
            break;
        default:
            errorMessage = '❌ An unknown error occurred while retrieving location.';
            break;
    }
    
    updateStatus('error', errorMessage);
    currentAddressEl.textContent = 'Unable to detect location';
}

// Get address from coordinates using reverse geocoding
async function getAddressFromCoordinates(lat, lng) {
    try {
        // Using a free geocoding service (you might want to use Google Maps API for production)
        const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`);
        const data = await response.json();
        
        if (data && data.city && data.principality) {
            currentAddressEl.textContent = `${data.city}, ${data.principality}, ${data.countryName}`;
        } else {
            currentAddressEl.textContent = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        }
    } catch (error) {
        console.error('Geocoding error:', error);
        currentAddressEl.textContent = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    }
}

// Calculate distance between two coordinates using Haversine formula
function calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180;
    const Δλ = (lng2-lng1) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c; // Distance in meters
}

// Check if current location is within geofence
function checkGeofence() {
    if (!currentPosition) {
        return;
    }
    
    const distance = calculateDistance(
        currentPosition.lat,
        currentPosition.lng,
        TARGET_LOCATION.lat,
        TARGET_LOCATION.lng
    );
    
    console.log(`Distance from target: ${distance.toFixed(2)} meters`);
    
    if (distance <= GEOFENCE_RADIUS) {
        // Within geofence
        updateStatus('success', '✅ Location detected successfully');
        verifyBtnEl.disabled = false;
        warningMessageEl.style.display = 'none';
    } else {
        // Outside geofence
        updateStatus('error', `❌ You are ${(distance/1000).toFixed(2)}km away from the required location`);
        verifyBtnEl.disabled = true;
        warningMessageEl.style.display = 'block';
    }
}

// Update status message
function updateStatus(type, message) {
    statusMessageEl.className = `status-message ${type}`;
    statusMessageEl.innerHTML = message;
}

// Handle verification button click
function handleVerification() {
    if (!currentPosition) {
        alert('Please wait for location detection to complete.');
        return;
    }
    
    const distance = calculateDistance(
        currentPosition.lat,
        currentPosition.lng,
        TARGET_LOCATION.lat,
        TARGET_LOCATION.lng
    );
    
    if (distance <= GEOFENCE_RADIUS) {
        // Successful verification
        alert(`✅ Location verified successfully!\n\nYou are within ${distance.toFixed(0)} meters of TriNet Inc, India.\n\nAttendance can be marked.`);
        
        // Here you would typically send the verification data to your server
        console.log('Verification successful:', {
            timestamp: new Date().toISOString(),
            userLocation: currentPosition,
            targetLocation: TARGET_LOCATION,
            distance: distance,
            withinGeofence: true
        });
    } else {
        alert(`❌ Verification failed!\n\nYou must be within ${GEOFENCE_RADIUS}m of TriNet Inc to mark attendance.\n\nCurrent distance: ${(distance/1000).toFixed(2)}km`);
    }
}

// Handle other method button click
function handleOtherMethod() {
    // Button does nothing when clicked
}

// Auto-refresh location every 30 seconds
setInterval(() => {
    if (document.visibilityState === 'visible') {
        getCurrentLocation();
    }
}, 30000);
