const { app, core } = require('photoshop');
const { storage } = require('uxp');
const { localFileSystem } = storage;

let state = {
    selectedFolder: null,
    files: [],
    processing: false,
    cancelled: false,
    watermarkFile: null,
    presets: {},
    sequenceNumber: 1,
    exportOptions: {
        jpeg: { enabled: false, quality: 10 },
        png: { enabled: false, autoDetect: true },
        webp: { enabled: false, quality: 80 },
        tiff: { enabled: false, compression: 'none', flatten: false }
    },
    resize: {
        enabled: false,
        mode: 'percent',
        value: 50
    },
    naming: {
        prefix: '',
        suffix: '',
        addDate: false,
        addSequence: false
    },
    color: {
        convertSrgb: false,
        embedProfile: true
    },
    watermark: {
        enabled: false,
        position: 'bottomRight',
        opacity: 50,
        scale: 20
    },
    layers: {
        visibleOnly: false,
        exportArtboards: false
    },
    filter: {
        pattern: '',
        recursive: false
    },
    postExport: {
        openFolder: false,
        showNotification: true
    },
    conflictResolution: 'overwrite',
    progress: { current: 0, total: 0 },
    errors: []
};

document.addEventListener('DOMContentLoaded', () => {
    initializeUI();
    loadPresets();
    setupCollapsibles();
});

function initializeUI() {
    // Folder selection
    document.getElementById('selectFolderBtn').addEventListener('click', selectFolder);
    document.getElementById('recursiveSearch').addEventListener('change', (e) => {
        state.filter.recursive = e.target.checked;
        if (state.selectedFolder) rescanFolder();
    });

    // File filter
    document.getElementById('filePattern').addEventListener('change', (e) => {
        state.filter.pattern = e.target.value;
        if (state.selectedFolder) rescanFolder();
    });

    // Export buttons
    document.getElementById('startBtn').addEventListener('click', startExport);
    document.getElementById('cancelBtn').addEventListener('click', cancelExport);

    // JPEG
    document.getElementById('jpegEnabled').addEventListener('change', (e) => {
        state.exportOptions.jpeg.enabled = e.target.checked;
        toggleOptions('jpegOptions', e.target.checked);
        updateStartButton();
    });
    document.getElementById('jpegQuality').addEventListener('input', (e) => {
        state.exportOptions.jpeg.quality = parseInt(e.target.value);
        document.getElementById('jpegQualityValue').textContent = e.target.value;
    });

    // PNG
    document.getElementById('pngEnabled').addEventListener('change', (e) => {
        state.exportOptions.png.enabled = e.target.checked;
        toggleOptions('pngOptions', e.target.checked);
        updateStartButton();
    });
    document.getElementById('pngAutoDetect').addEventListener('change', (e) => {
        state.exportOptions.png.autoDetect = e.target.checked;
    });

    // WebP
    document.getElementById('webpEnabled').addEventListener('change', (e) => {
        state.exportOptions.webp.enabled = e.target.checked;
        toggleOptions('webpOptions', e.target.checked);
        updateStartButton();
    });
    document.getElementById('webpQuality').addEventListener('input', (e) => {
        state.exportOptions.webp.quality = parseInt(e.target.value);
        document.getElementById('webpQualityValue').textContent = e.target.value;
    });

    // TIFF
    document.getElementById('tiffEnabled').addEventListener('change', (e) => {
        state.exportOptions.tiff.enabled = e.target.checked;
        toggleOptions('tiffOptions', e.target.checked);
        updateStartButton();
    });
    document.getElementById('tiffCompression').addEventListener('change', (e) => {
        state.exportOptions.tiff.compression = e.target.value || 'none';
    });
    document.getElementById('tiffFlatten').addEventListener('change', (e) => {
        state.exportOptions.tiff.flatten = e.target.checked;
    });

    // Resize
    document.getElementById('resizeEnabled').addEventListener('change', (e) => {
        state.resize.enabled = e.target.checked;
        toggleOptions('resizeOptions', e.target.checked);
    });
    document.getElementById('resizeMode').addEventListener('change', (e) => {
        state.resize.mode = e.target.value || 'percent';
    });
    document.getElementById('resizeValue').addEventListener('change', (e) => {
        state.resize.value = parseInt(e.target.value) || 50;
    });

    // Naming
    document.getElementById('namePrefix').addEventListener('change', (e) => {
        state.naming.prefix = e.target.value;
    });
    document.getElementById('nameSuffix').addEventListener('change', (e) => {
        state.naming.suffix = e.target.value;
    });
    document.getElementById('addDate').addEventListener('change', (e) => {
        state.naming.addDate = e.target.checked;
    });
    document.getElementById('addSequence').addEventListener('change', (e) => {
        state.naming.addSequence = e.target.checked;
    });

    // Color
    document.getElementById('convertSrgb').addEventListener('change', (e) => {
        state.color.convertSrgb = e.target.checked;
    });
    document.getElementById('embedProfile').addEventListener('change', (e) => {
        state.color.embedProfile = e.target.checked;
    });

    // Watermark
    document.getElementById('watermarkEnabled').addEventListener('change', (e) => {
        state.watermark.enabled = e.target.checked;
        toggleOptions('watermarkOptions', e.target.checked);
    });
    document.getElementById('selectWatermarkBtn').addEventListener('click', selectWatermark);
    document.getElementById('watermarkPosition').addEventListener('change', (e) => {
        state.watermark.position = e.target.value || 'bottomRight';
    });
    document.getElementById('watermarkOpacity').addEventListener('input', (e) => {
        state.watermark.opacity = parseInt(e.target.value);
        document.getElementById('watermarkOpacityValue').textContent = e.target.value;
    });
    document.getElementById('watermarkScale').addEventListener('input', (e) => {
        state.watermark.scale = parseInt(e.target.value);
        document.getElementById('watermarkScaleValue').textContent = e.target.value;
    });

    // Layers
    document.getElementById('visibleOnly').addEventListener('change', (e) => {
        state.layers.visibleOnly = e.target.checked;
    });
    document.getElementById('exportArtboards').addEventListener('change', (e) => {
        state.layers.exportArtboards = e.target.checked;
    });

    // Conflict
    document.getElementById('conflictGroup').addEventListener('change', (e) => {
        state.conflictResolution = e.target.selected || 'overwrite';
    });

    // Post-export
    document.getElementById('openFolder').addEventListener('change', (e) => {
        state.postExport.openFolder = e.target.checked;
    });
    document.getElementById('showNotification').addEventListener('change', (e) => {
        state.postExport.showNotification = e.target.checked;
    });

    // Presets
    document.getElementById('savePresetBtn').addEventListener('click', savePreset);
    document.getElementById('loadPresetBtn').addEventListener('click', loadPreset);
    document.getElementById('deletePresetBtn').addEventListener('click', deletePreset);
}

function setupCollapsibles() {
    const toggles = ['filterToggle', 'formatsToggle', 'resizeToggle', 'namingToggle', 'colorToggle', 'watermarkToggle', 'layerToggle'];
    const sections = ['filterSection', 'formatsSection', 'resizeSection', 'namingSection', 'colorSection', 'watermarkSection', 'layerSection'];
    
    toggles.forEach((toggleId, index) => {
        const toggle = document.getElementById(toggleId);
        const section = document.getElementById(sections[index]);
        if (toggle && section) {
            section.style.display = 'none';
            toggle.addEventListener('click', () => {
                const isHidden = section.style.display === 'none';
                section.style.display = isHidden ? 'flex' : 'none';
                toggle.textContent = toggle.textContent.replace(isHidden ? '▼' : '▲', isHidden ? '▲' : '▼');
            });
        }
    });
}

function toggleOptions(elementId, enabled) {
    const element = document.getElementById(elementId);
    if (element) {
        if (enabled) {
            element.classList.remove('disabled');
        } else {
            element.classList.add('disabled');
        }
    }
}

function updateStartButton() {
    const startBtn = document.getElementById('startBtn');
    const hasFolder = state.selectedFolder !== null;
    const hasFormat = state.exportOptions.jpeg.enabled || 
                      state.exportOptions.png.enabled || 
                      state.exportOptions.webp.enabled ||
                      state.exportOptions.tiff.enabled;
    startBtn.disabled = !(hasFolder && hasFormat);
}

async function selectFolder() {
    try {
        const folder = await localFileSystem.getFolder();
        if (!folder) return;
        
        state.selectedFolder = folder;
        document.getElementById('folderPath').textContent = folder.nativePath;
        await rescanFolder();
        updateStartButton();
    } catch (error) {
        console.error('Error selecting folder:', error);
        showError('Failed to select folder: ' + error.message);
    }
}

async function rescanFolder() {
    state.files = [];
    await scanFolder(state.selectedFolder, state.filter.recursive);
    
    // Apply pattern filter
    if (state.filter.pattern) {
        const pattern = state.filter.pattern.toLowerCase();
        state.files = state.files.filter(file => matchPattern(file.name.toLowerCase(), pattern));
    }
    
    document.getElementById('fileCount').textContent = `Found ${state.files.length} PSD/PSB file(s)`;
}

async function scanFolder(folder, recursive) {
    const entries = await folder.getEntries();
    
    for (const entry of entries) {
        if (entry.isFile) {
            const name = entry.name.toLowerCase();
            if (name.endsWith('.psd') || name.endsWith('.psb')) {
                state.files.push(entry);
            }
        } else if (entry.isFolder && recursive) {
            await scanFolder(entry, true);
        }
    }
}

function matchPattern(filename, pattern) {
    if (!pattern) return true;
    const patterns = pattern.split(',').map(p => p.trim());
    return patterns.some(p => {
        const regex = new RegExp('^' + p.replace(/\*/g, '.*') + '$', 'i');
        return regex.test(filename);
    });
}

async function selectWatermark() {
    try {
        const file = await localFileSystem.getFileForOpening({
            types: ['png', 'jpg', 'jpeg']
        });
        if (file) {
            state.watermarkFile = file;
            document.getElementById('watermarkPath').textContent = file.name;
        }
    } catch (error) {
        console.error('Error selecting watermark:', error);
    }
}

// Preset functions
function loadPresets() {
    try {
        const saved = localStorage.getItem('batchExportPresets');
        if (saved) {
            state.presets = JSON.parse(saved);
            updatePresetDropdown();
        }
    } catch (e) {
        console.log('No saved presets found');
    }
}

function updatePresetDropdown() {
    const picker = document.getElementById('presetSelect');
    const menu = picker.querySelector('sp-menu');
    if (menu) {
        menu.innerHTML = '<sp-menu-item value="" selected>-- Select Preset --</sp-menu-item>';
        Object.keys(state.presets).forEach(name => {
            const item = document.createElement('sp-menu-item');
            item.value = name;
            item.textContent = name;
            menu.appendChild(item);
        });
    }
}

async function savePreset() {
    const name = await promptForName('Enter preset name:');
    if (!name) return;
    
    state.presets[name] = {
        exportOptions: JSON.parse(JSON.stringify(state.exportOptions)),
        resize: JSON.parse(JSON.stringify(state.resize)),
        naming: JSON.parse(JSON.stringify(state.naming)),
        color: JSON.parse(JSON.stringify(state.color)),
        watermark: { ...state.watermark, enabled: false },
        layers: JSON.parse(JSON.stringify(state.layers)),
        conflictResolution: state.conflictResolution,
        postExport: JSON.parse(JSON.stringify(state.postExport))
    };
    
    localStorage.setItem('batchExportPresets', JSON.stringify(state.presets));
    updatePresetDropdown();
}

function loadPreset() {
    const picker = document.getElementById('presetSelect');
    const name = picker.value;
    if (!name || !state.presets[name]) return;
    
    const preset = state.presets[name];
    
    // Apply preset values
    Object.assign(state.exportOptions, preset.exportOptions);
    Object.assign(state.resize, preset.resize);
    Object.assign(state.naming, preset.naming);
    Object.assign(state.color, preset.color);
    Object.assign(state.watermark, preset.watermark);
    Object.assign(state.layers, preset.layers);
    state.conflictResolution = preset.conflictResolution;
    Object.assign(state.postExport, preset.postExport);
    
    // Update UI
    updateUIFromState();
}

function deletePreset() {
    const picker = document.getElementById('presetSelect');
    const name = picker.value;
    if (!name || !state.presets[name]) return;
    
    delete state.presets[name];
    localStorage.setItem('batchExportPresets', JSON.stringify(state.presets));
    updatePresetDropdown();
}

function updateUIFromState() {
    // JPEG
    document.getElementById('jpegEnabled').checked = state.exportOptions.jpeg.enabled;
    toggleOptions('jpegOptions', state.exportOptions.jpeg.enabled);
    document.getElementById('jpegQuality').value = state.exportOptions.jpeg.quality;
    document.getElementById('jpegQualityValue').textContent = state.exportOptions.jpeg.quality;
    
    // PNG
    document.getElementById('pngEnabled').checked = state.exportOptions.png.enabled;
    toggleOptions('pngOptions', state.exportOptions.png.enabled);
    document.getElementById('pngAutoDetect').checked = state.exportOptions.png.autoDetect;
    
    // WebP
    document.getElementById('webpEnabled').checked = state.exportOptions.webp.enabled;
    toggleOptions('webpOptions', state.exportOptions.webp.enabled);
    document.getElementById('webpQuality').value = state.exportOptions.webp.quality;
    document.getElementById('webpQualityValue').textContent = state.exportOptions.webp.quality;
    
    // TIFF
    document.getElementById('tiffEnabled').checked = state.exportOptions.tiff.enabled;
    toggleOptions('tiffOptions', state.exportOptions.tiff.enabled);
    document.getElementById('tiffFlatten').checked = state.exportOptions.tiff.flatten;
    
    // Resize
    document.getElementById('resizeEnabled').checked = state.resize.enabled;
    toggleOptions('resizeOptions', state.resize.enabled);
    document.getElementById('resizeValue').value = state.resize.value;
    
    // Naming
    document.getElementById('namePrefix').value = state.naming.prefix;
    document.getElementById('nameSuffix').value = state.naming.suffix;
    document.getElementById('addDate').checked = state.naming.addDate;
    document.getElementById('addSequence').checked = state.naming.addSequence;
    
    // Color
    document.getElementById('convertSrgb').checked = state.color.convertSrgb;
    document.getElementById('embedProfile').checked = state.color.embedProfile;
    
    // Layers
    document.getElementById('visibleOnly').checked = state.layers.visibleOnly;
    document.getElementById('exportArtboards').checked = state.layers.exportArtboards;
    
    // Post-export
    document.getElementById('openFolder').checked = state.postExport.openFolder;
    document.getElementById('showNotification').checked = state.postExport.showNotification;
    
    updateStartButton();
}

async function promptForName(message) {
    // Simple prompt using native dialog
    return prompt(message);
}

async function startExport() {
    if (state.files.length === 0) {
        showError('No PSD/PSB files found in selected folder');
        return;
    }

    state.processing = true;
    state.cancelled = false;
    state.progress = { current: 0, total: state.files.length };
    state.errors = [];
    state.sequenceNumber = 1;

    document.getElementById('startBtn').style.display = 'none';
    document.getElementById('cancelBtn').style.display = 'block';
    document.getElementById('progressSection').style.display = 'block';
    document.getElementById('errorSection').style.display = 'none';

    try {
        await createOutputFolders();
        
        for (let i = 0; i < state.files.length; i++) {
            if (state.cancelled) break;

            const file = state.files[i];
            state.progress.current = i;
            updateProgress(file.name);

            try {
                await processFile(file);
            } catch (error) {
                console.error(`Error processing ${file.name}:`, error);
                state.errors.push({
                    file: file.name,
                    error: error.message || String(error)
                });
            }
            
            state.sequenceNumber++;
        }

        state.progress.current = state.files.length;
        updateProgress('Complete');
        showSummary();
        
        // Post-export actions
        if (state.postExport.openFolder && state.selectedFolder) {
            try {
                // Note: UXP doesn't have direct folder open, this is a placeholder
                console.log('Would open folder:', state.selectedFolder.nativePath);
            } catch (e) {}
        }
        
        if (state.postExport.showNotification) {
            // Show completion notification
            console.log('Export complete!');
        }
    } catch (error) {
        console.error('Export error:', error);
        showError('Export failed: ' + (error.message || String(error)));
    } finally {
        state.processing = false;
        document.getElementById('startBtn').style.display = 'block';
        document.getElementById('cancelBtn').style.display = 'none';
    }
}

function cancelExport() {
    state.cancelled = true;
    const progressText = document.getElementById('progressText');
    if (progressText) progressText.textContent = 'Cancelling...';
}

async function createOutputFolders() {
    const baseFolder = state.selectedFolder;
    const formats = ['jpeg', 'png', 'webp', 'tiff'];
    
    for (const format of formats) {
        if (state.exportOptions[format]?.enabled) {
            try {
                await baseFolder.createFolder(format);
            } catch (e) {}
        }
    }
}

async function processFile(file) {
    await core.executeAsModal(async (executionContext) => {
        let doc = null;
        try {
            doc = await app.open(file);
            
            // Convert to sRGB if enabled
            if (state.color.convertSrgb) {
                await convertToSRGB();
            }
            
            // Apply resize if enabled
            if (state.resize.enabled) {
                await resizeDocument(doc);
            }
            
            // Add watermark if enabled
            if (state.watermark.enabled && state.watermarkFile) {
                await addWatermark(doc);
            }
            
            // Check transparency
            const hasTransparency = await checkTransparency(doc);
            
            // Export artboards separately if enabled
            if (state.layers.exportArtboards && doc.artboards && doc.artboards.length > 0) {
                for (let i = 0; i < doc.artboards.length; i++) {
                    const artboard = doc.artboards[i];
                    await exportArtboard(doc, file.name, artboard, i, hasTransparency);
                }
            } else {
                // Normal export
                await exportDocument(doc, file.name, hasTransparency);
            }
        } finally {
            if (doc) {
                await doc.closeWithoutSaving();
            }
        }
    }, { commandName: 'Batch Export' });
}

async function convertToSRGB() {
    try {
        await app.batchPlay([{
            _obj: 'convertToProfile',
            _target: [{ _ref: 'document', _enum: 'ordinal', _value: 'targetEnum' }],
            to: 'sRGB IEC61966-2.1',
            intent: { _enum: 'intent', _value: 'perceptual' },
            mapBlack: true,
            dither: true,
            flatten: false
        }], {});
    } catch (e) {
        console.log('sRGB conversion error:', e);
    }
}

async function resizeDocument(doc) {
    try {
        let newWidth, newHeight;
        const width = doc.width;
        const height = doc.height;
        
        switch (state.resize.mode) {
            case 'percent':
                newWidth = Math.round(width * state.resize.value / 100);
                newHeight = Math.round(height * state.resize.value / 100);
                break;
            case 'longEdge':
                if (width >= height) {
                    newWidth = state.resize.value;
                    newHeight = Math.round(height * state.resize.value / width);
                } else {
                    newHeight = state.resize.value;
                    newWidth = Math.round(width * state.resize.value / height);
                }
                break;
            case 'shortEdge':
                if (width <= height) {
                    newWidth = state.resize.value;
                    newHeight = Math.round(height * state.resize.value / width);
                } else {
                    newHeight = state.resize.value;
                    newWidth = Math.round(width * state.resize.value / height);
                }
                break;
            case 'width':
                newWidth = state.resize.value;
                newHeight = Math.round(height * state.resize.value / width);
                break;
            case 'height':
                newHeight = state.resize.value;
                newWidth = Math.round(width * state.resize.value / height);
                break;
        }
        
        await app.batchPlay([{
            _obj: 'imageSize',
            width: { _unit: 'pixelsUnit', _value: newWidth },
            height: { _unit: 'pixelsUnit', _value: newHeight },
            scaleStyles: true,
            constrainProportions: true,
            interfaceIconFrameDimmed: { _enum: 'interpolationType', _value: 'bicubicAutomatic' }
        }], {});
    } catch (e) {
        console.log('Resize error:', e);
    }
}

async function addWatermark(doc) {
    try {
        // Open watermark file and place it
        const wmDoc = await app.open(state.watermarkFile);
        
        // Select all and copy
        await app.batchPlay([
            { _obj: 'selectAll' },
            { _obj: 'copyEvent' }
        ], {});
        
        await wmDoc.closeWithoutSaving();
        
        // Paste into main document
        await app.batchPlay([{ _obj: 'paste' }], {});
        
        // Get the pasted layer (should be active)
        const wmLayer = doc.activeLayers[0];
        
        // Scale watermark
        const scale = state.watermark.scale;
        const docWidth = doc.width;
        const wmWidth = wmLayer.bounds.width;
        const scaleFactor = (docWidth * scale / 100) / wmWidth * 100;
        
        await app.batchPlay([{
            _obj: 'transform',
            freeTransformCenterState: { _enum: 'quadCenterState', _value: 'QCSAverage' },
            width: { _unit: 'percentUnit', _value: scaleFactor },
            height: { _unit: 'percentUnit', _value: scaleFactor }
        }], {});
        
        // Position watermark
        const margin = 20;
        let x, y;
        const layerWidth = wmLayer.bounds.width;
        const layerHeight = wmLayer.bounds.height;
        
        switch (state.watermark.position) {
            case 'topLeft':
                x = margin;
                y = margin;
                break;
            case 'topRight':
                x = doc.width - layerWidth - margin;
                y = margin;
                break;
            case 'bottomLeft':
                x = margin;
                y = doc.height - layerHeight - margin;
                break;
            case 'bottomRight':
                x = doc.width - layerWidth - margin;
                y = doc.height - layerHeight - margin;
                break;
            case 'center':
                x = (doc.width - layerWidth) / 2;
                y = (doc.height - layerHeight) / 2;
                break;
        }
        
        // Move layer
        await app.batchPlay([{
            _obj: 'move',
            _target: [{ _ref: 'layer', _enum: 'ordinal', _value: 'targetEnum' }],
            to: { _obj: 'offset', horizontal: { _unit: 'pixelsUnit', _value: x }, vertical: { _unit: 'pixelsUnit', _value: y } }
        }], {});
        
        // Set opacity
        wmLayer.opacity = state.watermark.opacity;
        
    } catch (e) {
        console.log('Watermark error:', e);
    }
}

async function checkTransparency(doc) {
    try {
        const layers = doc.layers;
        if (!layers || layers.length === 0) return false;
        
        for (let i = 0; i < layers.length; i++) {
            if (layers[i] && layers[i].isBackgroundLayer) {
                return false;
            }
        }
        return true;
    } catch (e) {
        return false;
    }
}

async function exportArtboard(doc, fileName, artboard, index, hasTransparency) {
    const baseName = fileName.replace(/\.(psd|psb)$/i, '') + '_' + (artboard.name || `artboard${index + 1}`);
    await exportWithName(doc, baseName, hasTransparency);
}

async function exportDocument(doc, fileName, hasTransparency) {
    const baseName = fileName.replace(/\.(psd|psb)$/i, '');
    await exportWithName(doc, baseName, hasTransparency);
}

async function exportWithName(doc, baseName, hasTransparency) {
    // Build output name
    let outputName = state.naming.prefix + baseName + state.naming.suffix;
    
    if (state.naming.addDate) {
        const date = new Date().toISOString().split('T')[0];
        outputName += '_' + date;
    }
    
    if (state.naming.addSequence) {
        outputName += '_' + String(state.sequenceNumber).padStart(3, '0');
    }
    
    // Export each enabled format
    if (state.exportOptions.jpeg.enabled) {
        if (!(state.exportOptions.png.enabled && state.exportOptions.png.autoDetect && hasTransparency)) {
            await exportJPEG(outputName);
        }
    }
    
    if (state.exportOptions.png.enabled) {
        if (!state.exportOptions.png.autoDetect || hasTransparency) {
            await exportPNG(outputName);
        }
    }
    
    if (state.exportOptions.webp.enabled) {
        await exportWebP(outputName);
    }
    
    if (state.exportOptions.tiff.enabled) {
        await exportTIFF(outputName);
    }
}

async function exportJPEG(baseName) {
    const outputName = baseName + '.jpg';
    const folder = await state.selectedFolder.getEntry('jpeg');
    
    if (state.conflictResolution === 'skip') {
        try {
            if (await folder.getEntry(outputName)) return;
        } catch (e) {}
    }
    
    const outputFile = await folder.createFile(outputName, { overwrite: true });
    const token = await storage.localFileSystem.createSessionToken(outputFile);
    
    await app.batchPlay([{
        _obj: 'save',
        as: {
            _obj: 'JPEG',
            extendedQuality: state.exportOptions.jpeg.quality,
            matteColor: { _enum: 'matteColor', _value: 'none' }
        },
        in: { _path: token, _kind: 'local' },
        copy: true,
        lowerCase: true,
        embedProfiles: state.color.embedProfile
    }], {});
}

async function exportPNG(baseName) {
    const outputName = baseName + '.png';
    const folder = await state.selectedFolder.getEntry('png');
    
    if (state.conflictResolution === 'skip') {
        try {
            if (await folder.getEntry(outputName)) return;
        } catch (e) {}
    }
    
    const outputFile = await folder.createFile(outputName, { overwrite: true });
    const token = await storage.localFileSystem.createSessionToken(outputFile);
    
    await app.batchPlay([{
        _obj: 'save',
        as: {
            _obj: 'PNGFormat',
            method: { _enum: 'PNGMethod', _value: 'moderate' },
            PNGInterlaceType: { _enum: 'PNGInterlaceType', _value: 'PNGInterlaceNone' }
        },
        in: { _path: token, _kind: 'local' },
        copy: true,
        lowerCase: true
    }], {});
}

async function exportWebP(baseName) {
    const outputName = baseName + '.webp';
    const folder = await state.selectedFolder.getEntry('webp');
    
    if (state.conflictResolution === 'skip') {
        try {
            if (await folder.getEntry(outputName)) return;
        } catch (e) {}
    }
    
    const outputFile = await folder.createFile(outputName, { overwrite: true });
    const token = await storage.localFileSystem.createSessionToken(outputFile);
    
    // WebP export via batchPlay
    await app.batchPlay([{
        _obj: 'save',
        as: {
            _obj: 'WebPFormat',
            compression: { _enum: 'WebPCompression', _value: 'lossy' },
            quality: state.exportOptions.webp.quality
        },
        in: { _path: token, _kind: 'local' },
        copy: true,
        lowerCase: true
    }], {});
}

async function exportTIFF(baseName) {
    const outputName = baseName + '.tif';
    const folder = await state.selectedFolder.getEntry('tiff');
    
    if (state.conflictResolution === 'skip') {
        try {
            if (await folder.getEntry(outputName)) return;
        } catch (e) {}
    }
    
    if (state.exportOptions.tiff.flatten) {
        await app.batchPlay([{ _obj: 'flattenImage' }], {});
    }
    
    const outputFile = await folder.createFile(outputName, { overwrite: true });
    const token = await storage.localFileSystem.createSessionToken(outputFile);
    
    let encoding = 'none';
    if (state.exportOptions.tiff.compression === 'lzw') encoding = 'TIFFLZW';
    else if (state.exportOptions.tiff.compression === 'zip') encoding = 'TIFFZIPCompression';
    
    await app.batchPlay([{
        _obj: 'save',
        as: {
            _obj: 'TIFF',
            byteOrder: { _enum: 'platform', _value: 'IBMPC' },
            encoding: { _enum: 'encoding', _value: encoding }
        },
        in: { _path: token, _kind: 'local' },
        copy: true,
        lowerCase: true,
        embedProfiles: state.color.embedProfile
    }], {});
}

function updateProgress(currentFileName) {
    const percent = Math.round((state.progress.current / state.progress.total) * 100);
    const remaining = state.progress.total - state.progress.current;
    
    const progressBar = document.getElementById('progressBar');
    const progressText = document.getElementById('progressText');
    const currentFile = document.getElementById('currentFile');
    const remainingCount = document.getElementById('remainingCount');
    
    if (progressBar) progressBar.value = percent;
    if (progressText) progressText.textContent = `${percent}%`;
    if (currentFile) currentFile.textContent = `Current: ${currentFileName}`;
    if (remainingCount) remainingCount.textContent = `Remaining: ${remaining} file(s)`;
}

function showSummary() {
    const successCount = state.files.length - state.errors.length;
    const errorSection = document.getElementById('errorSection');
    const successCountEl = document.getElementById('successCount');
    const errorListEl = document.getElementById('errorList');
    
    if (successCountEl) successCountEl.textContent = `Successfully exported ${successCount} of ${state.files.length} file(s)`;
    
    if (errorListEl) {
        if (state.errors.length > 0) {
            errorListEl.innerHTML = '<sp-label>Failed Files:</sp-label>';
            const ul = document.createElement('ul');
            state.errors.forEach(err => {
                const li = document.createElement('li');
                li.textContent = `${err.file}: ${err.error}`;
                ul.appendChild(li);
            });
            errorListEl.appendChild(ul);
        } else {
            errorListEl.innerHTML = '';
        }
    }
    
    if (errorSection) errorSection.style.display = 'block';
}

function showError(message) {
    const errorSection = document.getElementById('errorSection');
    const errorListEl = document.getElementById('errorList');
    const successCountEl = document.getElementById('successCount');
    
    if (successCountEl) successCountEl.textContent = '';
    if (errorListEl) errorListEl.innerHTML = `<sp-detail>${message}</sp-detail>`;
    if (errorSection) errorSection.style.display = 'block';
}
