# Active Context

## Current Focus
Major feature update complete - 10 new features added

## Recent Changes (Major Update)
- Added WebP format support with quality slider
- Added recursive subfolder scanning option
- Added file filtering by name pattern (wildcard support)
- Added resize options (%, long edge, short edge, width, height)
- Added naming options (prefix, suffix, date, sequence number)
- Added preset save/load/delete functionality
- Added layer options (visible only, export artboards separately)
- Added color profile options (convert to sRGB, embed profile)
- Added watermark feature (position, opacity, scale)
- Added post-export actions (open folder, show notification)
- Collapsible sections for advanced options

## Next Steps
1. Test all new features
2. Fix any bugs that arise
3. Optimize performance for large batches

## Active Decisions
- **Collapsible UI**: Advanced options hidden by default to keep UI clean
- **Preset System**: Uses localStorage for persistence
- **Watermark**: Opens image, copies, pastes, scales, positions
- **Resize**: Applied before export, uses batchPlay imageSize
- **sRGB Conversion**: Uses convertToProfile batchPlay command
- **Sequential Processing**: One file at a time to avoid memory issues

## Important Patterns
- Collapsible sections toggle with click on header
- Presets store all settings except watermark file path
- Recursive scan uses async folder traversal
- Pattern matching uses regex with * wildcard
- Artboard export appends artboard name to filename

## Project Insights
- WebP format uses WebPFormat batchPlay object
- localStorage available in UXP for preset storage
- Watermark requires open, copy, paste, transform workflow
- Resize must happen before export to affect output
- sRGB conversion uses 'sRGB IEC61966-2.1' profile name
