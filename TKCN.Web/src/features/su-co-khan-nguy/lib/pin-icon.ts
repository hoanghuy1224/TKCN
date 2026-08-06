import L from 'leaflet'

// Icon ghim (pin) vẽ bằng SVG inline (divIcon) — cùng kỹ thuật với createAirportIcon
// của features/ban-do: tránh lỗi đường dẫn ảnh marker-icon.png mặc định của Leaflet
// khi dùng chung với bundler (Vite).
export function createPinIcon(color: string) {
  return L.divIcon({
    className: 'tkcn-pin-icon',
    html: `<span style="
        display:block;width:26px;height:26px;
        border-radius:9999px 9999px 9999px 0;
        transform:rotate(-45deg);
        background:${color};border:2px solid white;
        box-shadow:0 1px 4px rgba(0,0,0,.45);
      ">
        <span style="
          display:block;margin:8px 0 0 8px;
          width:8px;height:8px;border-radius:9999px;background:white;
        "></span>
      </span>`,
    iconSize: [26, 26],
    iconAnchor: [13, 26],
    popupAnchor: [0, -26],
  })
}
