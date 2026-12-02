# Archive Structure - Annual Conference Organization

## Overview
The X-Ops Conference is held annually. Each year's speakers and agenda are archived separately to maintain historical records and allow easy access to past event information.

## Directory Structure

```
src/pages/archive/
├── 2023/
│   └── Speakers2023.jsx
├── 2024/
│   ├── Speakers2024.jsx
│   ├── Events2024.jsx (date toggle component)
│   ├── Madrid22.jsx (Friday schedule)
│   ├── Madrid23.jsx (Saturday schedule)
│   └── Sponsor2024.jsx
└── 2025/
    ├── Speakers2025.jsx
    ├── Events2025.jsx (date toggle component)
    ├── madrid_friday.jsx (Friday schedule - JSON driven)
    └── madrid_saturday.jsx (Saturday schedule - JSON driven)
```

## 2025 Implementation

### Components Created

1. **Speakers2025.jsx** (`src/pages/archive/2025/Speakers2025.jsx`)
   - Contains all 22 speakers for 2025 conference
   - Uses placeholder images (xops.png) for new speakers
   - Maintains consistent format with previous years
   - Includes SEO metadata

2. **Events2025.jsx** (`src/pages/archive/2025/Events2025.jsx`)
   - Parent component with date toggle buttons
   - Switches between Friday and Saturday schedules
   - User-friendly interface for navigating between days

3. **madrid_friday.jsx** (`src/pages/archive/2025/madrid_friday.jsx`)
   - Friday, November 21, 2025 schedule
   - **Dynamically imports** `schedule2025.json`
   - Filters events for 2025-11-21
   - Auto-sorts events chronologically
   - Displays speaker, talk title, time, and duration from JSON

4. **madrid_saturday.jsx** (`src/pages/archive/2025/madrid_saturday.jsx`)
   - Saturday, November 22, 2025 schedule
   - **Dynamically imports** `schedule2025.json`
   - Filters events for 2025-11-22
   - Auto-sorts events chronologically
   - Displays speaker, talk title, time, and duration from JSON

## Current Year Components (Unchanged)

The main website components remain unchanged:
- `src/components/SpeakersSection.jsx` - Current year speakers display
- `src/components/Events/Events.jsx` - Current year events (commented out)
- `src/components/Events/Madrid22.jsx` - Current year Friday (commented out)
- `src/components/Events/Madrid23.jsx` - Current year Saturday (commented out)

## Routing

Routes added to `src/App.jsx`:
```javascript
{/* 2025 */}
<Route path="/archive/2025/Speakers2025" element={<Speakers2025 />} />
<Route path="/archive/2025/Events2025" element={<Events2025 />} />
```

## Navigation

Updated navbar dropdown menu to include 2025:
- X-Ops Conference Madrid 2025
  - Ponentes → `/archive/2025/Speakers2025`
  - Agenda → `/archive/2025/Events2025`

## Data Source

The 2025 schedule uses `src/data/schedule2025.json` as the single source of truth:
- Contains all speakers and their talks
- Includes timing information (ISO format)
- Includes duration for each talk
- Used by both madrid_friday and madrid_saturday components

## Key Features

1. **Separation of Concerns**: Each year's content is isolated in its own archive folder
2. **Dynamic Data**: 2025 agenda uses JSON data source for easy updates
3. **Consistent Structure**: Follows the same pattern as previous years
4. **Maintainability**: Update schedule by editing JSON, no code changes needed
5. **Historical Record**: All past years remain accessible and unchanged

## Future Years

To add a new year (e.g., 2026):
1. Create `src/pages/archive/2026/` directory
2. Create `Speakers2026.jsx`, `Events2026.jsx`, `madrid_friday.jsx`, `madrid_saturday.jsx`
3. Create `src/data/schedule2026.json` with event data
4. Add imports and routes to `src/App.jsx`
5. Update navbar dropdown menu

**Note on Naming Convention**: 
- **2025 onwards**: Uses the new naming convention (`madrid_friday.jsx`, `madrid_saturday.jsx`) for better maintainability and city/day expandability
- **2024 and earlier**: Maintains the original naming convention (`Madrid22.jsx`, `Madrid23.jsx`) for historical consistency
- The new convention makes it easier to add multiple cities (e.g., `barcelona_friday.jsx`) and is more descriptive than date-based names

## Benefits

- **Clean Organization**: Each year is self-contained
- **Easy Navigation**: Users can browse past events
- **Data-Driven**: JSON-based schedules are easy to update
- **Scalable**: Simple to add new years following the same pattern
- **SEO Friendly**: Each year has its own pages with proper metadata

## Dubai 2026 (archivo de ciudad, ruta `/dubai/2026`)

Dubai 2026 no sigue el patrón `src/pages/archive/<año>/` de Madrid: fue una
jornada única (30-nov-2026) y su archivo es **una sola página de ciudad**,
`src/pages/Dubai2026Archive.jsx`, montada en `/dubai/2026` (`src/App.jsx`).

- Reutiliza los componentes de ciudad: `DubaiProgrammeTimeline` (agenda final),
  `DubaiSpeakersGallery`, `DubaiSummitCompanies`, `DubaiSponsors2026` (Snyk y
  Grayback) y `DubaiMediaPartners`.
- Los datos viven en `src/data/dubai*2026.js` (agenda, sesiones, patrocinadores,
  media partners). La agenda final **no** incluye las sesiones que no se
  celebraron (Harmeet Singh y Tanvi Mittal, 1-dic-2026) y los huecos no se
  rellenan con nada inventado.
- Sin registro, sin venta y sin CTAs de compra: `/registro` y `/registration`
  redirigen al anuncio de 2027.
- El anuncio de la próxima edición vive en `src/pages/Dubai2027Page.jsx`
  (`/dubai`). La fecha exacta de 2027 la fija Antonio en `src/data/dubai2027.js`;
  hasta entonces solo se publica la ventana «Late November 2027».
- Falta el álbum de fotos: cuando exista se añade una sección `#fotos` a
  `Dubai2026Archive.jsx`.
