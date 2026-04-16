import { Download, Save, FolderOpen, Search, Trash2, RotateCcw, ChevronUp, ChevronDown } from 'lucide-react';
import bbox from '@turf/bbox';
import { useState, useRef, useEffect } from 'react';
import Uploader from './Uploader';
import { exportToSVG } from '../utils/export';
import { saveProject, loadProject } from '../utils/project';
import coatOfArms from '../assets/coat_of_arms.png';

const ACCENT_COLORS = [
    { name: 'Turquoise', hex: '#4EC3C6' },
    { name: 'Emerald', hex: '#2ECC71' },
    { name: 'Ocean', hex: '#3498DB' },
    { name: 'Amethyst', hex: '#9B59B6' },
    { name: 'Amber', hex: '#F39C12' }
];

const UIOverlay = ({ 
    basemap, setBasemap, 
    showRfborders, setShowRfborders, 
    layers, setLayers, 
    mapCenter, setMapCenter,
    mapZoom, setMapZoom,
    mapRotation, setMapRotation, 
    onSearchRegion, setActiveBounds, 
    useKmlColors, setUseKmlColors, 
    showDarkening, setShowDarkening,
    showNeighborBorders, setShowNeighborBorders,
    showHighways, setShowHighways,
    accentColor, setAccentColor,
    viewportVersion, setViewportVersion
}) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [suggestions, setSuggestions] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(false);

    const searchTimeout = useRef(null);

    const handleInput = (e) => {
        const val = e.target.value;
        setSearchQuery(val);

        if (searchTimeout.current) clearTimeout(searchTimeout.current);
        
        searchTimeout.current = setTimeout(() => {
            fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(val)}&countrycodes=RU&format=json&limit=5&accept-language=ru`)
                .then(res => res.json())
                .then(data => {
                    setSuggestions(data);
                    setIsSearching(false);
                })
                .catch(() => setIsSearching(false));
        }, 500);
    };

    const selectSuggestion = (sug) => {
        setSearchQuery('');
        setSuggestions([]);
        onSearchRegion(sug.display_name);
    };

    const calculateRotationTransform = () => {
        return `rotate(${mapRotation}deg)`;
    };

    const changeBasemap = (val) => {
        setBasemap(val);
        window.__activeBasemap = val;
        if (val === 'yandex') setMapRotation(0); // Base map is always North-Up
    };

    useEffect(() => {
        const root = document.documentElement;
        root.style.setProperty('--accent-color', accentColor);
        
        // Calculate glow based on the color
        root.style.setProperty('--accent-glow', accentColor + '66'); // ~40% opacity 
        
        // Dynamic hover variable (brightness shift in CSS handles the rest)
        root.style.setProperty('--accent-hover', accentColor); 
    }, [accentColor]);

    return (
        <div className={`controls-panel ${isCollapsed ? 'collapsed' : ''}`} style={{ '--accent-color': accentColor }}>
            {/* Header */}
            <div className="header-row" style={{ paddingBottom: isCollapsed ? '0' : '4px' }}>
                <img src={coatOfArms} alt="Coat of Arms" style={{ width: '48px', height: 'auto', transition: 'all 0.3s' }} />
                {!isCollapsed ? (
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <div className="panel-title">KML-ИНФОРМ</div>
                        <div className="accent-picker">
                            {ACCENT_COLORS.map(c => (
                                <div 
                                    key={c.hex} 
                                    className={`color-swatch ${accentColor === c.hex ? 'active' : ''}`}
                                    style={{ backgroundColor: c.hex }}
                                    onClick={() => setAccentColor(c.hex)}
                                    title={c.name}
                                />
                            ))}
                        </div>
                    </div>
                ) : (
                    <div style={{ flex: 1, paddingLeft: '8px' }}>
                        <Uploader 
                            setLayers={setLayers} 
                            layers={layers} 
                            setActiveBounds={setActiveBounds} 
                            compact={true} 
                        />
                    </div>
                )}
                <button className="header-toggle-btn" onClick={() => setIsCollapsed(!isCollapsed)}>
                    {isCollapsed ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
                </button>
            </div>

            {isCollapsed && (
                <button className="btn-primary" style={{ height: '44px', width: '100%', padding: '0 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }} onClick={() => {
                    const leafMap = window.__leafletMap;
                    if (leafMap) {
                        exportToSVG(
                            leafMap, 
                            layers, 
                            showRfborders, 
                            showNeighborBorders,
                            showHighways,
                            showDarkening,
                            window.__activeLayers?.rfData,
                            window.__activeLayers?.neighborsData,
                            mapRotation,
                            useKmlColors
                        );
                    }
                }}>
                    <Download size={18} /> ЭКСПОРТ КАРТЫ
                </button>
            )}

            {!isCollapsed && (
                <>
                    {/* Uploader */}
                    <div className="control-group">
                        <Uploader setLayers={setLayers} layers={layers} setActiveBounds={setActiveBounds} />
                    </div>

                    {/* Monochrome Toggle */}
                    <div className="toggle-row" style={{ borderBottom: '1px dashed var(--surface-border)', paddingBottom: '16px', marginBottom: '4px' }}>
                        <span className={!useKmlColors ? "toggle-active-text" : ""}>Монохром</span>
                        <div className="toggle-switch" data-active={useKmlColors} onClick={() => setUseKmlColors(!useKmlColors)}>
                            <div className="toggle-handle"></div>
                        </div>
                        <span className={useKmlColors ? "toggle-active-text" : ""}>Цветной</span>
                    </div>

                    {/* Map Type Segmented Control */}
                    <div>
                        <h2 className="section-title">ТИП КАРТЫ</h2>
                        <div className="segmented-control">
                            <div className={`segment-pill ${basemap === 'yandex' ? 'active' : ''}`} onClick={() => changeBasemap('yandex')}>
                                Базовая
                            </div>
                            <div className={`segment-pill ${basemap === 'yandex_vector' ? 'active' : ''}`} onClick={() => changeBasemap('yandex_vector')}>
                                Чистая
                            </div>
                            <div className={`segment-pill ${basemap === 'bw' ? 'active' : ''}`} onClick={() => changeBasemap('bw')}>
                                Ночная
                            </div>
                            <div className={`segment-pill ${basemap === 'gray' ? 'active' : ''}`} onClick={() => changeBasemap('gray')}>
                                Серая
                            </div>
                        </div>
                        
                        {/* Combined Options & Rotation Section */}
                        <div style={{ display: 'flex', alignItems: 'center', borderBottom: '1px dashed var(--surface-border)', paddingBottom: '16px' }}>
                            <div style={{ flex: '0 0 135px', borderRight: '1px dashed var(--surface-border)', paddingRight: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <div className={`custom-checkbox ${showRfborders ? 'active' : ''}`} onClick={() => setShowRfborders(!showRfborders)} style={{ height: '24px' }}>
                                    <div className="checkbox-box circle">
                                        {showRfborders && <div style={{width: 6, height: 6, background: '#111', borderRadius: '50%'}}></div>}
                                    </div>
                                    Границы РФ
                                </div>
                                <div className={`custom-checkbox ${showDarkening ? 'active' : ''}`} onClick={() => setShowDarkening(!showDarkening)} style={{opacity: 1, height: '24px' }}>
                                    <div className="checkbox-box circle">
                                        {showDarkening && <div style={{width: 6, height: 6, background: '#111', borderRadius: '50%'}}></div>}
                                    </div>
                                    Затемнение
                                </div>
                            </div>

                            <div className="rotation-area" style={{ flex: 1, paddingLeft: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', justifyContent: 'center' }}>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, height: '24px', display: 'flex', alignItems: 'center' }}>Поворот</div>
                                    <div style={{ height: '24px', display: 'flex', alignItems: 'center' }}>
                                        <button 
                                            className="btn-reset" 
                                            onClick={() => setMapRotation(0)} 
                                            disabled={basemap === 'yandex'}
                                            style={{ 
                                                background: 'none', 
                                                border: 'none', 
                                                padding: 0, 
                                                color: 'var(--accent-color)', 
                                                fontSize: '0.8rem', 
                                                cursor: 'pointer', 
                                                display: 'flex', 
                                                alignItems: 'center',
                                                opacity: basemap === 'yandex' ? 0.3 : 1
                                            }}
                                        >
                                            <RotateCcw size={13} style={{ marginRight: '4px' }} /> Сброс
                                        </button>
                                    </div>
                                </div>
                                    
                                <div style={{ position: 'relative', width: 44, height: 44, flexShrink: 0, marginRight: '8px' }}>
                                    <div className="rotation-dial" 
                                        style={{ opacity: basemap === 'yandex' ? 0.3 : 1, position: 'relative', width: '100%', height: '100%', margin: 0, border: '2px solid var(--accent-color)' }}
                                        onPointerDown={(e) => {
                                            if (basemap === 'yandex') return;
                                            e.preventDefault();
                                            const dial = e.currentTarget;
                                            const updateRotation = (ev) => {
                                                const rect = dial.getBoundingClientRect();
                                                const cx = rect.left + rect.width / 2;
                                                const cy = rect.top + rect.height / 2;
                                                let angle = Math.atan2(ev.clientY - cy, ev.clientX - cx) * (180 / Math.PI);
                                                setMapRotation(Math.round(angle));
                                            };
                                            updateRotation(e);
                                            
                                            const handleMove = (mev) => updateRotation(mev);
                                            const handleUp = () => {
                                                window.removeEventListener('pointermove', handleMove);
                                                window.removeEventListener('pointerup', handleUp);
                                                window.removeEventListener('pointercancel', handleUp);
                                            };
                                            window.addEventListener('pointermove', handleMove);
                                            window.addEventListener('pointerup', handleUp);
                                            window.addEventListener('pointercancel', handleUp);
                                        }}
                                    >
                                        <div className="rotation-indicator" style={{ transform: calculateRotationTransform() }}></div>
                                    </div>
                                    <span className="rotation-label" style={{ opacity: basemap === 'yandex' ? 0.3 : 1, position: 'absolute', top: '-10px', right: '-8px', textAlign: 'center', userSelect: 'none', fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-secondary)' }}>{mapRotation}°</span>
                                </div>
                            </div>
                        </div>

                        {/* Boundary & Highways Grid */}
                        <div style={{ display: 'flex', borderBottom: '1px dashed var(--surface-border)', paddingBottom: '8px', paddingTop: '8px' }}>
                            <div style={{ flex: '0 0 135px', borderRight: '1px dashed var(--surface-border)', paddingRight: '10px' }}>
                                <div className={`custom-checkbox ${showNeighborBorders ? 'active' : ''}`} 
                                        onClick={() => setShowNeighborBorders(!showNeighborBorders)} 
                                        style={{ height: '36px', alignItems: 'flex-start' }}>
                                    <div className="checkbox-box circle" style={{ marginTop: '4px' }}>
                                        {showNeighborBorders && <div style={{width: 6, height: 6, background: '#111', borderRadius: '50%'}}></div>}
                                    </div>
                                    <span style={{ lineHeight: '1.2', fontSize: '0.75rem' }}>Границы<br/>государств</span>
                                </div>
                            </div>
                            <div style={{ flex: 1, paddingLeft: '12px' }}>
                                <div className={`custom-checkbox ${showHighways ? 'active' : ''}`} 
                                        onClick={() => setShowHighways(!showHighways)} 
                                        style={{ height: '36px', alignItems: 'flex-start' }}>
                                    <div className="checkbox-box circle" style={{ marginTop: '4px' }}>
                                        {showHighways && <div style={{width: 6, height: 6, background: '#111', borderRadius: '50%'}}></div>}
                                    </div>
                                    <span style={{ lineHeight: '1.2', fontSize: '0.75rem' }}>Федеральные<br/>трассы</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Map Search */}
                    <div style={{ marginTop: '16px' }}>
                        <h2 className="section-title">ПОИСК НА КАРТЕ</h2>
                        <div style={{ position: 'relative' }}>
                            <div className="search-row">
                                <input
                                    type="text"
                                    placeholder="Поиск области или города"
                                    value={searchQuery}
                                    onChange={handleInput}
                                    className="search-input"
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            onSearchRegion(searchQuery);
                                            setSearchQuery('');
                                            setSuggestions([]);
                                        }
                                    }}
                                />
                                <button className="search-btn" onClick={() => {
                                    onSearchRegion(searchQuery);
                                    setSearchQuery('');
                                    setSuggestions([]);
                                }}>
                                    <Search size={18} />
                                </button>
                            </div>
                            {suggestions.length > 0 && (
                                <ul style={{
                                    position: 'absolute', top: '100%', left: 0, right: 0,
                                    background: 'var(--control-bg)',
                                    border: '1px solid var(--surface-border)',
                                    borderRadius: '4px',
                                    listStyle: 'none', padding: 0, margin: '5px 0 0 0',
                                    maxHeight: '200px', overflowY: 'auto', zIndex: 1000
                                }}>
                                    {suggestions.map((sug, i) => (
                                        <li key={i}
                                            onClick={() => selectSuggestion(sug)}
                                            style={{ padding: '8px 10px', borderBottom: '1px solid rgba(255,255,255,0.05)', cursor: 'pointer', fontSize: '0.85rem' }}
                                            onMouseOver={(e) => e.target.style.background = 'rgba(255,255,255,0.1)'}
                                            onMouseOut={(e) => e.target.style.background = 'transparent'}
                                        >
                                            {sug.display_name}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        {/* Layer List */}
                        {layers.length > 0 && (
                            <div style={{ marginTop: '12px' }}>
                                <ul className="layer-list" style={{ listStyle: 'none', padding: 0, margin: 0, maxHeight: '200px', overflowY: 'auto' }}>
                                    {layers.map((layer, index) => (
                                        <li key={index} className="layer-item">
                                            <span 
                                                style={{ cursor: 'pointer', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                                                onClick={() => {
                                                    if (layer.bounds) {
                                                        setActiveBounds({ bounds: layer.bounds, time: Date.now() });
                                                        if (setViewportVersion) setViewportVersion(v => v + 1);
                                                    } else {
                                                        try {
                                                            const bb = bbox(layer.geoJson);
                                                            setActiveBounds({ 
                                                                bounds: [[bb[1], bb[0]], [bb[3], bb[2]]], 
                                                                time: Date.now() 
                                                            });
                                                            if (setViewportVersion) setViewportVersion(v => v + 1);
                                                        } catch (e) {
                                                            console.error("Could not compute bounding box", e);
                                                        }
                                                    }
                                                }}
                                                title={layer.name || `Выбранный регион ${index + 1}`}
                                            >
                                                {layer.name || `Выбранный регион`}
                                            </span>
                                            <button 
                                                onClick={() => setLayers(layers.filter((_, i) => i !== index))}
                                                title="Удалить слой"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>

                    {/* Bottom Actions */}
                    <div style={{ marginTop: 'auto', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <button className="btn-primary" onClick={() => {
                            const leafMap = window.__leafletMap;
                            if (leafMap) {
                                exportToSVG(
                                    leafMap, 
                                    layers, 
                                    showRfborders, 
                                    showNeighborBorders,
                                    showHighways,
                                    showDarkening,
                                    window.__activeLayers?.rfData,
                                    window.__activeLayers?.neighborsData,
                                    mapRotation,
                                    useKmlColors
                                );
                            }
                        }}>
                            <Download size={18} /> ЭКСПОРТ КАРТЫ
                        </button>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button className="btn-outline" onClick={() => saveProject({ basemap, showRfborders, layers, mapCenter, mapZoom, mapRotation, showDarkening, useKmlColors })}>
                                <Save size={16} /> Сохранить
                            </button>
                            <label className="btn-outline" style={{ margin: 0 }}>
                                <FolderOpen size={16} /> Загрузить
                                <input
                                    type="file"
                                    accept=".json"
                                    style={{ display: 'none' }}
                                    onChange={(e) => {
                                        const file = e.target.files[0];
                                        if (file) {
                                            loadProject(file, (data) => {
                                                if (data.basemap) setBasemap(data.basemap);
                                                if (typeof data.showRfborders !== 'undefined') setShowRfborders(data.showRfborders);
                                                if (typeof data.showDarkening !== 'undefined') setShowDarkening(data.showDarkening);
                                                if (typeof data.mapRotation !== 'undefined') setMapRotation(data.mapRotation);
                                                if (typeof data.useKmlColors !== 'undefined') setUseKmlColors(data.useKmlColors);
                                                if (data.mapCenter) setMapCenter(data.mapCenter);
                                                if (data.mapZoom) setMapZoom(data.mapZoom);
                                                if (data.layers) setLayers(data.layers);
                                                if (setViewportVersion) setViewportVersion(v => v + 1);
                                            }).catch(alert);
                                        }
                                        e.target.value = ''; // reset
                                    }}
                                />
                            </label>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default UIOverlay;
