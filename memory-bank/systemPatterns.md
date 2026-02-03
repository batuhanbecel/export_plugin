# System Patterns

## Architecture Overview
```
┌─────────────────────────────────────┐
│         UI Layer (HTML/CSS)         │
│  - Folder selection                 │
│  - Export options form              │
│  - Progress display                 │
│  - Error summary                    │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│      Controller (main.js)           │
│  - Event handlers                   │
│  - State management                 │
│  - UI updates                       │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│    Batch Export Engine              │
│  - File discovery                   │
│  - Document loading                 │
│  - Format conversion                │
│  - Progress tracking                │
│  - Error collection                 │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│    UXP/Photoshop APIs               │
│  - File system access               │
│  - Document operations              │
│  - Export operations                │
└─────────────────────────────────────┘
```

## Key Design Patterns

### 1. Batch Processing Pattern
- Iterate through files sequentially (avoid memory issues)
- Load document → Export formats → Close document
- Track progress after each file
- Collect errors without stopping batch

### 2. State Management
```javascript
state = {
  selectedFolder: null,
  exportOptions: {
    jpeg: { enabled: false, quality: 10 },
    tiff: { enabled: false, compression: 'none', flatten: false }
  },
  conflictResolution: 'overwrite',
  processing: false,
  progress: { current: 0, total: 0 },
  errors: []
}
```

### 3. Error Handling Strategy
- Try-catch around each file operation
- Log error details (file name, error message)
- Continue to next file
- Display summary at end

### 4. Progress Tracking
- Calculate total files upfront
- Update UI after each file completes
- Show percentage: `(current / total) * 100`
- Display current filename during processing

## Critical Implementation Paths

### Path 1: Folder Selection
1. User clicks "Select Folder"
2. Use `fs.getFolder()` to open picker
3. Validate folder contains PSD/PSB files
4. Store folder reference in state
5. Enable export button

### Path 2: Export Execution
1. Validate export options (at least one format enabled)
2. Scan folder for PSD/PSB files
3. Create output subfolders if needed
4. For each file:
   - Open document
   - Export to enabled formats with settings
   - Close document
   - Update progress
5. Show completion summary

### Path 3: Format Export
1. Check if output file exists (conflict handling)
2. Build export options object
3. Call appropriate Photoshop export API
4. Handle format-specific options (flatten for TIFF)
5. Catch and log any errors

## Component Relationships
- **UI Components** → Trigger controller methods
- **Controller** → Manages state, orchestrates export engine
- **Export Engine** → Calls Photoshop APIs, reports progress
- **Progress Tracker** → Updates UI via controller callbacks
