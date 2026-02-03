# Project Brief: Photoshop Batch Export Plugin

## Overview
A modern UXP-based Photoshop plugin for batch exporting PSD and PSB files to multiple formats with customizable quality settings and progress tracking.

## Core Requirements

### Functional Requirements
1. **File Selection**: Select a folder containing multiple PSD/PSB files
2. **Export Formats**: 
   - JPEG with quality settings (1-12 scale)
   - TIFF with compression options (None, LZR, ZIP)
3. **Flatten Option**: Toggle for TIFF exports only
4. **Output Organization**: Create format-specific subfolders (e.g., `/jpeg/`, `/tiff/`)
5. **File Naming**: Keep original PSD/PSB names
6. **Conflict Handling**: Overwrite or skip existing files (user choice)
7. **Progress Tracking**: 
   - Show percentage complete
   - Display current file being processed
   - Show remaining item count
8. **Error Handling**:
   - Continue processing remaining files on error
   - Display summary of failed files at completion

### Technical Requirements
- Target: Adobe Photoshop 2026
- Framework: UXP (Unified Extensibility Platform)
- Modern, responsive UI design
- Robust error handling and logging

## Success Criteria
- Plugin successfully loads in Photoshop 2026
- Batch exports complete with accurate progress tracking
- All export options work as specified
- Clean, intuitive user interface
- Graceful error handling with clear feedback

## Constraints
- Must use UXP APIs (no CEP)
- Must be compatible with Photoshop 2026
- Performance: Handle large batches efficiently
