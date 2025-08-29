const snazzyMapsStyle = [ { "featureType": "all", "elementType": "labels.text.fill", "stylers": [ { "saturation": 36 }, { "color": "#000000" }, { "lightness": 40 } ] }, { "featureType": "all", "elementType": "labels.text.stroke", "stylers": [ { "visibility": "on" }, { "color": "#000000" }, { "lightness": 16 } ] }, { "featureType": "all", "elementType": "labels.icon", "stylers": [ { "visibility": "off" } ] }, { "featureType": "administrative", "elementType": "geometry.fill", "stylers": [ { "color": "#000000" }, { "lightness": 20 } ] }, { "featureType": "administrative", "elementType": "geometry.stroke", "stylers": [ { "color": "#000000" }, { "lightness": 17 }, { "weight": 1.2 } ] }, { "featureType": "administrative.country", "elementType": "geometry.stroke", "stylers": [ { "visibility": "on" } ] }, { "featureType": "administrative.neighborhood", "elementType": "geometry.fill", "stylers": [ { "visibility": "on" }, { "color": "#6d1a1a" } ] }, { "featureType": "landscape", "elementType": "geometry", "stylers": [ { "color": "#000000" }, { "lightness": 20 } ] }, { "featureType": "landscape.natural.landcover", "elementType": "geometry.fill", "stylers": [ { "color": "#4e863a" } ] }, { "featureType": "poi", "elementType": "geometry", "stylers": [ { "color": "#000000" }, { "lightness": 21 } ] }, { "featureType": "road.highway", "elementType": "geometry.fill", "stylers": [ { "color": "#000000" }, { "lightness": 17 } ] }, { "featureType": "road.highway", "elementType": "geometry.stroke", "stylers": [ { "color": "#000000" }, { "lightness": 29 }, { "weight": 0.2 } ] }, { "featureType": "road.arterial", "elementType": "geometry", "stylers": [ { "color": "#000000" }, { "lightness": 18 } ] }, { "featureType": "road.local", "elementType": "geometry", "stylers": [ { "color": "#000000" }, { "lightness": 16 } ] }, { "featureType": "transit", "elementType": "geometry", "stylers": [ { "color": "#000000" }, { "lightness": 19 } ] }, { "featureType": "water", "elementType": "geometry", "stylers": [ { "color": "#0f252e" }, { "lightness": 17 } ] } ];

let map;
let activeInfoWindow;
const comparisonModal = document.getElementById('comparison-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const iframe3dgs = document.getElementById('iframe-3dgs');
const iframeStreetView = document.getElementById('iframe-streetview');

/**
 * Extracts Street View parameters from a full Google Maps URL.
 * @param {string} url The Google Maps Street View URL.
 * @returns {object|null} An object with lat, lng, heading, pitch, and fov, or null if parsing fails.
 */
function parseStreetViewUrl(url) {
    // Regex to find latitude and longitude (e.g., @22.2859117,114.2418587)
    const latLngMatch = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (!latLngMatch) return null;

    const lat = latLngMatch[1];
    const lng = latLngMatch[2];

    // Regex to find heading, pitch, and fov (e.g., 41.21h,89.06t,75y)
    const paramsMatch = url.match(/,(\d+\.?\d*)y,(\d+\.?\d*)h,(\d+\.?\d*)t/);
    if (!paramsMatch) return null;
    
    const fov = paramsMatch[1]; // 'y' is for Field of View (zoom)
    const heading = paramsMatch[2]; // 'h' is for heading
    const pitch = parseFloat(paramsMatch[3]) - 90; // 't' is for tilt, Google's API uses pitch from -90 to 90

    return { lat, lng, heading, pitch, fov };
}

function openComparisonView(site) {
    iframe3dgs.src = site.modelUrl;

    const svParams = parseStreetViewUrl(site.streetViewUrl);
    if (svParams) {
        // IMPORTANT: Replace with your API Key again here
        const streetViewEmbedUrl = `https://www.google.com/maps/embed/v1/streetview?key=YOUR_GOOGLE_MAPS_API_KEY&location=${svParams.lat},${svParams.lng}&heading=${svParams.heading}&pitch=${svParams.pitch}&fov=${svParams.fov}`;
        iframeStreetView.src = streetViewEmbedUrl;
    } else {
        // Fallback if URL parsing fails
        iframeStreetView.src = 'about:blank';
        console.error("Could not parse Street View URL:", site.streetViewUrl);
    }
    
    comparisonModal.style.display = 'flex';
}

function closeComparisonView() {
    comparisonModal.style.display = 'none';
    iframe3dgs.src = 'about:blank';
    iframeStreetView.src = 'about:blank';
}

closeModalBtn.onclick = closeComparisonView;

function handleCustomFullscreen() {
    const appContainer = document.getElementById('app-container');
    const fullscreenBtn = document.getElementById('custom-fullscreen-btn');
    const enterIcon = document.getElementById('fullscreen-icon-enter');
    const exitIcon = document.getElementById('fullscreen-icon-exit');

    if (!fullscreenBtn || !appContainer) return;

    fullscreenBtn.addEventListener('click', () => {
        if (document.fullscreenElement) {
            document.exitFullscreen();
        } else {
            appContainer.requestFullscreen().catch(err => {
                console.error(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
            });
        }
    });

    document.addEventListener('fullscreenchange', () => {
        const isFullscreen = !!document.fullscreenElement;
        enterIcon.style.display = isFullscreen ? 'none' : 'block';
        exitIcon.style.display = isFullscreen ? 'block' : 'none';
    });
}

async function initMap() {
    // Fetch the site data from our data file
    const response = await fetch('./data/sites.json');
    const siteData = await response.json();

    map = new google.maps.Map(document.getElementById("map"), {
        center: siteData.length > 0 ? siteData[0].position : { lat: 22.28, lng: 114.24 },
        zoom: 15,
        styles: snazzyMapsStyle,
        disableDefaultUI: true,
        zoomControl: true,
        fullscreenControl: false,
    });

    const customMarkerIcon = { url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`<svg width="40px" height="60px" viewBox="0 0 40 60" version="1.1" xmlns="http://www.w3.org/2000/svg"><path d="M20,60 C20,60 0,35 0,20 C0,9 9,0 20,0 S40,9 40,20 C40,35 20,60 20,60Z" fill="#D93636"></path><circle cx="20" cy="20" r="16" fill="white"></circle><path d="M20 12 L12 18 L12 20 L28 20 L28 18 L20 12 M14 22 L14 30 L17 30 L17 22 L14 22 M18.5 22 L18.5 30 L21.5 30 L21.5 22 L18.5 22 M23 22 L23 30 L26 30 L26 22 L23 22" fill="#D93636"></path></svg>`), scaledSize: new google.maps.Size(40, 60), anchor: new google.maps.Point(20, 60) };

    siteData.forEach(site => {
        const marker = new google.maps.Marker({
            position: site.position,
            map: map,
            icon: customMarkerIcon,
            label: { text: site.name, color: '#FFFFFF', fontWeight: 'bold', className: 'marker-label' },
        });

        const infoWindowContent = `<div class="info-window-content"><img src="${site.image}" alt="${site.name}"><div class="info-window-details"><h2>${site.name}</h2><p><strong>💻 Team:</strong> ${site.team}</p><p><strong>📝 Description:</strong> ${site.description}</p><p><strong>📅 Date of Project:</strong> ${site.projectDate}</p><button class="comparison-btn">View Comparison</button></div></div>`;
        const infoWindow = new google.maps.InfoWindow({ content: infoWindowContent });

        google.maps.event.addListener(infoWindow, 'domready', () => {
            const btn = document.querySelector('.info-window-content .comparison-btn');
            if (btn) {
                btn.addEventListener('click', () => openComparisonView(site));
            }
        });

        marker.addListener("click", () => {
            if (activeInfoWindow === infoWindow) {
                activeInfoWindow.close();
                activeInfoWindow = null;
            } else {
                if (activeInfoWindow) { activeInfoWindow.close(); }
                infoWindow.open({ anchor: marker, map, shouldFocus: false });
                activeInfoWindow = infoWindow;
            }
        });
    });

    handleCustomFullscreen();
}