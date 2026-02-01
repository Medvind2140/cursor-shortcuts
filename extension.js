const vscode = require('vscode');
const path = require('path');

let shortcuts = [];
let provider;

class ShortcutProvider {
  constructor(context) {
    this.context = context;
    this._onDidChangeTreeData = new vscode.EventEmitter();
    this.onDidChangeTreeData = this._onDidChangeTreeData.event;
  }

  getTreeItem(element) {
    return element;
  }

  getChildren() {
    if (shortcuts.length === 0) {
      return [new vscode.TreeItem('No shortcuts')];
    }
    
    return shortcuts.map(shortcut => {
      const item = new vscode.TreeItem(shortcut.name);
      
      if (shortcut.isFile) {
        item.iconPath = new vscode.ThemeIcon('file');
        item.command = { 
          command: 'folderShortcuts.openFile', 
          title: '', 
          arguments: [shortcut.path] 
        };
        item.contextValue = 'fileShortcut';
      } else {
        item.iconPath = new vscode.ThemeIcon('folder');
        item.command = { 
          command: 'folderShortcuts.openFolder', 
          title: '', 
          arguments: [shortcut.path] 
        };
        item.contextValue = 'folderShortcut';
      }
      
      return item;
    });
  }

  refresh() {
    this._onDidChangeTreeData.fire();
  }
}

function activate(context) {
  // Load shortcuts from workspace state (project-specific)
  shortcuts = context.workspaceState.get('folderShortcuts', []);
  
  provider = new ShortcutProvider(context);

  context.subscriptions.push(
    vscode.window.registerTreeDataProvider('folderShortcutsView', provider)
  );

  // Open folder
  context.subscriptions.push(vscode.commands.registerCommand('folderShortcuts.openFolder', async (folderPath) => {
    const uri = vscode.Uri.file(folderPath);
    await vscode.commands.executeCommand('workbench.files.action.collapseExplorerFolders');
    await vscode.commands.executeCommand('revealInExplorer', uri);
    await vscode.commands.executeCommand('list.expand');
  }));

  // Open file
  context.subscriptions.push(vscode.commands.registerCommand('folderShortcuts.openFile', async (filePath) => {
    const uri = vscode.Uri.file(filePath);
    await vscode.window.showTextDocument(uri);
  }));

  // Add shortcut
  context.subscriptions.push(vscode.commands.registerCommand('folderShortcuts.addCurrentFolder', async (uriArg) => {
    const fs = require('fs');
    let itemPath, itemName, isFile;
    
    if (uriArg) {
      // From Explorer context menu
      itemPath = uriArg.fsPath;
      const stats = fs.statSync(itemPath);
      isFile = stats.isFile();
      itemName = path.basename(itemPath);
    } else {
      // From active editor
      const editor = vscode.window.activeTextEditor;
      if (!editor) return;
      itemPath = editor.document.uri.fsPath;
      isFile = true;
      itemName = path.basename(itemPath);
    }

    if (!shortcuts.some(s => s.path === itemPath)) {
      shortcuts.push({ name: itemName, path: itemPath, isFile });
      await context.workspaceState.update('folderShortcuts', shortcuts);
      provider.refresh();
    }
  }));

  // Remove shortcut
  context.subscriptions.push(vscode.commands.registerCommand('folderShortcuts.removeShortcut', async (item) => {
    const shortcutToRemove = shortcuts.find(s => s.name === item.label);
    if (shortcutToRemove) {
      shortcuts = shortcuts.filter(s => s.path !== shortcutToRemove.path);
      await context.workspaceState.update('folderShortcuts', shortcuts);
      provider.refresh();
    }
  }));
}

exports.activate = activate;
