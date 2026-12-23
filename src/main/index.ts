import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { ButtonAction } from './../renderer/src/types/electron.d'
import { HID, devicesAsync } from 'node-hid'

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
let activeHidDevice: HID | null = null

async function loadActionsConfig(): Promise<ActionsConfig> {
  const userDataPath = app.getPath('userData')
  const actionsFile = join(userDataPath, 'actions.json')

  console.log('Actions config path:', actionsFile)

  await mkdir(userDataPath, { recursive: true })

  try {
    const content = await readFile(actionsFile, 'utf-8')
    const config = JSON.parse(content) as ActionsConfig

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

      case 'run-command':
        await runPowerShellCommand(action.value)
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

function runPowerShellCommand(command: string): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(
      'powershell.exe',
      [
        '-NoLogo',
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-Command',
        command
      ],
      {
        windowsHide: true,
        timeout: 60000,
        maxBuffer: 1024 * 1024
      },
      (error, stdout, stderr) => {
        if (stdout.trim()) {
          console.log('PowerShell output:', stdout)
        }

        if (error) {
          reject(new Error(stderr.trim() || error.message))
          return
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

// List available USB HID devices
ipcMain.handle('hid:list', async () => {
  try {
    const devices = await devicesAsync()

    return devices
      .filter(
        (device) =>
          device.vendorId === 0x303a &&
          device.productId === 0x1001 &&
          device.usagePage === 0xff00 &&
          device.usage === 0x01
      )
      .map((device) => ({
        path: device.path,
        vendorId: device.vendorId,
        productId: device.productId,
        manufacturer: device.manufacturer,
        product: device.product,
        serialNumber: device.serialNumber
      }))
  } catch (error) {
    console.error('HID list error:', error)
    throw error
  }
})

// Connect to Deckboard HID device
ipcMain.handle('hid:connect', async (_, path: string) => {
  try {
    // Close any previous HID connection
    if (activeHidDevice) {
      activeHidDevice.close()
      activeHidDevice = null
    }

    const device = new HID(path)

    device.on('data', (data: Buffer) => {
      // Remove the HID report ID (0x06)
      const payload = data[0] === 0x06 ? data.subarray(1) : data

      const command = payload.toString('utf-8').replace(/\0/g, '').trim()

      if (command.startsWith('BUTTON_')) {
        sendToRenderer('hid:button', command)

        void executeButtonAction(command)
      }
    })

    device.on('error', (error: Error) => {
      console.error('HID device error:', error)

      sendToRenderer('hid:error', error.message)
      sendToRenderer('hid:status', 'disconnected')

      activeHidDevice = null
    })

    activeHidDevice = device

    sendToRenderer('hid:status', 'connected')

    console.log('Deckboard HID connected:', path)

    return { success: true, path }
  } catch (error) {
    console.error('HID connection error:', error)

    sendToRenderer('hid:error', String(error))

    throw error
  }
})

// Disconnect Deckboard HID device
ipcMain.handle('hid:disconnect', async () => {
  if (!activeHidDevice) {
    return { success: true }
  }

  try {
    activeHidDevice.close()
    activeHidDevice = null

    sendToRenderer('hid:status', 'disconnected')

    console.log('Deckboard HID disconnected')

    return { success: true }
  } catch (error) {
    console.error('HID disconnection error:', error)
    throw error
  }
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
  if (activeHidDevice) {
    activeHidDevice.close()
    activeHidDevice = null
  }
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
