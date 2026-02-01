run:
# FOLDER SHORTCUTS EXTENSION

Fast Explorer Section for instant folder jumping from anywhere in VS Code/Cursor + file shorcuts.

## Quick Start
1. Install the `.vsix` file via Extensions → ... → Install from VSIX
2. Open any file/folder in Explorer
3. Right-click folder or file → **"Add Current Folder or File to Shortcuts"**
4. **Shortcuts panel appears in Activity Bar** (📁 icon)

## Usage
- **Click any shortcut** → Explorer instantly jumps/expands to that folder OR open file in editor(<20ms)
- **Works from any depth** - deeply nested files still jump to shortcut or open files instantly
- **Multi-root workspaces** fully supported

## Features
- Native VS Code performance (no deps, pure JS)
- Persistent shortcuts survive restarts
- Automatic Explorer focus + reveal
- Minimal UI - just your shortcuts

## Example
```
root/
├── APP/           ← Add shortcut
│   ├── main/
│   └── render/
└── test/          ← Add shortcut
```
**Click "test"** → Explorer shows `/test/` expanded, regardless of current file location.

**Pro tip**: Pin your 3-5 most-used folders or files for lightning navigation!
