# Technical Context

## Technology Stack

### Core Technologies
- **UXP (Unified Extensibility Platform)**: Adobe's modern plugin framework
- **Photoshop 2026 API**: Latest document and export APIs
- **HTML5/CSS3**: Modern UI structure and styling
- **JavaScript (ES6+)**: Plugin logic and Photoshop API integration

### Key UXP APIs Used
1. **File System API** (`require('uxp').storage`)
   - `localFileSystem.getFolder()`: Folder picker
   - `localFileSystem.getFileForOpening()`: File picker (for watermark)
   - `localFileSystem.createSessionToken()`: Get file token for batchPlay
   - `folder.getEntries()`: List files (recursive scanning)
   - `folder.createFolder()`: Create subfolders

2. **Photoshop API** (`require('photoshop')`)
   - `core.executeAsModal()`: Required wrapper for Photoshop operations
   - `app.open()`: Open PSD/PSB files
   - `app.batchPlay()`: Execute commands with session tokens
   - `app.activeDocument`: Access current document
   - `document.close()`: Close without saving
   - `document.artboards`: Access artboards for separate export

3. **batchPlay Commands Used**
   - `save` with JPEG, PNG, WebP, TIFF formats
   - `imageSize`: Resize document
   - `convertToProfile`: sRGB conversion
   - `flattenImage`: Flatten layers for TIFF
   - `selectAll`, `copyEvent`, `paste`: Watermark workflow
   - `transform`: Scale watermark
   - `move`: Position watermark

4. **Spectrum UXP Widgets** (built-in)
   - `sp-body`, `sp-heading`, `sp-label`, `sp-detail`: Typography
   - `sp-checkbox`: Checkboxes
   - `sp-slider`: Quality/opacity/scale sliders
   - `sp-picker` + `sp-menu` + `sp-menu-item`: Dropdowns
   - `sp-radio-group` + `sp-radio`: Radio buttons
   - `sp-action-button`: Buttons
   - `sp-progressbar`: Progress display
   - `sp-textfield`: Text input (filter, naming, resize value)
   - `sp-divider`: Section separators

5. **Storage API**
   - `localStorage.getItem/setItem`: Preset persistence

## Development Setup

### File Structure
```
export_plugin/
├── manifest.json          # Plugin metadata and permissions
├── index.html            # Main UI structure
├── main.js               # Core logic and Photoshop integration
├── styles.css            # UI styling
└── memory-bank/          # Project documentation
    ├── projectbrief.md
    ├── productContext.md
    ├── systemPatterns.md
    ├── techContext.md
    ├── activeContext.md
    └── progress.md
```

### Required Manifest Permissions
- `requiredPermissions.localFileSystem`: "fullAccess" for file operations
- `manifestVersion`: 6 (required for Photoshop 27.x / 2026)
- `host`: Array format with app: "PS" and minVersion

### Testing Approach
1. Load plugin in Photoshop 2026 via UXP Developer Tool
2. Test with small batch (2-3 files) first
3. Verify each format exports correctly
4. Test error scenarios (locked files, invalid formats)
5. Validate progress tracking accuracy

## Technical Constraints

### UXP Limitations
- No Node.js modules (pure UXP APIs only)
- Asynchronous file operations (use async/await)
- Standard HTML elements may not layout correctly - use Spectrum UXP widgets
- Must handle large files carefully (memory management)

### Photoshop API Constraints
- All Photoshop operations must be wrapped in `core.executeAsModal()`
- Save operations use `batchPlay` with session tokens from `createSessionToken()`
- Documents must be opened to export
- Flatten operation modifies document (must handle carefully)

### CSS/Layout Constraints
- Use flexbox with `min-width: 0` for responsive layouts
- Spectrum components handle their own styling
- Panel width is controlled by Photoshop, CSS must adapt

## Dependencies
- **None external**: Pure UXP/Photoshop APIs
- **Photoshop 2026**: Minimum required version
- **UXP Runtime**: Provided by Photoshop

## Performance Considerations
- Process files sequentially to avoid memory issues
- Close documents immediately after export
- Use efficient file filtering (extensions check)
- Minimize DOM updates during batch processing
- Handle large PSB files gracefully
