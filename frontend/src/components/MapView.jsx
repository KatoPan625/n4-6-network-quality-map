import React, { useEffect, useRef } from 'react'
import L from 'leaflet'
import {
  getKpiFillColor,
  getKpiStrokeStyle,
  formatKpiDisplay,
  getStatusBadge,
  getQualityLevelName,
  isQualityKpi,
  COLORS,
} from '../utils/colorScale'

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]))

function buildTooltipHtml(feature, item, kpiMeta, level, periodType) {
  const props = feature.properties || {}
  const code = props.region_code
  const name = props.region_name

  const formattedVal = formatKpiDisplay(item, kpiMeta)
  const badge = getStatusBadge(item, periodType)
  const qualityName = getQualityLevelName(item, kpiMeta)

  return `
    <div class="map-tooltip">
      <div class="tooltip-title"><strong>${esc(name)}</strong> <span class="tooltip-code">(${esc(code)})</span></div>
      <div class="tooltip-row">
        <span>Giá trị:</span>
        <strong class="tooltip-val">${esc(formattedVal)}</strong>
      </div>
      ${
        item && item.value !== null && isQualityKpi(kpiMeta) && qualityName
          ? `<div class="tooltip-row">
              <span>Chất lượng:</span>
              <span class="badge" style="background:${getKpiFillColor(item, kpiMeta)}">${esc(qualityName)}</span>
            </div>`
          : ''
      }
      <div class="tooltip-row">
        <span>Trạng thái:</span>
        <span class="tooltip-status" style="color:${badge.color}">● ${esc(badge.label)}</span>
      </div>
      ${
        item?.reason === 'no_positive_traffic'
          ? `<div class="tooltip-warning">⚠️ Vùng không có lưu lượng, không tính được trung bình trọng số</div>`
          : ''
      }
      ${
        item?.status === 'partial'
          ? `<div class="tooltip-warning">⚠️ Thiếu một phần cell trong kỳ báo cáo (viền nét đứt)</div>`
          : ''
      }
      ${
        level === 'province' && code === '79'
          ? `<div class="tooltip-drilldown">🔍 Nhấp để xem 168 phường/xã TP.HCM</div>`
          : `<div class="tooltip-hint">👉 Nhấp để xem biểu đồ chuỗi thời gian</div>`
      }
    </div>
  `
}

export default function MapView({
  geoJsonData,
  kpiItemsMap,
  kpiMeta,
  level,
  periodType,
  focusedRegion,
  onSelectRegion,
  onDrillDownWard,
  onBackToProvince,
}) {
  const mapContainerRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const geoJsonLayerRef = useRef(null)
  const highlightLayerRef = useRef(null)

  // Lưu giá trị mới nhất trong ref để tránh stale closure và giữ nguyên góc nhìn khi đổi KPI/giờ
  const kpiMapRef = useRef(kpiItemsMap)
  const kpiMetaRef = useRef(kpiMeta)
  const levelRef = useRef(level)
  const periodTypeRef = useRef(periodType)
  const focusedRegionRef = useRef(focusedRegion)
  const onSelectRegionRef = useRef(onSelectRegion)
  const onDrillDownWardRef = useRef(onDrillDownWard)

  useEffect(() => {
    periodTypeRef.current = periodType
    focusedRegionRef.current = focusedRegion
    onSelectRegionRef.current = onSelectRegion
    onDrillDownWardRef.current = onDrillDownWard
  }, [periodType, focusedRegion, onSelectRegion, onDrillDownWard])

  // 1. Khởi tạo Leaflet Map (chỉ chạy 1 lần khi mount)
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return

    const map = L.map(mapContainerRef.current, {
      center: [16.0, 106.0],
      zoom: 6,
      minZoom: 5,
      maxZoom: 18,
    })

    // Lớp nền OpenStreetMap
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> | Ranh giới: <a href="https://sapnhap.bando.com.vn" target="_blank">sapnhap.bando.com.vn (Bộ NN&MT)</a>, CC BY-NC 4.0',
    }).addTo(map)

    // Pane riêng cho viền nổi từ bảng xếp hạng để không bắt sự kiện chuột và không mất khi đổi KPI/giờ
    const highlightPane = map.createPane('rankings-highlight')
    highlightPane.style.zIndex = '450'
    highlightPane.style.pointerEvents = 'none'

    mapInstanceRef.current = map

    return () => {
      highlightLayerRef.current = null
      map.remove()
      mapInstanceRef.current = null
    }
  }, [])

  // 2. Effect 1: Chỉ chạy khi geoJsonData hoặc level thay đổi để dựng lại layer và fitBounds
  useEffect(() => {
    const map = mapInstanceRef.current
    levelRef.current = level
    if (!map) return

    // Gỡ lớp cũ trước: chưa có ranh giới đúng cấp thì không để lại lớp cấp trước còn bấm được
    if (geoJsonLayerRef.current) {
      map.removeLayer(geoJsonLayerRef.current)
      geoJsonLayerRef.current = null
    }
    if (!geoJsonData) return

    const styleFeature = (feature) => {
      const code = feature.properties?.region_code
      const item = kpiMapRef.current?.[code]
      const strokeStyle = getKpiStrokeStyle(item)
      const fillColor = getKpiFillColor(item, kpiMetaRef.current)

      return {
        fillColor,
        fillOpacity: 0.72,
        weight: strokeStyle.weight,
        color: strokeStyle.color,
        dashArray: strokeStyle.dashArray,
      }
    }

    const onEachFeature = (feature, layer) => {
      const code = feature.properties?.region_code

      // Hàm tooltip động luôn đọc từ ref để phản ánh dữ liệu KPI mới nhất
      layer.bindTooltip(
        () =>
          buildTooltipHtml(
            feature,
            kpiMapRef.current?.[code],
            kpiMetaRef.current,
            levelRef.current,
            periodTypeRef.current
          ),
        {
          sticky: true,
          className: 'custom-leaflet-tooltip',
          direction: 'auto',
        }
      )

      layer.on({
        mouseover: (e) => {
          const l = e.target
          l.setStyle({
            weight: 3,
            color: COLORS.highlight,
            fillOpacity: 0.88,
          })
          if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
            l.bringToFront()
          }
        },
        mouseout: (e) => {
          geoJsonLayerRef.current?.resetStyle(e.target)
        },
        click: () => {
          // Khi ở cấp tỉnh và click vào TP.HCM ('79') -> drill-down sang 168 phường/xã
          if (levelRef.current === 'province' && code === '79') {
            onDrillDownWardRef.current?.()
            return
          }
          onSelectRegionRef.current?.(feature)
        },
      })
    }

    const geoJsonLayer = L.geoJSON(geoJsonData, {
      style: styleFeature,
      onEachFeature,
    }).addTo(map)

    geoJsonLayerRef.current = geoJsonLayer

    // Nếu đang chờ phóng tới một vùng từ bảng xếp hạng ở đúng cấp này thì nhường cho effect highlight
    const pendingFocus =
      focusedRegionRef.current &&
      focusedRegionRef.current.level === level &&
      geoJsonData.features?.some(
        (f) => f.properties?.region_code === focusedRegionRef.current.regionCode
      )

    if (!pendingFocus) {
      try {
        const bounds = geoJsonLayer.getBounds()
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [20, 20], maxZoom: level === 'ward' ? 13 : 8 })
        }
      } catch (e) {
        console.warn('Không thể fitBounds:', e)
      }
    }
  }, [geoJsonData, level])

  // 3. Effect 2: Chỉ cập nhật màu, viền và tooltip trên layer hiện có khi KPI/giờ thay đổi
  useEffect(() => {
    kpiMapRef.current = kpiItemsMap
    kpiMetaRef.current = kpiMeta

    const geoJsonLayer = geoJsonLayerRef.current
    if (!geoJsonLayer) return

    geoJsonLayer.setStyle((feature) => {
      const code = feature.properties?.region_code
      const item = kpiItemsMap?.[code]
      const strokeStyle = getKpiStrokeStyle(item)
      const fillColor = getKpiFillColor(item, kpiMeta)

      return {
        fillColor,
        fillOpacity: 0.72,
        weight: strokeStyle.weight,
        color: strokeStyle.color,
        dashArray: strokeStyle.dashArray,
      }
    })

    // Cập nhật nội dung nếu tooltip đang mở
    geoJsonLayer.eachLayer((layer) => {
      if (layer.getTooltip?.() && layer.isTooltipOpen?.()) {
        layer.getTooltip().update()
      }
    })
  }, [kpiItemsMap, kpiMeta, periodType])

  // 4. Effect 3: Viền nổi và phóng tới vùng được chọn từ bảng xếp hạng (chạy sau Effect 1 dựng lớp)
  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map) return

    if (highlightLayerRef.current) {
      map.removeLayer(highlightLayerRef.current)
      highlightLayerRef.current = null
    }

    if (!focusedRegion || !geoJsonData || focusedRegion.level !== level) return

    const targetFeature = geoJsonData.features?.find(
      (f) => f.properties?.region_code === focusedRegion.regionCode
    )
    if (!targetFeature) return

    const highlightLayer = L.geoJSON(targetFeature, {
      pane: 'rankings-highlight',
      interactive: false,
      style: {
        color: COLORS.highlight,
        weight: 4,
        opacity: 1,
        fill: false,
        dashArray: null,
      },
    }).addTo(map)
    highlightLayerRef.current = highlightLayer

    try {
      const bounds = highlightLayer.getBounds()
      if (bounds.isValid()) {
        const mapSize = map.getSize()
        const isSideDrawer = window.innerWidth >= 780
        const leftPad = isSideDrawer ? 40 : 20
        const topPad = isSideDrawer ? 60 : Math.min(48, Math.round(mapSize.y * 0.12))
        const rightPad = isSideDrawer ? 460 : 20
        const bottomPad = isSideDrawer
          ? mapSize.x < 1080
            ? 58
            : 40
          : Math.min(
              Math.round(mapSize.y * 0.6) + 28,
              Math.max(20, mapSize.y - topPad - 40)
            )
        map.stop()
        map.flyToBounds(bounds, {
          paddingTopLeft: [leftPad, topPad],
          paddingBottomRight: [rightPad, bottomPad],
          maxZoom: level === 'ward' ? 14 : 9,
          duration: 0.6,
        })
      }
    } catch (e) {
      console.warn('Không thể flyToBounds:', e)
    }
  }, [focusedRegion, geoJsonData, level])

  const handleOpenHcmChart = () => {
    const hcmFeature =
      level === 'province'
        ? geoJsonData?.features?.find((f) => f.properties?.region_code === '79')
        : null

    onSelectRegion(
      hcmFeature || {
        properties: {
          region_code: '79',
          region_name: 'Thành phố Hồ Chí Minh',
          region_level: 'province',
          parent_code: null,
        },
      }
    )
  }

  return (
    <div className="map-view-wrapper">
      {/* Thanh điều hướng góc trên trái: xem biểu đồ TP.HCM cấp tỉnh & quay lại từ cấp phường */}
      <div className="map-nav-overlay">
        {level === 'ward' && (
          <>
            <button className="btn-back-province" onClick={onBackToProvince}>
              ⬅ Quay lại cấp Tỉnh / Thành phố (34 vùng)
            </button>
            <span className="current-view-badge">Đang xem: 168 Phường / Xã TP.HCM</span>
          </>
        )}
        <button
          className="btn-hcm-chart"
          onClick={handleOpenHcmChart}
          title="Xem biểu đồ chuỗi thời gian toàn TP.HCM (mã 79)"
        >
          📊 Biểu đồ TP.HCM
        </button>
      </div>

      {/* Container bản đồ Leaflet */}
      <div id="map-container" ref={mapContainerRef} className="leaflet-map-container" />
    </div>
  )
}
