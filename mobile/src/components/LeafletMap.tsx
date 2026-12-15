import React, { useEffect, useMemo, useRef } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { WebView as RNWebView } from 'react-native-webview';
import { colors, radius } from '../theme';

export type MapMarker = { lat: number; lng: number; color: string; label?: string; pulse?: boolean };
export type MapCircle = { lat: number; lng: number; radius: number; color: string };
export type MapLine = { points: [number, number][]; color: string; dashed?: boolean };

type Props = {
  center: { lat: number; lng: number };
  zoom?: number;
  markers?: MapMarker[];
  circles?: MapCircle[];
  lines?: MapLine[];
  fitToContent?: boolean;
  style?: StyleProp<ViewStyle>;
};

// react-native-webview's prop types resolve to `never` under RN 0.88's types; the runtime API is unchanged.
type WebViewHandle = { injectJavaScript: (js: string) => void };
const WebView = RNWebView as unknown as React.ComponentType<any>;

/**
 * Leaflet + OpenStreetMap inside a WebView: the same map stack the web portal
 * uses, and it needs no Google Maps API key on Android.
 */
export function LeafletMap({ center, zoom = 14, markers = [], circles = [], lines = [], fitToContent = true, style }: Props) {
  const ref = useRef<WebViewHandle>(null);
  const loaded = useRef(false);
  const payload = JSON.stringify({ center, zoom, markers, circles, lines, fit: fitToContent });

  // The HTML is built once; later changes are pushed in with injectJavaScript.
  const html = useMemo(() => buildHtml(payload), []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (loaded.current) ref.current?.injectJavaScript(`window.render(${payload}); true;`);
  }, [payload]);

  return (
    <View style={[styles.wrap, style]}>
      <WebView
        ref={ref}
        originWhitelist={['*']}
        source={{ html }}
        style={{ backgroundColor: colors.surfaceAlt }}
        onLoadEnd={() => {
          loaded.current = true;
          ref.current?.injectJavaScript(`window.render(${payload}); true;`);
        }}
        javaScriptEnabled
        scrollEnabled={false}
        setSupportMultipleWindows={false}
      />
    </View>
  );
}

function buildHtml(initial: string) {
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body,#map{margin:0;height:100%;background:#ECEAE5}
.leaflet-control-attribution{font-size:9px;background:rgba(255,255,255,.7)!important;color:#888}
.leaflet-control-attribution a{color:#777}
.pin{border-radius:50%;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.25)}
.pulse{animation:p 1.6s infinite}@keyframes p{0%{box-shadow:0 0 0 0 rgba(62,99,221,.45)}100%{box-shadow:0 0 0 16px rgba(62,99,221,0)}}
.leaflet-tooltip{background:#fff;color:#121212;border:0;border-radius:999px;padding:4px 10px;box-shadow:0 4px 14px rgba(0,0,0,.12);font:500 12px sans-serif}
.leaflet-tooltip:before{display:none}</style></head><body><div id="map"></div><script>
var map=L.map('map',{zoomControl:false,attributionControl:true});
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(map);
var layer=L.layerGroup().addTo(map);
window.render=function(d){layer.clearLayers();var b=[];
(d.circles||[]).forEach(function(c){L.circle([c.lat,c.lng],{radius:c.radius,color:c.color,weight:1,fillOpacity:.15}).addTo(layer);b.push([c.lat,c.lng]);});
(d.lines||[]).forEach(function(l){L.polyline(l.points,{color:l.color,weight:4,opacity:.9,dashArray:l.dashed?'8 8':null}).addTo(layer);l.points.forEach(function(p){b.push(p)});});
(d.markers||[]).forEach(function(m){var s=m.pulse?18:15;var i=L.divIcon({className:'',html:'<div class="pin'+(m.pulse?' pulse':'')+'" style="width:'+s+'px;height:'+s+'px;background:'+m.color+'"></div>',iconSize:[s,s],iconAnchor:[s/2,s/2]});
var mk=L.marker([m.lat,m.lng],{icon:i}).addTo(layer);if(m.label)mk.bindTooltip(m.label,{direction:'top',offset:[0,-8]});b.push([m.lat,m.lng]);});
if(d.fit&&b.length>1){map.fitBounds(L.latLngBounds(b).pad(.3),{maxZoom:15});}else{map.setView([d.center.lat,d.center.lng],d.zoom);}};
window.render(${initial});
</script></body></html>`;
}

const styles = StyleSheet.create({
  wrap: { height: 260, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surfaceAlt },
});
