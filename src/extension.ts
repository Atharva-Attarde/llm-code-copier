import * as vscode from 'vscode';
import * as path from 'path';

// This function is called when your extension is activated
export function activate(context: vscode.ExtensionContext) {

    // The command has been defined in the package.json file
    // Now we provide the implementation of the command with registerCommand
    // The commandId parameter must match the command field in package.json
    let disposable = vscode.commands.registerCommand('llm-code-copier.copyDirectory', async (uri: vscode.Uri) => {
        // 'uri' is the path of the folder you right-clicked on.
        
        if (!uri) {
            vscode.window.showErrorMessage('Please use this command from the Explorer context menu (right-click on a folder).');
            return;
        }

        try {
            // Show a progress notification to the user
            await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: "Copying directory for LLM...",
                cancellable: false
            }, async (progress) => {

                progress.report({ increment: 0, message: "Reading files..." });

                // This array will hold all the formatted content blocks
                const allContent: string[] = [];

                // We define a recursive function to read files in a directory
                async function readDirectory(directoryUri: vscode.Uri) {
                    const entries = await vscode.workspace.fs.readDirectory(directoryUri);
                    
                    for (const [name, type] of entries) {
                        // Skip common unnecessary folders
                        if (name === 'node_modules' || name === '.git' || name === '.vscode' || name === 'dist' || name === 'out') {
                            continue;
                        }

                        const currentUri = vscode.Uri.joinPath(directoryUri, name);
                        
                        if (type === vscode.FileType.File) {
                            // It's a file, read it
                            const contentBytes = await vscode.workspace.fs.readFile(currentUri);
                            const content = Buffer.from(contentBytes).toString('utf-8');
                            
                            // Get the relative path to use as a header
                            const relativePath = vscode.workspace.asRelativePath(currentUri);

                            // Format the output
                            const formattedBlock = `--- ${relativePath} ---\n\n${content}\n\n`;
                            allContent.push(formattedBlock);

                        } else if (type === vscode.FileType.Directory) {
                            // It's a directory, recurse into it
                            await readDirectory(currentUri);
                        }
                    }
                }

                // Start the recursive reading from the folder you right-clicked
                await readDirectory(uri);
                
                progress.report({ increment: 50, message: "Combining and copying..." });

                // Join all the formatted blocks into a single string
                const finalString = allContent.join('');

                if (finalString.length > 0) {
                    // Copy the final string to the clipboard
                    await vscode.env.clipboard.writeText(finalString);
                    vscode.window.showInformationMessage(`Copied ${allContent.length} files to clipboard!`);
                } else {
                    vscode.window.showWarningMessage('No files found in the selected directory.');
                }
            });
        } catch (error) {
            console.error(error);
            vscode.window.showErrorMessage(`Failed to copy directory contents. Error: ${error}`);
        }
    });

    context.subscriptions.push(disposable);
}

// This function is called when your extension is deactivated
export function deactivate() {}