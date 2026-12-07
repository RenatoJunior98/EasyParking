var mymap = L.map('mapid').setView([38.727168, -9.156047], 14);

var markersLayer = L.layerGroup();
var routingLayer = L.layerGroup();
mymap.addLayer(markersLayer);

// OpenStreetMap tiles: no API key needed (replaces the old hardcoded Mapbox token).
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  maxZoom: 19,
}).addTo(mymap);

L.esri.Geocoding.geosearch().addTo(mymap);

// ---- directions (GraphHopper) ----
// The key is served by /api/config from the GRAPHHOPPER_KEY env var instead of being
// hardcoded. Without a key, directions are simply disabled.

var ghRoutingPromise = fetch('/api/config')
  .then(function (res) { return res.json(); })
  .then(function (cfg) {
    if (!cfg.graphhopperKey || typeof GraphHopper === 'undefined') return null;
    return new GraphHopper.Routing({
      key: cfg.graphhopperKey,
      host: 'https://graphhopper.com/api/1/',
      vehicle: 'car',
      elevation: false,
    });
  })
  .catch(function () { return null; });

var markerRota;

async function getDirecoes(latParque, longParque) {
  var ghRouting = await ghRoutingPromise;
  if (!ghRouting) return;
  mymap.on('click', function (e) {
    if (ghRouting.points.length > 1) {
      ghRouting.clearPoints();
      routingLayer.clearLayers();
      mymap.removeLayer(markerRota);
    }
    ghRouting.addPoint(new GHInput(e.latlng.lat, e.latlng.lng));
    ghRouting.addPoint(new GHInput(latParque, longParque));
    markerRota = L.marker([e.latlng.lat, e.latlng.lng]).addTo(mymap);

    routingLayer = L.geoJson(null, { style: { color: '#00cc33', weight: 5, opacity: 0.7 } }).addTo(mymap);

    ghRouting
      .doRequest()
      .then(function (json) {
        routingLayer.addData({ type: 'Feature', geometry: json.paths[0].points });
      })
      .catch(function (err) {
        console.log('Routing error: ' + err.message);
      });
  });
}

// ---- markers ----

function parquesMarkers(lat, long, nome, parqueID) {
  // Build the popup with DOM APIs so the park name is treated as text, not HTML.
  var button = document.createElement('input');
  button.type = 'button';
  button.className = 'markerInput';
  button.value = nome;
  button.addEventListener('click', function () { selecionarMarkerParque(parqueID); });
  markersLayer.addLayer(L.marker([lat, long]).bindPopup(button));
}

function parquesMarkersInfo(lat, long) {
  markersLayer.addLayer(L.marker([lat, long]));
}

function selecionarMarkerParque(parqueID) {
  sessionStorage.setItem('parqueID', parqueID);
  window.location = 'infoParque.html';
}

function clearMarker() {
  markersLayer.clearLayers();
}
