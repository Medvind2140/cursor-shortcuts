const vscode = require('vscode');
const path = require('path');
const fs = require('fs');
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
      const item = new vscode.TreeItem(shortcut.name, vscode.TreeItemCollapsibleState.None);
      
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
  shortcuts = context.workspaceState.get('folderShortcuts', []);
  
  provider = new ShortcutProvider(context);
  
  const treeView = vscode.window.createTreeView('folderShortcutsView', {
    treeDataProvider: provider,
    dragAndDropController: {
      dragMimeTypes: ['application/vnd.code.tree.folderShortcutsView'],
      dropMimeTypes: ['application/vnd.code.tree.folderShortcutsView'],
      
      handleDrag(source, dataTransfer, token) {
        const items = source.map(item => {
          const shortcut = shortcuts.find(s => s.name === item.label);
          return shortcut;
        }).filter(s => s !== undefined);
        
        dataTransfer.set(
          'application/vnd.code.tree.folderShortcutsView',
          new vscode.DataTransferItem(items)
        );
      },
      
      async handleDrop(target, dataTransfer, token) {
        const transferItem = dataTransfer.get('application/vnd.code.tree.folderShortcutsView');
        if (!transferItem) return;
        
        const draggedItems = transferItem.value;
        if (!draggedItems || draggedItems.length === 0) return;
        
        const remaining = shortcuts.filter(s => 
          !draggedItems.some(d => d.path === s.path)
        );
        
        let targetIndex;
        if (!target) {
          targetIndex = remaining.length;
        } else {
          const targetShortcut = shortcuts.find(s => s.name === target.label);
          targetIndex = remaining.findIndex(s => s.path === targetShortcut.path);
          if (targetIndex === -1) targetIndex = remaining.length;
        }
        
        shortcuts = [
          ...remaining.slice(0, targetIndex),
          ...draggedItems,
          ...remaining.slice(targetIndex)
        ];
        
        await context.workspaceState.update('folderShortcuts', shortcuts);
        provider.refresh();
      }
    }
  });
  
  context.subscriptions.push(treeView);

  // Open folder
  context.subscriptions.push(vscode.commands.registerCommand('folderShortcuts.openFolder', async (folderPath) => {
    const uri = vscode.Uri.file(folderPath);
    await vscode.commands.executeCommand('workbench.files.action.collapseExplorerFolders');
    await vscode.commands.executeCommand('revealInExplorer', uri);
    await vscode.commands.executeCommand('list.expand');
  }));

  // Open file — with existence check, logging, and large-file fallback
  context.subscriptions.push(vscode.commands.registerCommand('folderShortcuts.openFile', async (filePath) => {
    if (!fs.existsSync(filePath)) {
      vscode.window.showErrorMessage(`File not found: ${filePath}`);
      return;
    }
    const uri = vscode.Uri.file(filePath);
    console.log('Opening URI:', uri.toString());
    try {
      await vscode.window.showTextDocument(uri);
    } catch (err) {
      console.log('showTextDocument failed, trying vscode.open fallback. Error:', err.message);
      await vscode.commands.executeCommand('vscode.open', uri);
    }
  }));

  // Add shortcut
  context.subscriptions.push(vscode.commands.registerCommand('folderShortcuts.addCurrentFolder', async (uriArg) => {
    let itemPath, itemName, isFile;
    
    if (uriArg) {
      itemPath = uriArg.fsPath;
      const stats = fs.statSync(itemPath);
      isFile = stats.isFile();
      itemName = path.basename(itemPath);
    } else {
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

  // Clear all shortcuts
  context.subscriptions.push(vscode.commands.registerCommand('folderShortcuts.clearAll', async () => {
    shortcuts = [];
    await context.workspaceState.update('folderShortcuts', []);
    provider.refresh();
    vscode.window.showInformationMessage('All shortcuts cleared.');
  }));
}
exports.activate = activate;
