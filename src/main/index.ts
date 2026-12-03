import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { SerialPort } from 'serialport'
import { ReadlineParser } from '@serialport/parser-readline'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { ButtonAction } from './../renderer/src/types/electron.d'

interface ActionsConfig {
  actions: Record<string, ButtonAction>
}

const defaultActions: ActionsConfig = {
  actions: {
    BUTTON_1: { type: 'none', label: 'Undefined', value: '' },
    BUTTON_2: { type: 'none', label: 'Undefined', value: '' },
    BUTTON_3: { type: 'none', label: 'Undefined', value: '' },
    BUTTON_4: { type: 'none', label: 'Undefined', value: '' },
    BUTTON_5: { type: 'none', label: 'Undefined', value: '' },
    BUTTON_6: { type: 'none', label: 'Undefined', value: '' },
    BUTTON_7: { type: 'none', label: 'Undefined', value: '' },
    BUTTON_8: { type: 'none', label: 'Undefined', value: '' }
  }
}

let mainWindow: BrowserWindow | null = null
let activePort: SerialPort | null = null

async function loadActionsConfig(): Promise<ActionsConfig> {
  const userDataPath = app.getPath('userData')
  const actionsFile = join(userDataPath, 'actions.json')

  console.log('Actions config path:', actionsFile)

  await mkdir(userDataPath, { recursive: true })

  try {
    const content = await readFile(actionsFile, 'utf-8')
    const config = JSON.parse(content) as ActionsConfig

    console.log('Loaded actions:', config)

    return config
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw error
    }

    await writeFile(actionsFile, JSON.stringify(defaultActions, null, 2), 'utf-8')

    console.log('Created default actions file')

    return defaultActions
  }
}

function openUrl(url: string): Promise<void> {
  if (process.env.WSL_DISTRO_NAME) {
    return new Promise((resolve, reject) => {
      execFile('cmd.exe', ['/c', 'start', '', url], (error) => {
        if (error) reject(error)
        else resolve()
      })
    })
  }

  return shell.openExternal(url)
}

async function executeButtonAction(buttonId: string): Promise<void> {
  try {
    console.log('Executing button:', buttonId)

    const config = await loadActionsConfig()
    const action = config.actions[buttonId]

    console.log('Action found:', action)

    if (!action || action.type === 'none') return

    switch (action.type) {
      case 'open-url':
        await openUrl(action.value)
        break

      case 'launch-app':
        await launchApp(action.value, action.process ?? '')
        break

      case 'type-text':
        await typeText(action.value)
        break

      default:
        console.log(`Action type "${action.type}" is not implemented yet`)
    }
  } catch (error) {
    console.error(`Failed to execute ${buttonId}:`, error)
  }
}

function launchApp(shortcutPath: string, processName: string): Promise<void> {
  const escapedPath = shortcutPath.replace(/'/g, "''")
  const escapedProcess = processName.replace(/'/g, "''")

  const script = `
    $ErrorActionPreference = 'Stop'

    $processName = '${escapedProcess}'
    $shortcut = '${escapedPath}'

    $existing = Get-Process -Name $processName -ErrorAction SilentlyContinue |
      Where-Object { $_.MainWindowHandle -ne 0 } |
      Select-Object -First 1

    if ($existing) {
      Add-Type @"
using System;
using System.Runtime.InteropServices;

public class WindowManager {
    [DllImport("user32.dll")]
    public static extern bool ShowWindowAsync(IntPtr hWnd, int nCmdShow);

    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);

    [DllImport("user32.dll")]
    public static extern bool IsIconic(IntPtr hWnd);
}
"@

      $handle = $existing.MainWindowHandle

      # Restore only if minimized
      $isMinimized = [WindowManager]::IsIconic($handle)

      if ($isMinimized) {
          [WindowManager]::ShowWindowAsync($handle, 9) | Out-Null
      }

      Start-Sleep -Milliseconds 200

      # Bring the existing window to the foreground
      $activated = [WindowManager]::SetForegroundWindow($handle)

      if (-not $activated) {
        Write-Output 'Windows denied foreground activation'
      }
    } else {
      Start-Process -FilePath $shortcut
    }
  `

  return new Promise((resolve, reject) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', script],
      (error, stdout, stderr) => {
        if (error) {
          reject(new Error(stderr || error.message))
          return
        }

        if (stdout.trim()) {
          console.log(stdout)
        }

        resolve()
      }
    )
  })
}

function typeText(text: string): Promise<void> {
  const encodedText = Buffer.from(text, 'utf-8').toString('base64')

  const script = `
    $text = [System.Text.Encoding]::UTF8.GetString(
      [Convert]::FromBase64String('${encodedText}')
    )

    Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;

public class DeckboardKeyboard
{
    [StructLayout(LayoutKind.Sequential)]
    public struct INPUT
    {
        public uint type;
        public InputUnion U;
    }

    [StructLayout(LayoutKind.Explicit)]
    public struct InputUnion
    {
        [FieldOffset(0)]
        public KEYBDINPUT ki;

        [FieldOffset(0)]
        public MOUSEINPUT mi;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct KEYBDINPUT
    {
        public ushort wVk;
        public ushort wScan;
        public uint dwFlags;
        public uint time;
        public IntPtr dwExtraInfo;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct MOUSEINPUT
    {
        public int dx;
        public int dy;
        public uint mouseData;
        public uint dwFlags;
        public uint time;
        public IntPtr dwExtraInfo;
    }

    [DllImport("user32.dll", SetLastError = true)]
    static extern uint SendInput(
        uint nInputs,
        INPUT[] pInputs,
        int cbSize
    );

    public static void TypeText(string text)
    {
        const uint KEYEVENTF_UNICODE = 0x0004;
        const uint KEYEVENTF_KEYUP = 0x0002;

        INPUT[] inputs = new INPUT[text.Length * 2];

        for (int i = 0; i < text.Length; i++)
        {
            inputs[i * 2] = new INPUT
            {
                type = 1,
                U = new InputUnion
                {
                    ki = new KEYBDINPUT
                    {
                        wScan = text[i],
                        dwFlags = KEYEVENTF_UNICODE
                    }
                }
            };

            inputs[i * 2 + 1] = new INPUT
            {
                type = 1,
                U = new InputUnion
                {
                    ki = new KEYBDINPUT
                    {
                        wScan = text[i],
                        dwFlags = KEYEVENTF_UNICODE | KEYEVENTF_KEYUP
                    }
                }
            };
        }

        uint sent = SendInput(
            (uint)inputs.Length,
            inputs,
            Marshal.SizeOf(typeof(INPUT))
        );

        if (sent != inputs.Length)
        {
            throw new System.ComponentModel.Win32Exception(
                Marshal.GetLastWin32Error()
            );
        }
    }
}
"@

    [DeckboardKeyboard]::TypeText($text)
  `

  return new Promise((resolve, reject) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', script],
      (error, stdout, stderr) => {
        if (error) {
          reject(new Error(stderr || error.message))
          return
        }

        resolve()
      }
    )
  })
}

// Send events from Electron to React
function sendToRenderer(channel: string, data: unknown): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, data)
  }
}

// Create the application window
function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 750,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// List available serial devices
ipcMain.handle('serial:list', async () => {
  return await SerialPort.list()
})

// Connect to Arduino
ipcMain.handle('serial:connect', async (_, path: string) => {
  if (activePort?.isOpen) {
    await new Promise<void>((resolve, reject) => {
      activePort!.close((error) => {
        if (error) reject(error)
        else resolve()
      })
    })
  }

  const port = new SerialPort({
    path,
    baudRate: 9600,
    autoOpen: false
  })

  const parser = port.pipe(new ReadlineParser({ delimiter: '\n' }))

  port.on('error', (error) => {
    sendToRenderer('serial:error', error.message)
  })

  parser.on('data', (data: string) => {
    const command = data.trim()

    if (command.startsWith('BUTTON_')) {
      sendToRenderer('serial:button', command)
      console.log('Button pressed:', command)

      void executeButtonAction(command)
    }
  })

  return await new Promise((resolve, reject) => {
    port.open((error) => {
      if (error) {
        reject(error.message)
        return
      }

      activePort = port
      sendToRenderer('serial:status', 'connected')

      resolve({ success: true, path })
    })
  })
})

// Disconnect Arduino
ipcMain.handle('serial:disconnect', async () => {
  if (!activePort?.isOpen) {
    return { success: true }
  }

  return await new Promise((resolve, reject) => {
    activePort!.close((error) => {
      if (error) {
        reject(error.message)
        return
      }

      activePort = null
      sendToRenderer('serial:status', 'disconnected')
      resolve({ success: true })
    })
  })
})

ipcMain.handle('actions:get', async () => {
  return await loadActionsConfig()
})

ipcMain.handle(
  'actions:update',
  async (_event, buttonId: string, action: ButtonAction): Promise<ActionsConfig> => {
    const config = await loadActionsConfig()

    config.actions[buttonId] = action

    const actionsPath = join(app.getPath('userData'), 'actions.json')

    await writeFile(actionsPath, JSON.stringify(config, null, 2), 'utf-8')

    return config
  }
)

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.deckboard')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('before-quit', () => {
  if (activePort?.isOpen) {
    activePort.close()
  }
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
