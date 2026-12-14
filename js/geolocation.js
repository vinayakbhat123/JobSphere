/**
 * JobSphere - Location Detection Helper
 * Handles the hero location detect button (#geo-btn), matching user coordinates
 * to nearest supported tech hubs or falling back gracefully to Remote.
 */
(function (root) {
  'use strict';

  var CITY_COORDS = [
    { key: 'blr', label: 'Bengaluru, KA', lat: 12.9716, lon: 77.5946 },
    { key: 'hyd', label: 'Hyderabad, TS', lat: 17.385, lon: 78.4867 },
    { key: 'pune', label: 'Pune, MH', lat: 18.5204, lon: 73.8567 },
    { key: 'mumbai', label: 'Mumbai, MH', lat: 19.076, lon: 72.8777 },
    { key: 'delhi', label: 'Delhi NCR / Gurgaon', lat: 28.6139, lon: 77.209 },
    { key: 'sf', label: 'San Francisco, CA', lat: 37.7749, lon: -122.4194 },
    { key: 'london', label: 'London, UK', lat: 51.5072, lon: -0.1276 }
  ];

  function distanceSq(lat1, lon1, lat2, lon2) {
    var dLat = lat1 - lat2;
    var dLon = lon1 - lon2;
    return dLat * dLat + dLon * dLon;
  }

  function findNearestLocationKey(lat, lon) {
    var best = CITY_COORDS[0];
    var bestDist = Infinity;
    for (var i = 0; i < CITY_COORDS.length; i++) {
      var dist = distanceSq(lat, lon, CITY_COORDS[i].lat, CITY_COORDS[i].lon);
      if (dist < bestDist) {
        bestDist = dist;
        best = CITY_COORDS[i];
      }
    }
    // If far from all listed cities (> ~8 degrees), suggest Remote
    return bestDist > 64 ? 'remote' : best.key;
  }

  function initGeolocation() {
    if (typeof document === 'undefined') return;
    var geoBtn = document.getElementById('geo-btn');
    var locationSelect = document.getElementById('location-select');
    if (!geoBtn || !locationSelect) return;

    geoBtn.addEventListener('click', function () {
      if (!navigator.geolocation) {
        locationSelect.value = 'remote';
        locationSelect.dispatchEvent(new Event('change', { bubbles: true }));
        return;
      }

      geoBtn.classList.add('loading');
      geoBtn.disabled = true;

      navigator.geolocation.getCurrentPosition(
        function (pos) {
          geoBtn.classList.remove('loading');
          geoBtn.disabled = false;
          var key = findNearestLocationKey(pos.coords.latitude, pos.coords.longitude);
          locationSelect.value = key;
          locationSelect.dispatchEvent(new Event('change', { bubbles: true }));
        },
        function () {
          geoBtn.classList.remove('loading');
          geoBtn.disabled = false;
          locationSelect.value = 'remote';
          locationSelect.dispatchEvent(new Event('change', { bubbles: true }));
        },
        { timeout: 6000 }
      );
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initGeolocation);
    } else {
      initGeolocation();
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { findNearestLocationKey: findNearestLocationKey };
  }
})(typeof window !== 'undefined' ? window : globalThis);
