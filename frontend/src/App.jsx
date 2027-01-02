import React, { useState, useEffect, useMemo } from 'react'
import FilterBar from './components/FilterBar'
import MapView from './components/MapView'
import Legend from './components/Legend'
import RegionModal from './components/RegionModal'
import RankingsPanel from './components/RankingsPanel'
import ExportPopover from './components/ExportPopover'
import CompareView from './components/CompareView'
import { fetchKpis, fetchSources, fetchRegions, fetchKpiValues } from './api/client'
import { getLatestUpdatedAt, isQualityKpi } from './utils/colorScale'
import {
  getSourceTimeBounds,
  getDefaultAtForSource,
  isAtWithinBounds,
  clampAtToBounds,
} from './utils/timeRange'
import './App.css'

export default function App() {
  // Dữ liệu danh mục
  const [kpis, setKpis] = useState([])
  const [sources, setSources] = useState([])
  const [selectedKpi, setSelectedKpi] = useState('cssr')
  const [selectedSource, setSelectedSource] = useState('')

  // Trạng thái bộ lọc
  const [level, setLevel] = useState('province') // 'province' | 'ward'
  const [periodType, setPeriodType] = useState('hour') // 'hour' | 'day'
  const [at, setAt] = useState('') // Khởi tạo theo nguồn mặc định từ API

  // Dữ liệu hiển thị bản đồ & trạng thái tải/lỗi tách riêng
  const [geoJsonState, setGeoJsonState] = useState({ level: null, data: null })
  const [loadingGeoJson, setLoadingGeoJson] = useState(true)
  const [geoJsonError, setGeoJsonError] = useState(null)

  const [kpiResult, setKpiResult] = useState({ key: null, data: null, error: null })

  const [initializing, setInitializing] = useState(true)
  const [initError, setInitError] = useState(null)

  // Vùng được chọn để xem biểu đồ chi tiết
  const [selectedRegion, setSelectedRegion] = useState(null)

  // Trạng thái drawer bên phải ('rankings' | 'gaps' | null) và vùng đang phóng tới trên bản đồ
  const [drawerTab, setDrawerTab] = useState(null)
  const [isExportOpen, setIsExportOpen] = useState(false)
  const [compareConfig, setCompareConfig] = useState(null)
  const [focusedRegion, setFocusedRegion] = useState(null)
  const isDrawerOpen = drawerTab !== null
  const isRankingsOpen = drawerTab === 'rankings'
  const isDataGapsOpen = drawerTab === 'gaps'

  // Chuẩn hóa định dạng `at`: ngày YYYY-MM-DD, giờ YYYY-MM-DDTHH:00
  const cleanAt =
    periodType === 'day'
      ? at.substring(0, 10)
      : at.length === 16
        ? `${at.substring(0, 13)}:00`
        : at

  // Chỉ dùng phản hồi khớp bộ lọc đang chọn, để số cũ không hiện dưới tên KPI/nguồn/giờ mới
  const requestKey =
    selectedKpi && at && selectedSource
      ? `${selectedKpi}|${cleanAt}|${level}|${periodType}|${selectedSource}`
      : null
  const isCurrentResult = requestKey !== null && kpiResult.key === requestKey
  const kpiResponse = isCurrentResult ? kpiResult.data : null
  const kpiError = isCurrentResult ? kpiResult.error : null
  const loadingKpi = requestKey ? !isCurrentResult : initializing

  const isLoading = loadingGeoJson || loadingKpi
  const geoJsonData = geoJsonState.level === level ? geoJsonState.data : null
  const errorMessages = [initError, geoJsonError, kpiError].filter(Boolean)

  // Nguồn dữ liệu hiện tại & biên thời gian [period_from, period_to)
  const currentSourceMeta = useMemo(() => {
    return sources.find((s) => s.source_code === selectedSource) || kpiResponse?.source
  }, [sources, selectedSource, kpiResponse])

  const timeBounds = useMemo(() => getSourceTimeBounds(currentSourceMeta), [currentSourceMeta])

  // 1. Tải danh mục KPI và danh sách Nguồn khi khởi động
  useEffect(() => {
    let isMounted = true

    Promise.all([fetchKpis(), fetchSources()])
      .then(([kpiList, sourceList]) => {
        if (!isMounted) return
        setKpis(kpiList)
        setSources(sourceList)
        setInitError(null)

        if (kpiList.length > 0) {
          setSelectedKpi((prev) =>
            kpiList.some((k) => k.kpi_code === prev) ? prev : kpiList[0].kpi_code
          )
        }

        // Tự động chọn nguồn có is_default: true từ API (fallback phần tử đầu tiên)
        const defaultSource = sourceList.find((s) => s.is_default) || sourceList[0]
        if (defaultSource) {
          setSelectedSource(defaultSource.source_code)
          setAt((prevAt) => {
            if (prevAt) return prevAt
            return getDefaultAtForSource(defaultSource, 'hour')
          })
        }
      })
      .catch((err) => {
        if (!isMounted) return
        console.error('Lỗi khởi tạo:', err)
        setInitError('Không thể kết nối đến Backend: ' + err.message)
      })
      .finally(() => {
        if (isMounted) setInitializing(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  // 2. Tải GeoJSON khi thay đổi cấp hành chính (tỉnh <-> phường)
  useEffect(() => {
    let isMounted = true

    fetchRegions(level, 0.001)
      .then((data) => {
        if (!isMounted) return
        setGeoJsonState({ level, data })
        setGeoJsonError(null)
        setLoadingGeoJson(false)
      })
      .catch((err) => {
        if (!isMounted) return
        console.error('Lỗi tải GeoJSON:', err)
        setGeoJsonError(`Lỗi tải ranh giới ${level}: ${err.message}`)
        setLoadingGeoJson(false)
      })

    return () => {
      isMounted = false
    }
  }, [level])

  // 3. Tải giá trị KPI khi bộ lọc thay đổi
  useEffect(() => {
    if (!requestKey) return

    let isMounted = true

    fetchKpiValues({
      kpi: selectedKpi,
      at: cleanAt,
      level,
      periodType,
      source: selectedSource,
    })
      .then((res) => {
        if (!isMounted) return
        setKpiResult({ key: requestKey, data: res, error: null })
      })
      .catch((err) => {
        if (!isMounted) return
        console.error('Lỗi tải KPI values:', err)
        setKpiResult({
          key: requestKey,
          data: null,
          error: `Lỗi tải số liệu KPI: ${err.message}`,
        })
      })

    return () => {
      isMounted = false
      // Xóa kết quả cũ để quay lại bộ lọc trước không hiện lại lỗi cũ trong lúc tải
      setKpiResult({ key: null, data: null, error: null })
    }
  }, [selectedKpi, cleanAt, level, periodType, selectedSource, requestKey])

  // Tạo map tra cứu nhanh region_code -> item
  const kpiItemsMap = useMemo(() => {
    if (!kpiResponse?.items) return {}
    const map = {}
    for (const item of kpiResponse.items) {
      map[item.region_code] = item
    }
    return map
  }, [kpiResponse])

  // Thông tin KPI hiện tại
  const currentKpiMeta = useMemo(() => {
    return kpis.find((k) => k.kpi_code === selectedKpi) || kpiResponse?.kpi
  }, [kpis, selectedKpi, kpiResponse])
  const canOpenRankings = isQualityKpi(currentKpiMeta)

  // Duyệt toàn bộ danh sách items để lấy mốc updated_at mới nhất khác null
  const latestUpdatedAt = useMemo(() => {
    return getLatestUpdatedAt(kpiResponse?.items)
  }, [kpiResponse])

  // Handlers cập nhật bộ lọc, trạng thái tải ranh giới và giới hạn thời gian
  const handleChangeLevel = (newLevel) => {
    if (newLevel === level) return
    setFocusedRegion(null)
    setLevel(newLevel)
    setLoadingGeoJson(true)
    setGeoJsonError(null)
  }

  const handleToggleRankings = () => {
    if (drawerTab === 'rankings') {
      setDrawerTab(null)
      setFocusedRegion(null)
    } else {
      setFocusedRegion(null)
      setDrawerTab('rankings')
    }
  }

  const handleToggleDataGaps = () => {
    if (drawerTab === 'gaps') {
      setDrawerTab(null)
      setFocusedRegion(null)
    } else {
      setFocusedRegion(null)
      setDrawerTab('gaps')
    }
  }

  const handleChangeDrawerTab = (nextTab) => {
    if (nextTab === drawerTab) return
    setFocusedRegion(null)
    setDrawerTab(nextTab)
  }

  const handleCloseRankings = () => {
    setDrawerTab(null)
    setFocusedRegion(null)
  }

  const handleFocusRankedRegion = (regionCode, targetLevel) => {
    setFocusedRegion((prev) => ({
      regionCode,
      level: targetLevel,
      seq: (prev?.seq ?? 0) + 1,
    }))
    if (targetLevel !== level) {
      setLevel(targetLevel)
      setLoadingGeoJson(true)
      setGeoJsonError(null)
    }
  }

  const handleChangePeriodType = (newType) => {
    if (newType === periodType) return
    setPeriodType(newType)

    if (!at) {
      setAt(getDefaultAtForSource(currentSourceMeta, newType))
      return
    }

    const nextRaw =
      newType === 'day'
        ? at.substring(0, 10)
        : at.includes('T')
          ? at
          : `${at.substring(0, 10)}T20:00`
    setAt(clampAtToBounds(nextRaw, timeBounds, newType))
  }

  const handleChangeAt = (newAt) => {
    setAt(clampAtToBounds(newAt, timeBounds, periodType))
  }

  const handleChangeSource = (newSourceCode) => {
    setSelectedSource(newSourceCode)

    const nextSourceMeta = sources.find((s) => s.source_code === newSourceCode)
    const nextBounds = getSourceTimeBounds(nextSourceMeta)
    if (nextBounds && !isAtWithinBounds(at, nextBounds, periodType)) {
      // Mốc thời gian hiện tại nằm ngoài khoảng của nguồn mới -> đưa về mốc ban đầu hợp lệ
      setAt(getDefaultAtForSource(nextSourceMeta, periodType))
    }
  }

  const handleDismissErrors = () => {
    setInitError(null)
    setGeoJsonError(null)
    setKpiResult((prev) => ({ ...prev, error: null }))
  }

  return (
    <div className="app-container">
      {/* Thanh công cụ lọc */}
      <FilterBar
        kpis={kpis}
        selectedKpi={selectedKpi}
        onSelectKpi={setSelectedKpi}
        level={level}
        onChangeLevel={handleChangeLevel}
        periodType={periodType}
        onChangePeriodType={handleChangePeriodType}
        at={at}
        onChangeAt={handleChangeAt}
        timeBounds={timeBounds}
        sources={sources}
        selectedSource={selectedSource}
        onChangeSource={handleChangeSource}
        loading={isLoading}
        isRankingsOpen={isRankingsOpen}
        canOpenRankings={canOpenRankings}
        onToggleRankings={handleToggleRankings}
        isDataGapsOpen={isDataGapsOpen}
        onToggleDataGaps={handleToggleDataGaps}
        isExportOpen={isExportOpen}
        onToggleExport={() => setIsExportOpen((open) => !open)}
        isCompareOpen={Boolean(compareConfig)}
        onOpenCompare={() =>
          setCompareConfig({
            kpi: selectedKpi,
            level,
            periodType,
            at: cleanAt,
            regionCode: '',
          })
        }
      />

      {/* Thông báo lỗi gộp nếu có (không ghi đè lẫn nhau) */}
      {errorMessages.length > 0 && (
        <div className="error-banner">
          <div className="error-list">
            {errorMessages.map((msg, idx) => (
              <div key={idx}>⚠️ {msg}</div>
            ))}
          </div>
          <button className="error-close-btn" onClick={handleDismissErrors}>
            ✕
          </button>
        </div>
      )}

      {/* Khu vực Bản đồ + Chú giải */}
      <main className={`main-content ${isDrawerOpen ? 'rankings-open' : ''}`}>
        <MapView
          geoJsonData={geoJsonData}
          kpiItemsMap={kpiItemsMap}
          kpiMeta={currentKpiMeta}
          level={level}
          periodType={periodType}
          focusedRegion={focusedRegion}
          onSelectRegion={setSelectedRegion}
          onDrillDownWard={() => handleChangeLevel('ward')}
          onBackToProvince={() => handleChangeLevel('province')}
        />

        {/* Chú giải góc bản đồ (thỏa mãn tiêu chí nghiệm thu) */}
        <Legend
          kpiMeta={currentKpiMeta}
          periodAt={kpiResponse?.period?.at || at}
          updatedAt={latestUpdatedAt}
          sourceMeta={currentSourceMeta}
        />

        {isExportOpen && (
          <ExportPopover
            kpis={kpis}
            initialKpi={selectedKpi}
            initialLevel={level}
            initialPeriodType={periodType}
            sourceMeta={currentSourceMeta}
            selectedSource={selectedSource}
            isModalOpen={Boolean(selectedRegion || compareConfig)}
            onClose={() => setIsExportOpen(false)}
          />
        )}

        {isDrawerOpen && (
          <RankingsPanel
            activeTab={drawerTab}
            onChangeTab={handleChangeDrawerTab}
            kpiMeta={currentKpiMeta}
            selectedKpi={selectedKpi}
            sourceMeta={currentSourceMeta}
            selectedSource={selectedSource}
            mapLevel={level}
            focusedRegion={focusedRegion}
            isModalOpen={Boolean(selectedRegion || isExportOpen || compareConfig)}
            onFocusRegion={handleFocusRankedRegion}
            onOpenDetail={setSelectedRegion}
            onClose={handleCloseRankings}
          />
        )}
      </main>

      {/* Modal biểu đồ chuỗi thời gian khi click vùng */}
      {selectedRegion && (
        <RegionModal
          region={selectedRegion}
          kpiList={kpis}
          currentKpi={selectedKpi}
          currentPeriodType={periodType}
          currentAt={cleanAt}
          currentAtItem={
            selectedRegion.properties?.region_level === level
              ? kpiItemsMap[selectedRegion.properties?.region_code]
              : null
          }
          currentSource={selectedSource}
          sourceMeta={currentSourceMeta}
          onCompareRegion={(cfg) => {
            setSelectedRegion(null)
            setCompareConfig({
              kpi: cfg.kpi,
              level: cfg.level,
              periodType: cfg.periodType,
              at: cleanAt,
              regionCode: cfg.regionCode,
            })
          }}
          onClose={() => setSelectedRegion(null)}
        />
      )}

      {/* Modal so sánh hai mốc thời gian (#50) */}
      {compareConfig && (
        <CompareView
          kpis={kpis}
          initialKpi={compareConfig.kpi}
          initialLevel={compareConfig.level}
          initialPeriodType={compareConfig.periodType}
          initialAt={compareConfig.at}
          initialRegionCode={compareConfig.regionCode}
          sourceMeta={currentSourceMeta}
          selectedSource={selectedSource}
          onClose={() => setCompareConfig(null)}
        />
      )}
    </div>
  )
}
